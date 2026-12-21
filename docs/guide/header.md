# The journal header

[← Going further](README.md)

Every journal note gets a header automatically. A note with a [recognised name](../../README.md#how-notes-are-named) in a journal folder shows the header at its top — below the note's title and properties — in reading view and in Live Preview. Nothing has to be in the note.

![A journal note in Live Preview showing its header automatically](../screenshots/header-automatic-live-preview.png)

**Source mode** never shows the header; it stays a raw editing view.

## Where the header shows

Two settings under *Settings → Community plugins → Journal Folder → Journal header* control it. Both apply to the whole vault:

- **Show header automatically** — on by default. Turn it off to stop the plugin adding a header to journal notes.
- **Automatic header appears in** — where the header shows besides the note's own tab:

  | Choice | The note's own tab | Hover previews | Embeds and PDF export |
  | --- | --- | --- | --- |
  | *The note's own tab* (default) | Yes | No | No |
  | *Own tab and hover previews* | Yes | Yes | No |
  | *Everywhere, including embeds and PDF export* | Yes | Yes | Yes |

A note opened in a split or a pop-out window counts as its own tab. An embed of one heading or block of a note (`![[2026-05-04#Notes]]`) never gets a header, and neither does a hover preview or embed of a note that is completely empty.

## What the header shows

### Daily note

![Daily note header](../screenshots/header-daily.png)

The main row shows: a backward chip, the **More…** button, *Today* (only if the note isn't today's), and a forward chip. The folder title above it is optional (see [Folder title](#folder-title)).

- **Backward** — the closest earlier daily note that exists, or the previous day if the date is today or in the future.
- **Forward** — the closest later daily note that exists, or the next day if the date is today or in the future.
- **Today** — opens today's daily note.
- **More…** — opens the popover described [below](#the-more-popover).

### Weekly note

![Weekly note header](../screenshots/header-weekly.png)

Backward and forward chips step by week; *Today* always shows.

### Monthly note

![Monthly note header](../screenshots/header-monthly.png)

Backward and forward chips step by month; *Today* always shows.

### Yearly note

![Yearly note header](../screenshots/header-yearly.png)

Backward and forward chips step by year; *Today* always shows.

Quarterly notes, if you [turn them on](quarterly-notes.md), work the same way.

## The More popover

The chips on the main row are deliberately few. Jumps to larger periods, and lists of the smaller periods inside the current one, live in the *More…* popover.

### From a daily note

![More popover, daily note](../screenshots/more-popover-daily.png)

**Jump to** lists the larger periods that contain the current note: year (`2026`), month (`May`), week (`W19`) — plus the quarter when [quarterly notes](quarterly-notes.md) are on, as in the screenshot. A link is shown when a note exists for that period, or the period is current or in the future. When a note straddles a boundary (a week that crosses March and April, say), every overlapping period is listed; past periods without a note are shown inactive.

The **Show calendar** / **Hide calendar** toggle on the right opens or closes the [calendar](calendar.md).

### From a weekly note

![More popover, weekly note](../screenshots/more-popover-weekly.png)

A weekly note also has a **Day** section listing each day in the week.

### From a monthly or yearly note

![More popover, monthly note (calendar visible)](../screenshots/more-popover-monthly.png)

A monthly note lists its **Weeks**; a yearly note lists its **Months**. A yearly note has nothing larger to jump to, so the calendar toggle moves to the right of the *Month* heading.

## Folder title

The small title row above the date is the folder title. It is chosen like this:

1. A title set for the folder itself — *Edit folder configuration → General* (see [Settings](settings.md)). *Initialise a new journal folder* fills this in with the folder's name.
2. Otherwise, if **Use folder name as default folder title** is on, the folder's name.
3. Otherwise the row is left out:

![Header with no folder title](../screenshots/header-no-folder-title.png)

## Title patterns

How dates are written in the header is configurable under *Settings → Community plugins → Journal Folder → Note title patterns*. Each kind of note has three patterns:

- **Title pattern** — the large title of the note.
- **Short link pattern** — the chips and links pointing at notes of that kind. Keep it short; several chips sit side by side.
- **Cross-year link pattern** — used when a link points at a note in a different year, so the year change is visible.

Patterns use [moment.js format syntax](https://momentjs.com/docs/#/displaying/format/). For weekly notes use `gg` or `gggg` for the year, not `YYYY` — otherwise the displayed year drifts from the note's name around New Year.

Patterns can also be set per folder (see [Settings](settings.md)).
