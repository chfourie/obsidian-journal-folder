# Auto-template (new-note seeding)

`JournalAutoTemplateFeature` (in `src/features/journal-auto-template/`) listens to `vault.on('create')` and seeds new journal notes with a template body so users don't need Templater (or another helper plugin) to start every entry with the same sections. (The header itself needs no template since 3.8.0 — it [shows automatically](header-ui.md#the-automatic-header).) Off by default; enable globally via the *Auto-fill new journal notes* toggle in the plugin settings tab, or per-folder via `auto-template-enabled: true|false` in that folder's `journal-folder.md` front matter.

Templates are stored as **ordinary notes with standardized filenames**, not as text in `data.json`. Each header-bearing template note can be authored and previewed like a real journal entry.

## Trigger conditions

The fill only happens when **all** of these are true:

1. The created file is a markdown file (`extension === 'md'`).
2. The file's basename matches a journal pattern via `isJournalFileBasename(basename, quartersEnabled)` — same regexes the rest of the plugin uses.
3. The file's parent folder contains a `journal-folder.md` (looked up via `configPathFor(parent.path)` from `journal-folder-detection.ts`).
4. The resolved `auto-template-enabled` setting is truthy.
5. The file is empty at creation time (`vault.read(file).length === 0`) — existing content is never overwritten.

The vault `create` listener registers *after* `workspace.onLayoutReady` resolves, so the synthetic `create` events Obsidian fires during initial indexing don't stomp existing notes.

## Where templates live

Templates are notes with **standardized filenames** (not user-configured) — one per tier plus a cross-tier fallback:

```
daily-template.md  weekly-template.md  monthly-template.md
quarterly-template.md  yearly-template.md  default-template.md
```

Two locations hold them, both driven by global settings:

- **`templateFolder`** — a vault-wide template folder. Default `Templates/journal-folder` (plugin-namespaced so it won't clash with a user's own `Templates/` folder or another template plugin).
- **`templateOverrideFolderName`** — a subfolder *name* (default `Templates`), looked up *relative to each journal folder*, that overrides the global templates for that folder only. Drop a `monthly-template.md` into `<journalFolder>/Templates/` and it beats the global one. No per-folder setting is needed — the override is expressed by the files present.

A template note's body — **front matter included** — is copied verbatim into the new note.

## Resolution precedence

