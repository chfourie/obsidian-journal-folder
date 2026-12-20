# E2E test plan

The canonical scenario matrix for the live-Obsidian end-to-end suite. Each row
maps a user-facing behaviour to the spec that exercises it and how it's asserted.
Status: ✅ implemented · ⬜ candidate (not yet automated).

Run: `npm run test:e2e:build` (see [README.md](README.md)). Every spec file lives
in `specs/` and is wired in `specs/index.mjs`.

## Coverage by feature area

### Smoke — `smoke.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Plugin loads | `app.plugins.plugins['journal-folder']` truthy | ✅ |
| 2 | Daily note renders the header | `.journal-folder-header` present | ✅ |
| 3 | Header is a no-op in a non-journal note | no header in active leaf | ✅ |

### Journal header — `header-nav.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Folder title + H1 render | text of folder-title / title | ✅ |
| 2 | Backward nav link targets previous day | `[data-jf-id="nav-backward"]` href contains prev date | ✅ |
| 3 | More popover opens, shows calendar toggle | `[data-jf-more-panel]` + `[data-jf-calendar-toggle]`; aria-expanded flips | ✅ |
| 4 | Header renders on a monthly note | `.journal-folder-header` present | ✅ |
| 5 | Previous-day note links forward to next day | `nav-forward` → 2026-06-06 | ✅ |

### Journal header token — `header-token.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Reading view renders the header in place of the token line | `.jf-header-token .journal-folder-header`; neighbouring text keeps its own `<p>`; fenced token stays code | ✅ |
| 2 | Reading-view chips navigate | `nav-forward` click → active file is the next day | ✅ |
| 3 | Live Preview keeps the header rendered with the cursor put on the token line | header present; fresh open + `setCursor(0, …)` end on line 1; edit-source control + icon present | ✅ |
| 4 | Typing with the cursor on the header line writes below the header | token line untouched, text on line 1 | ✅ |
| 5 | Calendar day numbers don't wrap inside the editor widget | uniform day-cell height; `overflow-wrap` ≠ `anywhere` | ✅ |
| 6 | Edit-source control shows the token; leaving re-renders | header gone, cursor at ch 15, raw line visible; header back after cursor leaves | ✅ |
| 7 | Cursor passes over a mid-note header in one step | ArrowDown → line below, ArrowUp → line above | ✅ |
| 8 | Backspace after a last-line header steps into its source | nothing deleted, cursor at ch 15, source showing | ✅ |
| 9 | Live-Preview chips navigate | `nav-forward` click → active file is the next day | ✅ |
| 10 | Raw Source mode leaves the token as text | no header, no edit-source control | ✅ |
| 11 | Outside a journal folder the token renders no header | Live Preview: raw token line; reading view: empty host | ✅ |

### Automatic journal header — `automatic-header.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Reading view shows the header with no token in the note | `.mod-header > .jf-header-auto .journal-folder-header`, after `.metadata-container`, above the body; note text unchanged | ✅ |
| 2 | An empty journal note shows the header | header present; file still empty | ✅ |
| 3 | Reading-view chips navigate | `nav-forward` click → active file is the next day; one header, for that note | ✅ |
| 4 | Live Preview shows it as a widget | `.jf-header-auto-live` leads `.cm-content`; no edit-source control; cursor at 0:0 | ✅ |
| 5 | Typing in an empty Live Preview note | text lands in the note, on a line below the header | ✅ |
| 6 | Front matter | widget below the properties, above the first body line | ✅ |
| 7 | Raw Source mode | no header | ✅ |
| 8 | A note with a token keeps its own header | token header only (reading view + Live Preview), no `.jf-header-auto` | ✅ |
| 9 | A note with a `journal-header` code block keeps its own header | block header only, no `.jf-header-auto` | ✅ |
| 10 | Typing a token / a block in Live Preview hands over, removing it hands back | automatic ↔ token widget swap | ✅ |
| 11 | Reading view follows a token written to / removed from the file | automatic ↔ token header swap, never two | ✅ |
| 12 | Header survives scrolling far away | `.mod-header` leaves the DOM (precondition), file changes, header back on return, still one | ✅ |
| 13 | Non-entries get none | date-named note outside a journal folder, `journal-folder.md`, ordinary note — reading view + Live Preview | ✅ |
| 14 | Folder gains / loses journal status | creating `journal-folder.md` shows the header, deleting it removes it | ✅ |
| 15 | *Show header automatically* off | none in reading view / Live Preview; token and block notes still render; back on restores | ✅ |
| 16 | Hover previews | none at `note`, present at `hover`; embeds still none at `hover` | ✅ |
| 17 | Embeds | at `everywhere`: whole-note embed has one, heading embed none, token-note embed uses its token | ✅ |
| 18 | Settings tab | both rows present; dropdown + toggle persist; surfaces row hidden while off | ✅ |
| — | PDF export (`print` surface) — needs the native save dialog; verified by hand, slot rules unit-tested | | ⬜ |
| — | Hover preview / embed of an *empty* note gets no header (documented limitation — no post-processor call) | | ⬜ |

