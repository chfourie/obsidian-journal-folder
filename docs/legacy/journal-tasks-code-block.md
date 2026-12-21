# The `journal-tasks` code block

[← Older and under-the-hood ways](README.md)

The [sidebar task panel](../guide/tasks.md) is the recommended way to see your tasks. The `journal-tasks` code block shows the same task list *inside a note*. It is still supported, and existing blocks keep working.

````markdown
```journal-tasks
units: weekly, monthly, quarterly, yearly
```
````

The plugin replaces the block with the same task list the sidebar uses — status icons, the status picker, task categories and signifiers all behave the same way.

## Which tasks it shows

- **Inside a journal note**, the block lists tasks for that note's own period. A block in a weekly note lists tasks from that week's daily notes, plus the weekly note itself.
- **Inside any other note**, it lists today's tasks.

## Keys

Optional; case-insensitive and tolerant of separators.

| Key | Default | Notes |
| --- | --- | --- |
| `folders` | the host note's folder | Required when the host note isn't itself a journal note. Comma-separated paths. |
| `units` | all kinds of note (quarterly only when quarters are enabled) | Restricts which notes are scanned: `daily`, `weekly`, `monthly`, `quarterly`, `yearly`. |
| `show-completed` | `false` | Seeds the list's *Show completed* toggle. Toggling in the rendered list does **not** write back to the note. |
| `max-items` | the *Maximum tasks shown* setting | The most tasks this block lists. |

```
folders: my-journal, work-journal
units: daily, weekly
show-completed: true
max-items: 30
```

## Things that differ from the sidebar

- **Category range limits.** A block is always anchored on its host note, so a category's [maximum range](../guide/tasks.md#keeping-a-category-out-of-wider-views) is measured across the note's whole period, exactly as with the sidebar's *Current note* anchor.
- **Cycle / render tasks.** With the setting on *Task lists only*, `journal-tasks` blocks count as task lists: the plugin handles clicks in them.

## Next to Tasks-plugin queries

The two kinds of block answer different questions and can live in the same note:

- **`tasks` block (Tasks plugin)** — query by metadata (`due before next week`, `priority is high`, `path includes Project`).
- **`journal-tasks` block (Journal Folder)** — tasks from the journal notes that fall in the host note's period.

A weekly review note can hold both: a `journal-tasks` block listing everything written down during the week, and a Tasks-plugin block below it for `due before tomorrow`.