`resolveNoteTemplate` (in `template-resolution.ts`, shared by the create listener and the sidebar's *Re-populate note from template* action) reads candidates in order and returns the first whose content is non-empty (`firstNonEmptyTemplate` in `src/data-access/template-folder.ts`), or null when the file isn't a templateable journal note:

1. `<journalFolder>/<override>/<tier>-template.md` — per-journal override
2. `<journalFolder>/<override>/default-template.md`
3. body of `journal-folder.md` (front-matter stripped) — **legacy** per-folder template, still honoured
4. `<templateFolder>/<tier>-template.md` — global
5. `<templateFolder>/default-template.md`
6. `builtInAutoTemplate(settings)` — the built-in fallback

`templateCandidatePaths` builds the override + global path lists; the legacy config-note body is interleaved between them by the feature. Only the body is front-matter-stripped (it shares the file with the folder's config front matter); template *files* are copied verbatim.

`builtInAutoTemplate(settings)` (`auto-template-content.ts`) depends on the global `automaticHeader` setting:

- **on** (the default) → `''`. A new note needs nothing written into it to get its header, so the create listener **leaves the file untouched** when nothing else resolves (`template === ''` skips the `vault.modify`).
- **off** → `HEADER_TOKEN_TEMPLATE`, `'{journal-header}\n'` — the one-line header token (see [header-ui.md](header-ui.md#the-journal-header-token)), which is then the only way the note gets a header.

Trade-off, accepted with the feature: notes created while the setting is on carry no token, so turning it off later leaves them header-less until a token is added. Template *files* the user already has are never rewritten — a template that contains a token keeps seeding it, and those notes use that explicit header.

History of the token template (called `DEFAULT_AUTO_TEMPLATE` up to 3.7.2): up to 3.6.1 it was `%% JOURNAL NOTE %%` above an empty `journal-header` code block; the comment line only existed to park the cursor above the fence (a cursor inside the fence un-renders the block in Live Preview). The token stays rendered wherever the cursor is, so the comment is gone. Templates and notes written in the old form keep working untouched.

## Previewing a template note as the current period

A standardized template note isn't named with a journal pattern, so the header (token or `journal-header` block) would normally render nothing in it. `JournalHeaderFeature.resolveHeaderNote` instead detects template notes (via `templateFileTier`, which checks the file sits in `templateFolder` or any journal folder's override subfolder and carries a standardized basename) and builds a **synthetic `JournalNote` for the *current* period of that tier** (`buildTemplatePreviewNote`). This needs a token or block in the template: the automatic header is for journal entries only, so a token-free template (what *Create template files* scaffolds while `automaticHeader` is on) shows as a plain note. Editing `monthly-template.md` therefore previews exactly as this month's entry — header, calendar, and signifiers (signifiers already apply to all rendered markdown). `default-template.md` previews as a daily note.

Navigation links in a template preview are best-effort: for a note in the global `templateFolder` (which has no associated journal folder) they may resolve nowhere and are effectively inert.

## Migration from the legacy inline templates

Earlier versions stored template text in `data.json` (`autoTemplateContent`, `autoTemplatePerTier`, and the five `*NoteAutoTemplateContent` fields). On first load after upgrade `maybeMigrateInlineTemplates` runs once (gated by the `templatesMigratedToFiles` flag):

- `collectMigrationWrites` (pure) maps the legacy fields to template notes — per-tier mode → `daily-template.md` / `weekly-template.md` / … ; otherwise the generic `autoTemplateContent` → `default-template.md`. Empty fields are skipped. Migration keys off *content presence*, not `autoTemplateEnabled`, so a user who authored templates but turned auto-fill off keeps them.
- `runInlineTemplateMigration` ensures `templateFolder` exists and writes the notes, **never clobbering** an existing file. A `Notice` reports the count.
- The legacy field values are **left in `data.json`** as a backup (no longer read), and `journal-folder.md` bodies are **not** touched (they remain a working legacy source).

The settings tab grows a **Create template files** button (`scaffoldTemplateFiles`) that seeds any missing standardized notes in `templateFolder` with `builtInAutoTemplate(settings)` — empty files while `automaticHeader` is on, the token while it is off — so users starting fresh have files to edit.

## Pure helpers

- `stripFrontMatter(source)` — strips a leading YAML front-matter block (both `\n` and `\r\n`).
- `isTruthySetting(value)` — accepts real booleans and the strings `"true"` / `"false"`.
- `builtInAutoTemplate(settings)` — the built-in fallback (`''` or `HEADER_TOKEN_TEMPLATE`, by `automaticHeader`).
- `src/data-access/template-folder.ts` — `TEMPLATE_FILENAMES`, `DEFAULT_TEMPLATE_FILENAME`, `isTemplateBasename`, `templatePreviewTier`, `templateFileTier`, `templateCandidatePaths`, `firstNonEmptyTemplate`, `currentPeriodBasename`, `buildTemplatePreviewNote`, `overrideFolderPath`.
- `migrate-inline-templates.ts` — `collectMigrationWrites`, `ensureFolderExists`, `runInlineTemplateMigration`.
- `template-resolution.ts` — `isTemplateableNote`, `resolveNoteTemplate` (the resolution path shared by the create listener and the sidebar *Re-populate note from template* action).

## Re-populating a note on demand

Beyond seeding on create, the sidebar **More...** menu offers **Re-populate note from template** when the active file is a journal note in a templating-enabled folder (`JournalFolderSidebarView.canRepopulate` → `isTemplateableNote` + resolved `autoTemplateEnabled`, surfaced as `ActiveFileSnapshot.repopulatable`). It re-runs `resolveNoteTemplate` for the note and **overwrites** its contents, after a destructive `confirmModal` (`src/ui/confirm-modal.ts`). When nothing resolves but the empty built-in default, it shows a "No template is available for this note." notice instead of emptying the note. Because it discards existing content it always confirms first; cancelling (or Esc / click-outside) is a no-op.

Unit tests: `tests/data-access/template-folder.test.ts`, `tests/features/migrate-inline-templates.test.ts`, `tests/features/template-resolution.test.ts`, `tests/features/auto-template-content.test.ts`, and the end-to-end create-event flow in `tests/features/journal-auto-template-feature.test.ts`.
