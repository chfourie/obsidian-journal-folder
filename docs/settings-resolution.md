# Settings resolution

All features extend `PluginFeature` (`src/data-access/plugin-feature.ts`). The important method is `getSettings(file, embeddedConfig)` — it asks `FolderSettingsResolver` to merge settings in this precedence order (later overrides earlier):

1. **Global settings** — from the plugin settings tab, persisted via `plugin.saveData`.
2. **Folder settings** — front-matter of a file named `journal-folder.md` *in the same folder as `file`*. Keys are converted via `camelCase` from `kebab-case`/`snake_case`/`Space Case` so users can write `journal-folder-title`, `JOURNAL_FOLDER_TITLE`, etc.
3. **Embedded config** — body of the current `journal-header` code block, parsed line-by-line as `key: value` and applied to that single header only. The one-line `{journal-header}` token carries no embedded config (it resolves with an empty embedded layer).

When adding new configurable behavior, add the field to `JournalFolderSettings` + `DEFAULT_SETTINGS` in `src/data-access/journal-folder-settings.type.ts` and the resolver picks it up automatically across all three layers.

`FolderSettingsResolver.getFolderConfigFile` looks up `journal-folder.md` by exact path under `file.parent` — this is intentional so subfolders with the same name don't bleed settings into each other (see commit `663a8c9`).

## Global-only fields

`GLOBAL_ONLY_FIELDS` (`folder-settings-resolver.ts`) lists the fields the resolver strips from the folder and embedded layers. Among them, since 3.8.0:

- `automaticHeader` — whether a journal note with no token or block shows the header anyway (default `true`).
- `automaticHeaderSurfaces` — `'note' | 'hover' | 'everywhere'` (default `'note'`): where that automatic header shows besides the note's own tab.

They are global because the question they answer — "does a note that asks for nothing get a header?" — is asked before any per-note config exists, and the per-note answer already has a form: place a token or a block. Both are render-relevant (not in `RENDER_INERT_FIELDS`), so a change redraws open notes. See [header-ui.md](header-ui.md#the-automatic-header).
