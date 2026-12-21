# Settings

[← Going further](README.md)

Settings live in two places:

- **For the whole vault** — *Settings → Community plugins → Journal Folder*.
- **For one journal folder** — sidebar → **More... → Edit folder configuration**.

A folder uses the vault-wide setting unless you give it its own.

## Vault-wide settings

![The plugin settings — grouped sections and sub-pages](../screenshots/settings-root.png)

Small groups sit at the top (General, Journal header, Sidebar, Ribbon, Today, Calendar). The larger areas open as their own pages: **New-note template**, **Note title patterns**, **Tasks** and **Signifiers**. Every option can be found through Obsidian's settings search.

**Reset all to default values**, at the bottom, restores every setting in the plugin.

## Settings for one folder

![The Edit folder configuration modal](../screenshots/folder-config-modal.png)

*Edit folder configuration* looks like the vault-wide settings, but changes only the selected folder. Every row lets you choose between following the vault-wide setting and setting your own:

- Dropdowns have a **Default (*value*)** entry above the other choices.
- On/off settings become a **Default / On / Off** dropdown.
- Text fields and title patterns have a **Default / Custom** selector; the field appears when you choose *Custom*.

Choosing **Default** makes the folder follow the vault-wide setting again — including any later change to it.

Some settings only exist vault-wide and don't appear here: the start of the week, the sidebar and ribbon options, signifiers, and the contents of task flows and task categories. A folder can still choose *which* task flow it uses.
