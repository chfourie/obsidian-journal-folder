# Journal Folder

An Obsidian community plugin that turns *any* folder in your vault into a journal. Choose a folder, click a day on the calendar, and start writing. Every journal note gets a header for moving between days, weeks, months and years, and a sidebar keeps your calendar and tasks within reach. You never add anything to the notes themselves.

You can keep as many journals as you like in one vault — one for personal notes, one per project, one per client. Each has its own notes and its own settings.

![A daily journal note with its header, and the Journal Folder sidebar open on the right](docs/screenshots/hero-overview.png)

## Install

In Obsidian, open *Settings → Community plugins → Browse*, search for **Journal Folder**, install it and enable it. Requires Obsidian 1.13.0 or newer.

## Getting started

1. Click the **Journal Folder** icon in the ribbon (the left edge of the Obsidian window) and choose **Initialise a new journal folder**. Pick the folder you want to journal in. Any folder works except the top level of the vault.
2. Click the icon again and choose **Open Journal Folder sidebar**.
3. Click today in the sidebar's calendar. Your first daily note is created and opened.
4. Start writing. The header at the top is added for you.

That's all there is to it. To start another journal, repeat step 1 with a different folder.

## How notes are named

A journal note is a note whose name is a date. You rarely type these names — clicking the calendar or the header creates the note for you.

| Kind of note | Example name |
| --- | --- |
| Daily | `2026-05-04` |
| Weekly | `2026-W19` |
| Monthly | `2026-05` |
| Yearly | `2026` |

Other notes in the same folder are left alone.

## What you get

### A header on every journal note

![Daily note header](docs/screenshots/header-daily.png)

- **Back and forward** chips step to the previous and next note.
- **Today** takes you to today's note.
- **More…** jumps to the week, month or year the note belongs to, and shows or hides the calendar.

The header appears by itself, in reading view and while editing. [More about the header →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/header.md)

### A calendar of your whole journal

![Calendar with three months visible](docs/screenshots/calendar-3-months.png)

Days, weeks and months that have a note are highlighted. Click any of them to open its note — or to create it if it doesn't exist yet. Today has a ring around it; the note you're in is filled. [More about the calendar →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/calendar.md)

### A sidebar

![The Journal Folder sidebar](docs/screenshots/sidebar-dynamic.png)

The sidebar holds a folder picker for switching between journals, the calendar, and a **More...** menu with everything else — including the settings for the selected folder. It follows you: open a note in another journal and the sidebar switches to it. [More about the sidebar and menu →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/sidebar-and-menu.md)

### Tasks

![The task panel in the sidebar](docs/screenshots/sidebar-tasks-panel.png)

Write tasks in your journal notes as usual (`- [ ] Call the dentist`). Turn on the task panel from the sidebar — **More... → Show task panel** — and it lists the open tasks for today, this week, or whatever range you choose. Click a task's icon to change its status.

When you're ready for more, you can define your own task statuses, group tasks by tag, and move unfinished tasks on to another day. [More about tasks →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/tasks.md)

### Signifiers

![Signifier icons in the margin of a journal note](docs/screenshots/signifiers-reading.png)

Add `#important`, `#inspiration` or `#explore` to a line and an icon appears in the margin, so you can scan a page at a glance. You can add your own. [More about signifiers →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/signifiers.md)

### Templates for new notes

New journal notes can start from a template, so every entry begins with the sections you want. It is off by default — turn on **Auto-fill new journal notes** under *Settings → Community plugins → Journal Folder → New-note template*. [More about templates →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/templates.md)

### Small extras

- **Open today's journal note** — one click from the ribbon menu, or a command you can give a hotkey.
- **Start a new line below** — a command that starts a new line under the current one without first moving to the end of it. It continues bullets, checkboxes and quotes just like Enter does. Give it a hotkey under *Settings → Hotkeys*.
- **Edit-mode indicator** — an optional coloured line down the left edge of the editor that shows whether you're editing or reading. Turn it on under *Settings → Community plugins → Journal Folder → General*.
- **Light / dark switch** — in the ribbon menu.
- **Quarterly notes** — an optional fifth kind of note. [More →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/quarterly-notes.md)

## Settings

There are two places, and they look alike:

- **For the whole vault** — *Settings → Community plugins → Journal Folder*.
- **For one journal folder** — sidebar → **More... → Edit folder configuration**.

A folder uses the vault-wide settings unless you give it its own. [More about settings →](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/settings.md)

## Going further

- [The journal header](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/header.md)
- [The calendar](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/calendar.md)
- [Sidebar and plugin menu](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/sidebar-and-menu.md)
- [Settings](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/settings.md)
- [Templates for new notes](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/templates.md)
- [Quarterly notes](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/quarterly-notes.md)
- [Tasks](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/tasks.md)
- [Signifiers](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/signifiers.md)
- [Using a theme that styles checkboxes, or the Obsidian Tasks plugin](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/themes-and-tasks-plugin.md)
- [Known issues](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/guide/known-issues.md)

## Coming from an earlier version?

If your notes use a `{journal-header}` token, a `journal-header` or `journal-tasks` code block, or you edit the plugin's settings by hand: all of that keeps working, and you don't have to change anything. It is documented under [older and under-the-hood ways](https://github.com/chfourie/obsidian-journal-folder/blob/master/docs/legacy/README.md).

**New to the plugin? You can skip this.** These older ways are not recommended for new users; the plugin is meant to be used as described above.

## License

GPL-3.0 — see `LICENSE.md`.
