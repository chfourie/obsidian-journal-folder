# Sidebar and plugin menu

[← Going further](README.md)

## The plugin menu

Everything the plugin does from outside a note starts at one **ribbon icon** on the left edge of the workspace (the notebook icon, labelled *Journal Folder menu*).

![The plugin menu, open from the ribbon icon](../screenshots/plugin-menu.png)

- **Open today's journal note** — see [The Today action](#the-today-action).
- **Switch to light / dark mode** — flips Obsidian's own *Base color scheme* (the same setting as *Settings → Appearance*). The row always offers the opposite of the current mode.
- **Open Journal Folder sidebar** — shows the [sidebar](#the-sidebar).
- **Open Journal Tasks sidebar** — shows a slimmer sidebar with only the [task panel](tasks.md).
- **Initialise a new journal folder** — pick a folder to turn into a journal.

### Moving actions onto the ribbon

Under *Settings → Community plugins → Journal Folder → Ribbon*, each action can be set to **In the Journal Folder menu** (default), **Top-level ribbon icon** (its own icon on the ribbon), or **Off**. Every action is also a command, so it is always available from the command palette and can be given a hotkey.

### On mobile

Obsidian has no ribbon on phones, so use the **Open Journal Folder menu** command — from the command palette, or pinned to the mobile toolbar (*Settings → Toolbar*).

## The Today action

**Open today's journal note** opens today's daily note in one click, creating it if needed.

- With one journal folder, it opens straight away.
- With several, it asks which folder. **Include folders in the Today picker by default** (under *Settings → … → Today*) decides which folders are offered; a single folder can be included or left out in its own [folder settings](settings.md). If no folder is included, all of them are offered.

## The sidebar

Open it from the plugin menu (**Open Journal Folder sidebar**). It docks in the right sidebar.

![Sidebar in dynamic mode](../screenshots/sidebar-dynamic.png)

From top to bottom: a title showing the current mode, the **More...** link, the folder picker, the [calendar](calendar.md), and — when switched on — the [task panel](tasks.md).

### Folder picker

Every journal folder in the vault is listed in the picker.

![Sidebar folder picker](../screenshots/sidebar-folder-picker.png)

- In **dynamic** mode (the default) the sidebar follows you: open a journal note in another folder and the picker switches to that folder, and the calendar moves to that note's date.
- In **static** mode the sidebar stays on the folder you picked.

### The More... menu

![Sidebar More... menu](../screenshots/sidebar-more-menu.png)

Only the actions that make sense right now are shown:

- **Switch to dynamic / Switch to static** — change the mode.
- **Switch to default folder** — go back to your default folder.
- **Set as default folder** — make the selected folder the default.
- **Show task panel / Hide task panel** — turn the [task panel](tasks.md) on or off.
- **Edit folder configuration** — settings for the selected folder only (see [Settings](settings.md)).
- **Re-populate note from template** — see [Templates for new notes](templates.md).
- **Initialise a new journal folder** — pick any folder that isn't a journal yet. The vault's root folder can't be a journal.

### The hidden settings note

The plugin keeps each folder's settings in a small note called `journal-folder.md` inside that folder. These notes are hidden from the file explorer so they stay out of your way; **Hide journal-folder.md in file explorer** (under *Settings → … → Sidebar*) shows them again. You never need to open one — *Edit folder configuration* does the editing for you.
