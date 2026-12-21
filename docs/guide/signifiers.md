# Signifiers

[← Going further](README.md)

In a paper bullet journal, *signifiers* are little marks in the margin — a star for something important, an exclamation for an idea — that let you scan a page without reading every line. This plugin does the same: bind an **icon** to a **tag**, and wherever the tag appears the icon shows in the left margin.

![Signifiers in the margin of a journal note](../screenshots/signifiers-reading.png)

Three are provided by default:

| Signifier | Tag | Icon |
| --- | --- | --- |
| **Priority** | `#important` | ⭐ star |
| **Inspiration** | `#inspiration` | 💡 lightbulb |
| **Explore** | `#explore` | 👁 eye |

Signifiers work on any line — paragraphs, bullets, headings, tasks. A line can carry several; each tag gets its own icon.

## Adding one to a line

Type the tag, or let the plugin do it:

- The command **Modify signifiers on the current line…** (also in the editor's right-click menu) opens a checklist of your signifiers. Tick or untick and apply.
- While editing, click a line's margin icons to open the same checklist. On a line without one, a faint **+** appears in the margin as you hover — click it to add one.

## Managing signifiers

*Settings → Community plugins → Journal Folder → Signifiers*. Add, reorder and edit them there. Each binds one or more tags to an icon or emoji, with an optional colour.

![The Signifiers settings page](../screenshots/settings-signifiers.png)

Signifiers are shared by the whole vault.

## Where the icon sits

**Placement in notes** offers two layouts, both in the left margin:

- **Single column — all icons far-left** (default) — every icon lines up in one column, however deeply the line is indented.
- **Per entry** — the icon sits just left of each line and follows its indentation.

**Reserve left margin for gutter signifiers** (on by default) keeps a little space at the left edge so icons are never cut off in a narrow pane. Leave it on unless you have a reason not to.

## Hiding the tag

By default the icon replaces the tag text, so notes stay clean:

- **Hide tag in reading view** (on) — reading view shows only the icon.
- **Hide tag in live preview** (on) — the editor shows only the icon; the tag reappears while your cursor is on it, so you can still edit it.
- **Reveal tags on the active line** (off) — when on, all tags on the cursor's line reappear, not just the one the cursor touches.

Turn the hide options off and the icon shows next to the tag instead.

In the task panel the icon always shows and the tag is always hidden.
