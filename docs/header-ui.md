# Header UI rendering (Svelte 5)

`JournalHeaderFeature.load` registers five entry points that all end in the same `mountHeader(el, sourcePath, embeddedConfig)`:

| Form | Surface | Registered as |
| --- | --- | --- |
| *Nothing in the note* — the [automatic header](#the-automatic-header) (the default and the preferred form since 3.8.0) | Reading view, hover previews, embeds, PDF export | workspace events + markdown post-processor → `AutomaticHeaderRegistry` |
| *Nothing in the note* | Live Preview | editor extension → `headerTokenLivePreviewExtension`, as a text-less block widget |
| `{journal-header}` token (optional: explicit placement) | Reading view | markdown post-processor → `replaceHeaderTokens` |
| `{journal-header}` token | Live Preview | the same editor extension |
| `journal-header` code block (original form, still supported; the only one with embedded config) | Both | code-block processor |

A token or a code block is **never required** for a header to show. An explicit one always wins over the automatic header for its note, and user-facing docs and copy should present it as the exception, not the way to get a header.

`mountHeader`, for each occurrence:

1. Resolve settings for the current file (with the code block body as embedded config; the token passes none).
2. Build a `JournalNote` via the factory.
3. `buildJournalHeaderInfo(settings, note)` produces a plain `JournalHeaderInfo` containing the title, `backwardLink` / `forwardLink` / `todayLink` chips for the primary row, plus `moreLinks` (higher-order period chips, label always `'Jump to'`), `secondaryLinks` (primary lower-order period entries — months for yearly, weeks for monthly, days for weekly), and `extraLinks` (an optional supplementary section, currently only populated with the four overlapping quarters on a yearly note when `quartersEnabled` is on). Each list ships with its own label field.
4. `mount(JournalHeader, { target: el, props: { info, note, confirmCreate, navigate, defaultCalendarVisible } })` — Svelte 5 `mount` API, components use runes (`$props()`). The feature also constructs a `confirmCreate` (opens the `ConfirmCreateModal`) and a `navigate` callback (`workspace.openLinkText`) so the calendar can intercept clicks on past-missing cells without losing native link behavior elsewhere.

It returns a teardown (`unmount`). The markdown surfaces wrap it in a `MarkdownRenderChild`; the editor widget calls it from `destroy`. Errors are caught and rendered via the `ErrorMessage.svelte` component instead of being thrown.

## The `{journal-header}` token

A token is a line that is nothing but `{journal-header}` — case-insensitive, spaces allowed inside the braces, trailing whitespace and up to three leading spaces tolerated (four would be an indented code block). `header-token.ts` holds every pure rule (`isHeaderTokenLine`, `findHeaderTokenLines`, the cursor rules below) and is unit-tested without CodeMirror. Lines inside front matter or a fenced code block are never tokens — fence state comes from the shared `fence-tracker.ts`, so documentation that shows the token in a fence stays raw. The token takes **no options**: embedded `key: value` config is the code block's job.

### Reading view

`replaceHeaderTokens(el)` (`process-header-tokens.ts`, pure DOM, jsdom-tested) looks only at the section's **top-level** paragraphs. A paragraph's source lines render into one `<p>`, so a token with text directly above or below it (no blank line) shares that `<p>`; the paragraph is split around each token line — the text keeps its own `<p>` clone, the token line becomes an empty `div.jf-header-token` host — and the hosts are returned for mounting. Soft breaks are recognised whether the renderer emitted `<br>`, a bare newline (strict line breaks), or both. Tokens nested in lists, quotes or callouts stay text.

In a note the header renders nothing in (neither journal nor template note) the host stays empty — same no-op as the code block.

### Live Preview

`headerTokenLivePreviewExtension` (`header-token-live-preview.ts`) is a CodeMirror **`StateField`**, not a `ViewPlugin`: only a state field may provide block decorations. Each token line gets a `Decoration.replace({ block: true })` whose widget mounts the same Svelte header, plus an atomic range over the line.

- **It stays rendered wherever the cursor goes.** The source shows only while a selection end stands *strictly inside* the token line (`headerTokenSourceShowing`) — which the **edit-source control** (the `</>` icon, `[data-jf-header-edit-source]`, top-right of the widget) brings about by placing the cursor just before the closing brace. Once the cursor leaves the token, the header renders again. A selection spanning the whole line keeps it rendered.
- **The cursor is carried past the header** (`headerTokenCursorRedirect`). A cursor resting at either edge of the replaced line has nowhere sensible to be drawn — Chromium paints the caret on the *next* line — while text typed there would run into the token and break it. So an empty cursor landing on an edge is moved on to the line beyond, in the direction it was travelling; with no line on that side it turns back. The one resting place is the end of a header on the note's **last** line, so Enter can open a line below — and there Backspace steps into the source (`headerTokenStepInPosition`) instead of deleting. The carry runs from an `updateListener` (dispatching is illegal mid-update) and once from a `ViewPlugin` constructor via `queueMicrotask`, because a note opens through a fresh editor state — no transaction — with its cursor at 0, on a first-line header. Net effect: a new note opens with the caret on the line under the header.
- **Source mode is raw** — the field emits nothing unless `editorLivePreviewField` is true.
- **A note the header renders nothing in keeps the token as text** (`rendersIn`), since an empty widget would leave the line unreachable. `rendersIn` can walk the vault (template-folder detection), so the field caches it per file and re-asks only on a file change, a refresh, or the note's first token — never per keystroke. A bare cursor move in a token-free note returns the previous field value untouched.
- **Widget teardown is keyed by DOM**, in a `WeakMap`. When a redraw produces an `eq` widget, CodeMirror keeps the DOM but swaps in the new widget instance, and `destroy` runs on *that* one — per-instance state would leak the Svelte mount.
- **Refresh.** Settings changes and renames reach an editor as no transaction of their own, so `JournalHeaderFeature` dispatches `refreshHeaderTokens(view)` to every open editor (gated on `readingViewRenderAffected`, the same diff the reading-view sweep uses); the effect bumps a generation that is part of the widget key.
- **Clicks.** The widget sits outside Obsidian's rendered-markdown containers, so nothing intercepts its `a.internal-link` clicks — left alone the anchor would navigate the app window. `mountLivePreviewHeader` adds a delegated click handler (`findInternalLinkHref` → `openLinkText`, honouring `Keymap.isModEvent`); `NoteLink`'s own confirm-create handling runs first and marks the event handled. `ignoreEvent()` is `true` so the editor never moves the cursor for clicks inside the header.
- **Styling.** The host mirrors what Obsidian gives its own rendered blocks (`.cm-embed-block`): `white-space` / `overflow-wrap` / `word-break` reset to normal — without it the editor's break-anywhere line wrapping splits two-digit calendar days — plus the native `markdown-rendered` class for theme typography, and `display: flow-root` so the header's margins stay inside the box CodeMirror measures. Inside the widget the header drops its `position: sticky` / huge `z-index` so the edit-source control stays clickable; in a template preview the control shifts down, clear of the TEMPLATE ribbon (`jf-header-token-template`).

The code block is left to Obsidian's native Live Preview handling: it still shows its source while the cursor is inside the fence.

## The automatic header

With `automaticHeader` on (the default; global-only), a note shows the header with nothing in its text. Three rules decide it, all in `JournalHeaderFeature.automaticHeaderKey` / `isAutomaticHeaderNote`:

1. **The note qualifies** — a `.md` file whose parent is a journal folder (`isJournalFolder`, never the vault root) and whose basename passes `isJournalFileBasename` under the folder's resolved `quartersEnabled`. Template notes never qualify: the automatic header is for entries.
2. **The note asks for no header itself** — `hasExplicitHeader(lines)` (`header-token.ts`) is false. It is true for a token line or a fence whose first info word is `journal-header`, outside front matter and outside other fences; a cheap `mentionsHeader(text)` substring check runs first so ordinary notes are never line-scanned. An explicit header always wins, wherever it sits.
3. **The surface is allowed** — `automaticHeaderShowsOn(automaticHeaderSurfaces, surface)`: `'note'` always, `'hover'` from the `hover` level, `'embed'` and `'print'` only at `everywhere`.

### Reading view and the other rendered surfaces

`automatic-header.ts` holds the DOM half, pure and jsdom-tested: `classifyRenderedSurface`, `automaticHeaderSlot`, and `AutomaticHeaderRegistry`.

**Where it mounts.** Inside the preview's own header section — `.markdown-preview-sizer > .mod-header`, after the inline title and the properties. Nowhere else survives: `.mod-header` is itself one of Obsidian's *virtualised sections*, and on every scroll/render pass the renderer calls `sizer.setChildrenInPlace([...sections in range])`, which **removes any foreign child of the sizer**. Two consequences the registry handles:

- The header section is **detached while scrolled far out of view** and re-attached (same element) on the way back. A mounted header is therefore kept as long as its host still sits in the slot parent it was mounted into, connected or not — testing `host.isConnected` would unmount and remount on every long scroll.
- A header can fall due while the slot is away (the file changes while the reader is at the bottom; or the view was switched to source mode right after opening, leaving the preview sizer empty). The registry then watches the container's child list with a `MutationObserver` and mounts when a `.mod-header` shows up. The observer comes from the container's own window (`ownerDocument.defaultView`) for popout support.

**Who discovers a surface.**

| Surface | Discovered by | Text comes from |
| --- | --- | --- |
| The note's own tab (`'note'`) | `syncNoteHeaders()` on `layout-change`, `file-open`, `active-leaf-change` and once on layout-ready — it walks every `MarkdownView` and hands the registry its preview sizer | `view.getViewData()` (the live buffer, so an unsaved token counts) |
| Hover preview, embed | the markdown post-processor: `ctx.containerEl` (undocumented, typed locally as `RenderContext`) is that surface's `.markdown-preview-sizer`; `classifyRenderedSurface` reads it as `hover` (the `.markdown-embed` sits in a `.hover-popover`) or `embed` | `ctx.getSectionInfo(el).text` — the whole file |
| PDF export (`'print'`) | the same post-processor, called **once** with `el === ctx.containerEl`, a `.markdown-preview-view` directly under `.print` | `vault.cachedRead` (`getSectionInfo` is null there); the promise is returned so the export waits for it |

Things that follow from this:

- A post-processor only runs when a section renders, so a hover preview or embed of a **completely empty** note is never discovered and gets no automatic header. Documented as a limitation in the README; an explicit token is the answer. The note's own tab does not have the problem — it is found through the workspace events.
- An embed of a heading or block (`src` carries a `#`) is not a note surface and gets none. Canvas cards, `MarkdownRenderer.render` fragments and anything else `classifyRenderedSurface` cannot place return `null`.
- In PDF export there is no `.mod-header`; the slot is the top of the page container, after the file-name `<h1>` when Obsidian printed one. That single whole-document call is also why the processor runs `replaceHeaderTokens` over each child wrapper there — handed the container itself it would find no top-level paragraphs, and an explicit token would print as text.

**Keeping it current.** The registry keys each mount as `path#generation` and re-evaluates on: `metadataCache 'changed'` (`updateText(path, text)` — fires for every surface showing that file, with the new text, including a file emptied on disk), a rename (`forgetPath(oldPath)` + redraw), a `journal-folder.md` created or deleted (a folder gains or loses journal status → redraw), and any settings change that passes `readingViewRenderAffected` (`redrawHeaders()` bumps the generation). Containers that left the DOM are swept on the next `show` / `updateText` / `refresh`; `unload` clears everything.

**Clicks** need nothing extra here: `.mod-header` is inside the rendered-markdown container, so Obsidian's own `a.internal-link` handling covers the chips.

### Live Preview

The same `StateField` as the token. When the file qualifies (`automaticIn(file)`, cached per file like `rendersIn`) and the document has no explicit header (`scanHeaderSource` → `explicit`), it emits one `Decoration.widget({ block: true, side })` — a widget with **no text behind it**, unlike the token's `Decoration.replace`:

- No front matter → position `0`, side `-1`: above the first line. The cursor at 0 belongs to the line, so typing in an empty note lands under the header and no cursor carrying is needed.
- Front matter → the start of the first body line, side `-1` (so it renders below the properties widget); front matter with nothing after it → the end of the document, side `1`.

`AutomaticHeaderWidget` shares the token widget's base (`eq` by key, DOM-keyed teardown, `ignoreEvent`) but has no edit-source control — there is no source. Its host is `.jf-header-auto.jf-header-auto-live`, styled by the same rules as `.jf-header-token-live`. Typing a token or a `journal-header` fence flips `explicit` in the same transaction, so the automatic widget goes as the explicit one arrives; a half-typed token changes nothing. Source mode emits nothing, as for the token.

## Primary row and the More popover

The primary row shows only `back ‹‹ More... · Today · ›› forward`. **Today-fold:** when the previous or next sibling resolves to today's daily note, that arrow's chip is relabelled `Today` (`linkWithTitlePattern('[Today]')` on the resolved target) and the standalone Today button is dropped — it would point to the same note. The target resolution that decides this is shared with the chip builders: `resolveForwardTarget` / `resolveBackwardTarget` return the `JournalNote` the arrow points at (direct sibling when present/future-or-existing, else `closestSibling`), and `buildTodayLink(mergedIntoArrow)` returns `undefined` when either the host *is* today or `backwardIsToday || forwardIsToday`. Everything else lives in the **More popover**, which renders up to three sections — in this order: **Jump to** (`moreLinks`), the primary lower-order section (`secondaryLinks`, labelled `Day`/`Week`/`Month`/`Year` per `labelFor(unit)`), and **Quarter** (`extraLinks`, only on yearly notes when quarters are enabled). Each section is fully conditional: empty sections collapse out entirely. The "Show calendar" / "Hide calendar" toggle lives in the section header of whichever section is **first** at render time — Jump to when it's non-empty, otherwise the primary lower-order section, otherwise the Quarter section. The two `JournalHeader.svelte` snippets (`calendarToggle` and `section`) keep the markup factored. The popover is **portaled to `document.body`** when open and positioned with `getBoundingClientRect()` on the options bar; this is intentional — in live-preview mode the CodeMirror widget wrapping the header (Obsidian's for the code block, ours for the token) clips absolutely-positioned descendants, so the panel has to escape the widget's containing block. Repositioning runs on window resize and on capture-phase `scroll` events (the editor pane scrolls separately from the window).