### Calendar (in-note) — `calendar.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Day cells + weekday header render | ≥28 `[data-jf-cell="day"]` | ✅ |
| 2 | exists/missing cell state classes | class on existing vs empty day | ✅ |
| 3 | Year/Month picker opens | `[data-jf-date-picker]`, 12 `[data-jf-month-select]` | ✅ |
| 4 | Past empty cell → confirm → note created | confirm `.mod-cta`; file created on disk | ✅ |
| 5 | Quarter cell gated by `quartersEnabled` | 0 off / ≥1 on | ✅ |
| 6 | prev/next arrows scroll months | next→Jul, prev→May cells appear | ✅ |
| 7 | Current link jumps to today's month | June cell back in view | ✅ |
| — | Note-month jump; sidebar single-month parity | | ⬜ |

### Task rendering — `tasks-render.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | In-note `journal-tasks` block renders rows | `[data-jf-task-list="note"]` + `[data-jf-task-item]` | ✅ |
| 2 | Plugin-rendered status icons | `[data-jf-status-icon]` present | ✅ |
| 3 | Document-body checkbox swap | `li[data-jf-doc-line]` + `[data-jf-doc-icon]` | ✅ |
| 4 | Sidebar task panel + scope trigger | `[data-jf-task-list="sidebar"]` + `[data-jf-scope-trigger]` | ✅ |
| 5 | Tasks grouped under source note | `[data-jf-task-group="note"]` | ✅ |
| 6 | Category section for matching tasks | `[data-jf-task-group="category"][data-jf-group-id="important"]` | ✅ |
| 7 | Truncation footer at the cap | `[data-jf-increase-cap]` with `tasksMaxItems:1` | ✅ |
| 8 | Group collapse/expand interaction | caret `aria-expanded` flips; `[data-jf-task-item]` count → 0 then restored | ✅ |

### Task status — `task-status.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Left-click cycles open→in-progress (disk) | note contains `- [/]` | ✅ |
| 2 | Right-click opens status picker | `[data-jf-status-picker]` + ≥3 options | ✅ |
| 3 | Picking a status persists | note contains `- [-]` | ✅ |
| 4 | Sidebar panel cycle writes to disk | note contains `- [/]` | ✅ |
| 5 | Theme-rendering flow keeps native checkbox | native input, no `[data-jf-doc-icon]` | ✅ |
| 6 | `taskClickOpensPicker` makes left-click open the picker | `[data-jf-status-picker]`, status unchanged | ✅ |
| — | Self-cycling status opens picker on click | | ⬜ |

### Task nested collapse — `task-nested-collapse.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Collapsible task icon owns its centre (regression) | `elementFromPoint` at the icon centre resolves to `[data-jf-doc-icon]`, not `.list-collapse-indicator` (with overlap guard) | ✅ |
| 2 | Coordinate click cycles the status, does not fold | `li` not `is-collapsed`; note contains `- [/] parent task` | ✅ |
| 3 | Fold control still folds on its exposed edge | `is-collapsed` toggles after clicking the indicator edge | ✅ |

