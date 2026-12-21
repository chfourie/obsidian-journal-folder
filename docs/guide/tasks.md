# Tasks

[← Going further](README.md)

The plugin gathers the Markdown tasks (`- [ ] …`) you write in your journal notes and lists them in the sidebar, so you can see what's open for today, this week or this month without opening each note.

A task belongs to the note it is written in. A task in Tuesday's daily note is a Tuesday task; a task in a weekly note belongs to that week. There are no due dates to maintain.

- [The task panel](#the-task-panel)
- [Changing a task's status](#changing-a-tasks-status)
- [Task flows](#task-flows)
- [Task categories](#task-categories)
- [Migrating tasks between notes](#migrating-tasks-between-notes)
- [Other task settings](#other-task-settings)

## The task panel

Turn it on from the sidebar: **More... → Show task panel**. It appears below the calendar.

![Sidebar tasks panel](../screenshots/sidebar-tasks-panel.png)

The plugin menu also offers **Open Journal Tasks sidebar** — a slimmer sidebar with only the task panel, and its own separate selection.

Each row shows the task's status icon, its text (links work), and a small chip that opens the note it came from. Daily tasks come first, then weekly, monthly, quarterly and yearly.

### Choosing which tasks show

The panel header shows the task count and a **Scope ▾** link. The line under it summarises the current choice, for example `Today · Week · All folders · Active`. **Scope ▾** opens four choices:

- **Anchor** — where to start from. *Today*, or *Current note* (the day, week, month or year of the journal note you're in).
- **Range** — how far to widen from there: *Day / Week / Month / Quarter / Year*, or *All* for every task regardless of date. *Quarter* appears only when [quarterly notes](quarterly-notes.md) are on.
- **In folders** — *Current note's folder*, *All journal folders*, or one specific folder.
- **Filter** — whether completed tasks are shown. When they're hidden the header tells you how many.

Changes apply immediately, and the panel stays open so you can change several at once.

## Changing a task's status

- **Left-click** the status icon to move the task to its next status.
- **Right-click** (long-press on mobile) to open the **status picker** and choose any status.

![The status picker, opened from a task's status icon](../screenshots/task-status-picker.png)

If you'd rather always pick from the list, turn on **Left-click opens the status menu** under *Settings → … → Tasks*.

## Task flows

A **task flow** is the set of statuses a task can move through. Four built-in templates are provided as starting points:

| Template | Statuses |
| --- | --- |
| **Simple** | `[ ]` `[x]` |
| **Kanban** | `[ ]` `[/]` `[x]` |
| **Bullet Journal** | `[ ]` `[/]` `[x]` `[>]` `[-]` `[d]` |
| **GTD** | `[ ]` `[/]` `[?]` `[x]` |

Flows are managed in *Settings → Community plugins → Journal Folder → Tasks → Task flows*. They are shared by the whole vault; each folder chooses *which* flow it uses in its [folder settings](settings.md).

![Task flows page — overview with flow list](../screenshots/settings-tasks-overview.png)

Open a flow to apply a template, save it under a new name, delete it, or edit its statuses.

![Flow detail — status list](../screenshots/settings-tasks-flow-detail.png)

Each status has:

- **Label** — its name, e.g. *Open*, *In progress*, *Done*.
- **Markdown character** — the character between the brackets in your note, e.g. a space, `/` or `x`.
- **Active** — on for work that's still open; off for statuses that count as completed.
- **Next status** — where a left-click moves the task. Point a status at itself and a left-click opens the status picker instead.
- An **icon** and a **shape**, with colours.

![Status detail — basics + icon + shell](../screenshots/settings-tasks-status-detail.png)

The flow as a whole has a **Rendering** choice: *Plugin icons* (the plugin draws the icons you configured) or *Theme checkbox* (your theme draws the checkbox). See [Themes and the Tasks plugin](themes-and-tasks-plugin.md).

## Task categories

A **task category** groups tasks by tag. Tasks carrying a category's tag are collected into their own section at the top of the task panel, above the per-note groups. A task with several category tags appears under each. An **Important** category (the `#important` tag) is provided by default.

Categories are shared by the whole vault and managed in *Settings → … → Tasks → Task categories*.

**Also show categorized tasks under their note** decides whether a categorized task appears in its note's group as well, or only under its category.

### Keeping a category out of wider views

A category can have a **Maximum range** — *Day*, *Week*, *Month*, *Quarter* or *Year* (default *None*). Its tasks then show no further out than that range.

![Editing a category's maximum range](../screenshots/task-category-edit.png)

For example, a **Local** category for `#local`, limited to **Day**, keeps those tasks out of the *Week*, *Month*, *Year* and *All* views when the panel is anchored on *Today*. Day-specific chores stay on their day.

- A panel set to a smaller range than the limit still wins.
- A task in several limited categories uses the smallest limit.
- When the panel is anchored on *Current note*, the limit is measured from the whole period of that note — so on a monthly note a Day-limited task still shows for that month.
- The limit affects the task panel only. In its own note the task is an ordinary checkbox.

## Migrating tasks between notes

Bullet-journal style, *migration* moves an unfinished task to another note **in the same folder** — rolling today's leftovers onto tomorrow, or a week's open items into the next week.

When you migrate a task:

1. The original is marked with the flow's *migrated* status (such as `[>]`), so it reads as moved rather than done and leaves the active lists.
2. A copy is added to the destination note.
3. Each gets a small link to the other, so you can follow the trail both ways.

![Migration reference in reading view](../screenshots/task-migration-reading.png)

The links are faded so the note stays readable, and brighten when you hover them.

### How to migrate

- **One task** — right-click the task line in the editor → *Migrate task…*, or use **Migrate task…** in the status picker.
- **Several tasks** — the note's file menu (⋯) offers *Migrate tasks from this note…* and *Migrate tasks to this note…*. Tick the tasks you want and confirm.

![Migration picker](../screenshots/migration-picker.png)

Migration needs a flow with a **Migrated status** set (on the flow's page). The Bullet Journal template has one.

### Migration settings

Under *Settings → … → Tasks*:

- **Migration placement** — where copies land: *After the last task*, *Top of note*, *End of note*, or *Under a heading*.
- **Migration heading** and **Migration heading level** — the heading used for *Under a heading*, and the level it is created at if the note doesn't have it yet.
- **Reference on the original task** / **Reference on the migrated copy** — turn either link off.
- **Reference style** — text, emoji or icon markers.
- **Reference opacity** — how faded the links are.

Placement and heading can also be set per folder.

## Other task settings

Under *Settings → … → Tasks*:

- **Maximum tasks shown** — the most tasks the panel lists (default 200). When there are more, a line at the bottom says so.
- **Cycle / render tasks** — *Task lists only* (default) means the plugin handles tasks only in its own task panel and leaves the checkboxes in your notes to Obsidian. *Everywhere* makes the plugin also draw and handle every checkbox in your notes, using your task flow. Stay on *Task lists only* if another plugin or your theme handles checkboxes — see [Themes and the Tasks plugin](themes-and-tasks-plugin.md).
