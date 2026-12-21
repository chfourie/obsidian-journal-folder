# Themes and the Tasks plugin

[← Going further](README.md)

Journal Folder writes tasks with the checkbox characters most themes and plugins already understand (`[ ]` `[/]` `[x]` `[>]` `[-]` `[d]` `[?]`), so your notes stay portable.

- [Using a theme that styles checkboxes](#using-a-theme-that-styles-checkboxes)
- [Using the Obsidian Tasks plugin](#using-the-obsidian-tasks-plugin)

## Using a theme that styles checkboxes

Themes such as **Minimal**, **Things**, **AnuPpuccin** and **Border** draw their own checkboxes for these characters. You choose, per [task flow](tasks.md#task-flows), who draws the checkbox.

### The two rendering modes

Each flow has a **Rendering** setting, on the flow's page under *Settings → … → Tasks → Task flows*:

- **Theme checkbox** — the plugin shows Obsidian's ordinary checkbox and your theme styles it. Choose this when your theme handles every character in the flow.
- **Plugin icons** — the plugin draws the icon and shape you configured for each status. Choose this when the flow uses characters your theme doesn't know, or when you want the same look in every theme.

The mode applies to the whole flow. If your theme styles some of the flow's characters but not others, keep the flow on **Plugin icons**.

### A good starting point

1. Apply the built-in template that matches how you work (Simple, Kanban, Bullet Journal or GTD).
2. If your theme styles every character in that flow, set *Rendering* to **Theme checkbox**.
3. Otherwise leave it on **Plugin icons**.

### Checkboxes in your notes

By default the plugin only handles tasks in its own task panel; the checkboxes in your notes are left to Obsidian and your theme. That is the safest choice when a theme drives the look.

To have the plugin draw every checkbox in your notes too, set **Cycle / render tasks** to *Everywhere* (under *Settings → … → Tasks*). For a flow on **Plugin icons**, the plugin's icons then replace the theme's checkboxes in your notes as well.

### Good to know

- Under **Theme checkbox**, a character your theme doesn't know shows as a plain checkbox. Switch the flow to **Plugin icons** if that bothers you.
- Theme and snippet styling for checkboxes only reaches flows on **Theme checkbox**.
- Some themes style a task as finished only for `[x]`. The plugin still treats other completed statuses (`[>]`, `[-]`) as completed when filtering, even if the theme doesn't show them that way.

## Using the Obsidian Tasks plugin

The community **[Tasks](https://publish.obsidian.md/tasks/)** plugin and Journal Folder share the same checkbox characters and work side by side.

They do different jobs. Journal Folder shows what's written in your journal for the current day, week or month. The Tasks plugin queries by due date, recurrence, priority and more. Use the task panel for "what's on this week", and Tasks-plugin queries for due dates and vault-wide rollups.

### Shared characters

| Character | Meaning |
| --- | --- |
| `[ ]` | open |
| `[/]` | in progress |
| `[x]` | done |
| `[>]` | forwarded / migrated |
| `[-]` | cancelled |

Start a flow from the **Bullet Journal** or **Kanban** template, leave the characters as they are, and both plugins read the same notes.

### Recommended: leave *Cycle / render tasks* on *Task lists only*

With both plugins installed, keep Journal Folder's **Cycle / render tasks** on its default, *Task lists only*. Journal Folder then handles tasks only in its own task panel, and the checkboxes in your notes belong to Obsidian and the Tasks plugin. The two never compete for the same click.

*Everywhere* also works, but the Tasks plugin's hover preview, edit dialog and query results may behave differently on those checkboxes.

### Which statuses count as done

Each plugin decides this for itself. To have both treat `[>]` and `[-]` as done:

- **Journal Folder** — turn **Active** off for those statuses in the flow editor. The built-in templates already do.
- **Tasks plugin** — under *Status Settings*, set their *Status Type* to `DONE` or `CANCELLED`.

### Cycle order

The Tasks plugin's *Cycle through tasks* command follows its own *Status Settings*. Journal Folder's **Next status** only drives clicks in its own task panel. Set up both if you want the same order from keyboard and mouse.

### Tasks-plugin dates and priorities

The Tasks plugin adds emoji such as `📅 2026-06-15`, `⏫` or `🔁 every week` to the task text. Journal Folder leaves that text exactly as it is — it shows in the task panel, and changing a status keeps it.