### Task status — live preview — `task-live-preview.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Left-click the live-preview icon cycles open→in-progress | `data-jf-icon-status`=in-progress; editor buffer `- [/]`; persists to disk after save | ✅ |
| 2 | Click in the marker gap right of the icon still cycles (regression) | `elementFromPoint` in the gap resolves to `[data-jf-task-icon]`; gap-click cycles the buffer to `- [/]` | ✅ |
| 3 | Right-click opens the status picker | `[data-jf-status-picker]` + ≥3 options; task unchanged | ✅ |

### Task migration — `task-migration.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | "Migrate to note" picker lists sibling tasks | `[data-jf-migrate-group]` / `[data-jf-migrate-task]`; confirm disabled | ✅ |
| 2 | Migrating stamps origin + copies to dest | origin `- [>]`, dest contains task, unticked untouched | ✅ |
| 3 | Cancel changes nothing | source file unchanged | ✅ |
| 4 | Cross-reference links written | origin→dest day, dest→origin day | ✅ |
| — | Reference opacity styling; `migrate-task-on-line` / `from-note` flows | | ⬜ |

### Migration-reference rendering — `migration-reference-render.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Live preview renders `lucide:` marker as icon | `.jf-migration-ref-live .jf-migration-ref-icon svg`; raw token gone | ✅ |
| 2 | Source mode keeps the raw token | no `.jf-migration-ref-live`; `lucide:redo-dot` shown in a `.cm-line` | ✅ |

### Task scope (sidebar) — `tasks-scope.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Scope summary reflects baseline | summary contains "Day" | ✅ |
| 2 | Panel opens with anchor/range/folders/filter | all four `[data-jf-scope-section]` | ✅ |
| 3 | Range change persists | `tasksSidebarRange` saved | ✅ |
| 4 | Anchor change persists | `tasksSidebarAnchor` saved | ✅ |
| 5 | All-folders persists | `tasksSidebarFolderMode` saved | ✅ |
| 6 | Show-completed toggle persists | `tasksShowCompleted` flips | ✅ |
| 7 | Quarter range gated by `quartersEnabled` | option absent/present | ✅ |

### Signifiers — `signifiers.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Reading-view gutter icons | `[data-sig-id="priority"]` / `"inspiration"` | ✅ |
| 2 | Matched tag hidden (reading) | `a.tag.jf-signifier-hidden-tag` | ✅ |
| 3 | margin-column adds column modifier | `.jf-signifier-column` | ✅ |
| 4 | per-row margin drops column modifier | gutter yes, column no | ✅ |
| 5 | Live-preview gutter marker | `.jf-signifier-gutter.jf-signifier-live [data-sig-id]` | ✅ |
| 6 | Source mode is raw (no gutter, tag verbatim) | no `.jf-signifier-gutter`, `#important` shown in a `.cm-line` | ✅ |
| 7 | Active-line reveal (live preview) | cursor line shows tag, other line hides it | ✅ |
| — | Reserve-gutter padding (measurement — unit-tested in computeReserve) | | ⬜ |

### Auto-template — `auto-template.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | New journal note seeded | note body contains template | ✅ |
| 2 | Non-journal note not seeded | no template content | ✅ |
| 3 | Disabled → empty | no template content | ✅ |
| 4 | Per-tier template selection | daily note uses daily-tier body | ✅ |
| 5 | No template files, automatic headers on | new note stays empty | ✅ |
| 6 | No template files, automatic headers off | new note gets the `{journal-header}` token | ✅ |

### Settings tab — rendering — `settings.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Declarative sections render | `.setting-group` + named rows | ✅ |
| 2 | Expected sub-pages exist | template/patterns/Tasks/Signifiers `.mod-navigable` entries | ✅ |
| 3 | Navigating a sub-page swaps content | Tasks content, `[data-jf-settings-page="signifiers"]` | ✅ |
| 4 | Settings search finds plugin options | "quarterly" surfaces *Enable quarterly notes* | ✅ |

