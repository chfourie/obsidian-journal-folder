# Known issues

[← Going further](README.md)

A short, honest list of rough edges we know about. None of them touch your notes or your data — they're cosmetic.

## Fold arrows can overlap margin icons

When a list item has sub-items, Obsidian draws a small **fold arrow** — the triangle you click to collapse the item — just to its left. That arrow sits in the same left margin the plugin uses for its own icons, so the two can overlap:

- **Reading view** — the fold arrow can overlap a [signifier](signifiers.md) icon.
- **Live Preview** — the fold arrow can overlap a task's status icon.

It only happens on lines that have sub-items, and often only while the pointer is over the line. Clicking still does the right thing and nothing in your note changes.

**Why:** the fold arrow is drawn by Obsidian, and where it lands depends on your theme, so no single position is right for everyone.

**Planned (no promises on timing):** an optional, off-by-default setting that nudges the margin icons clear of the fold arrow by an amount you choose.

## Editor line numbers can overlap margin icons

With Obsidian's **Show line numbers** on (*Settings → Editor*), a line number can overlap the margin icon on a line that has a signifier, in Live Preview.

This one isn't planned to be fixed. Line numbers sit at the far left while fold arrows sit next to the text, so one nudge can't clear both — and with the *Per entry* signifier placement there is no consistent gap to move the icons into.

If the two clash for you, turn line numbers off, or use a signifier placement or theme where they don't collide.