### Spanning-tier rule for `moreLinks`

`buildMoreLinks` groups higher-order entries by tier (consecutive same-`timeUnit` results from `getHigherOrderNotes()`). When a tier returns **two** entries — a week that crosses a quarter or month boundary, for example — both are emitted, with past+missing entries flagged `needsConfirmation: true` (the secondary list's convention) so the boundary-crossing relationship is always visible. When a tier returns one entry, the existing `isExistingNote() || isPresentOrFuture()` filter still applies so an unspanning past note doesn't show a long tail of past-missing containers. Net effect: `2026-W14` on a today of `2026-05-03` shows `[2026, 2026 Q1 (faded, prompts on click), 2026 Q2, March 2026 (faded, prompts on click), April 2026 (faded, prompts on click)]` instead of just `[2026, 2026 Q2]`.

Because the panel is portaled out of the markdown render container, Obsidian's `.internal-link` click interception no longer fires on its links (that handler is scoped to the rendered markdown). The panel installs its own delegated `onclick` that uses `findInternalLinkHref` (in `internal-link-target.ts`) to walk up to the nearest `<a class="internal-link">`, then closes the popover and routes the href through the injected `navigate` callback. Primary-row chips don't need this delegation in reading view or in the code block's embed: they stay inside the rendered markdown container where Obsidian's handler still fires. The token's editor widget is the exception — see *Clicks* above.

### Past-missing links and the create-confirmation flow

`Link.needsConfirmation` (set on every past+missing entry across `moreLinks`, `secondaryLinks`, and `extraLinks`) is the same flag the calendar uses on past-missing cells, with the same UX: the link still renders — clickable and faded with the past-missing opacity (`calc(var(--link-unresolved-opacity, 0.7) * 0.5)`) — but clicking it routes through `confirmCreateNote` (an Obsidian `Modal` resolving a `Promise<boolean>`) rather than Obsidian's default open-or-create flow. On confirm we navigate via the injected `navigate` callback; on cancel nothing happens. This gives the user the same "I can create any past note from anywhere" affordance the calendar already had — the More panel's higher-order chain, primary lower-order list, and Quarter section all now offer it for days/weeks/months/quarters/years.

`NoteLink.svelte` owns the click interception for past-missing entries (it preventDefaults+stopPropagations the click before it bubbles, so the panel's delegated handler doesn't double-fire `navigate`). Plain (existing or future-missing) entries skip the interception so the panel handler / Obsidian handler can take over. `JournalHeader.svelte` threads `confirmCreate` and `navigate` (built in `journal-header-feature.ts`) through to every `NoteLink` instance — primary-row chips and panel links alike — and panel links additionally get `onAfterClick={closeMore}` so the popover closes once the user has committed or cancelled. Primary-row chips don't currently surface past-missing links (the `createBackwardLink`/`createForwardLink` logic falls back to `closestSibling` when the direct sibling is past+missing), but the wiring is in place so any future entry point that does emit one will get the confirmation flow for free.

## Secondary list patterns

Secondary list date patterns are derived from the lower-order `timeUnit` and use non-breaking spaces; they intentionally drop the year because the H1 already shows it. Don't reach for the user-configured `titlePattern`/`shortTitlePattern` for these — see `secondaryTitlePatternFor` in `journal-header-info.ts`. The same `secondaryTitlePatternFor` powers the Quarter `extraLinks` rendering on yearly notes (`[Q]Q` → `Q1`/`Q2`/…).