### Settings tab — config editing — `settings-config.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Dropdown edit persists | `startOfWeek` → `monday` in data.json | ✅ |
| 2 | Text field edit persists | `journalFolderTitle` saved | ✅ |
| 3 | Toggle edit persists | `quartersEnabled` → true | ✅ |
| 4 | Moment-pattern edit persists (Patterns) | `dailyNoteShortTitlePattern` saved | ✅ |
| 5 | Add signifier persists + opens editor | `signifiers` +1, `[data-jf-editor-save]` | ✅ |
| 6 | Add→Save keeps list intact (3.0.1 regression) | pre-existing ids survive | ✅ |
| 7 | Remove signifier persists | `signifiers` −1 | ✅ |
| 8 | Add/remove category persists (Tasks) | `taskCategories` ±1 | ✅ |
| 9 | Task-flow drill-down + breadcrumb | flow detail ↔ overview | ✅ |

### Per-folder config — `folder-config.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Initialise a new journal folder | `journal-folder.md` seeded with title | ✅ |
| 2 | Edit folder config writes kebab front matter | Default/Custom gate → `daily-note-short-title-pattern:` in config note | ✅ |
| 3 | Concrete value writes override; "Default" removes it (inherit) | `quarters-enabled: true` written, then key removed; title override preserved | ✅ |

### Sidebar — `sidebar.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Folder label + mode tag | label "Journal", mode "Dynamic" | ✅ |
| 2 | Folder picker switches folder | label → "Work" | ✅ |
| 3 | More… menu lists actions | init-folder + mode-toggle items | ✅ |
| 4 | Mode toggle persists | `sidebarMode` = static | ✅ |
| 5 | Dynamic mode follows active note | label follows Work note | ✅ |
| (Initialise-folder + Edit-folder-config covered in `folder-config.spec.mjs`) | | | ✅ |

### Ribbon menu + theme — `ribbon-theme.spec.mjs`
| # | Scenario | Assertion | Status |
|---|----------|-----------|--------|
| 1 | Ribbon menu command opens panel | `[data-jf-ribbon-menu]` + items + theme item | ✅ |
| 2 | Theme toggle flips color scheme | `app.getTheme()` changes (restored after) | ✅ |
| 3 | Menu action placed on ribbon / off | own ribbon icon + no menu row; off → neither | ✅ |

## Notes on remaining ⬜ candidates

Only a handful of low-value / awkward-to-automate cases remain ⬜:
- **Self-cycling status opens picker on click** — needs a task pre-seeded in a
  self-cycling status (no built-in flow has one — `next === id` only arises from
  custom config); the behaviour is unit-tested via `opensPickerOnClick`, and the
  global `taskClickOpensPicker` opt-in (the same picker-on-click path) is now
  covered in `task-status.spec.mjs`.
- **Reference opacity styling / `migrate-task-on-line` / `from-note` flows** —
  migration mechanics + cross-references are covered; these are extra entry
  points and a CSS opacity detail.
- **Reserve-gutter padding** and **live-preview tag-reveal edge cases** — the
  pure logic (`computeReserve`, `computeTagHideRanges`) is unit-tested; the DOM
  measurement is theme-dependent and brittle to assert exactly.
- **note-month jump**, **sidebar single-month parity**.

Live-preview task interaction — previously an untested surface — is now covered
in `task-live-preview.spec.mjs`, including a regression test for the marker-gap
click-through fix (a gap click resolving to the icon rather than the editor
line). Group collapse/expand is covered in `tasks-render.spec.mjs`.

Each is a straightforward addition using the same `ctx` helpers and `data-jf-*`
hooks — append a `[name, async (ctx)=>{…}]` entry to the relevant spec. The
fixtures already include the notes they'd need.
