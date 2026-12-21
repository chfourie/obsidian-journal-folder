# The header token and code block

[← Older and under-the-hood ways](README.md)

Since 3.8.0 every journal note shows its header **automatically** — see [The journal header](../guide/header.md). The `{journal-header}` token and the `journal-header` code block from earlier releases are no longer required. Both still work, and a note that has one keeps using it.

| | Automatic header (recommended) | `{journal-header}` token | `journal-header` code block |
| --- | --- | --- | --- |
| What goes in the note | **Nothing** | One line | A fenced block |
| Where the header sits | Top of the note, below title and properties | Where you put the token | Where you put the block |
| Hover previews, embeds, PDF export | As chosen in *Automatic header appears in* | Always | Always |
| Per-header `key: value` settings | No | No | Yes |

## Notes that already have a token or a code block

There is nothing you have to do: those notes render exactly as before. A note that contains a token or a block **uses that one instead** of the automatic header.

If you would rather have a note use the automatic header, delete its `{journal-header}` line — or the fenced block, together with the `%% … %%` comment line above it — and the header moves to the top of the note. Keep a token where its position matters, and keep a block that carries `key: value` settings.

Template notes you wrote yourself are left alone too; a template that contains a token keeps putting it into new notes until you remove that line.

## When you might still place one

- You want the header somewhere other than the top of the note.
- You want it wherever the note is rendered — every embed, hover preview and PDF export — regardless of the *Automatic header appears in* setting.
- You want a header in a hover preview or embed of a completely **empty** note (the automatic header has nothing to attach to there).
- You want per-header settings, which only the code block carries.
- You keep *Show header automatically* turned off. A note then shows a header only where it has a token or a block, as in 3.7.

## The `{journal-header}` token

```markdown
{journal-header}
```

The plugin renders a header, keyed off the note's filename, in place of that line. The token is matched case-insensitively and tolerates spaces inside the braces, but it must be the only thing on its line; inside a fenced code block or front matter it stays plain text.

### In the editor

In **Live Preview** a header that comes from a token stays rendered wherever the cursor goes — it never falls back to its raw text because the cursor happens to be on that line:

- The cursor passes over the header in one step. Arrowing down from the line above lands on the line below, and the other way round; a note that opens with its cursor at the very top starts on the line under the header, so you can just type.
- To edit the token itself, click the **`</>` edit-source icon** in the header's top-right corner. The token text shows with the cursor inside it; the header renders again as soon as the cursor leaves the token.
- A selection that spans the header keeps it rendered (and deleting that selection deletes the token with it).
- A header on the note's last line lets the cursor rest at its end, so **Enter** opens a line below it; **Backspace** there steps into the token's source rather than deleting the header.

**Source mode** shows the raw `{journal-header}` text, as it does for everything else.

![A header placed with a `{journal-header}` token, rendered in Live Preview with the edit-source icon in its top-right corner](../screenshots/header-live-preview.png)

## The `journal-header` code block

Before the token there was a fenced code block, and it keeps working exactly as before:

````markdown
```journal-header
```
````

When you do place a header yourself, **prefer the token** unless you need per-header settings. How the two differ:

| | `{journal-header}` token | `journal-header` code block |
| --- | --- | --- |
| Source | One line | Two fence lines, usually plus a comment line above |
| Live Preview, cursor on it | **Stays rendered**; the cursor passes over it | Falls back to raw text while the cursor is inside the fence |
| Editing its source | Click the `</>` edit-source icon | Move the cursor into the block |
| Leading `%% … %%` comment line | Not needed | Recommended, to keep the cursor off the fence when a note opens |
| Per-header `key: value` settings | Not supported | Supported |
| Reading view / Source mode | Rendered header / raw text | Rendered header / raw text |
| Used by the built-in default template | Only while *Show header automatically* is off | No (was the default up to 3.6.1) |

The code block is rendered by Obsidian's own code-block machinery, which is why it shows its source whenever the cursor is inside it — and why notes written for it often start with a hidden comment line such as `%% JOURNAL NOTE %%`, to give the cursor somewhere else to land.

### Per-header settings

Lines of the form `key: value` inside the block override that setting for that one header:

````markdown
%% EDITING %%
```journal-header
default-calendar-visible-desktop: true
daily-note-title-pattern: dddd, Do MMMM YYYY
quarters-enabled: true
```
````

The keys are listed in the [settings reference](manual-settings.md#settings-reference).

## Templates and the token

- **Previewing a template with its header.** A template note that contains the token (or a block) renders **as the current period's entry** — header, calendar and signifiers — so you see what a fresh note will look like. A corner **TEMPLATE** ribbon marks the preview, and its links and calendar cells are display-only. A template without a token or block is shown as the plain note it is; the automatic header is for journal entries only.

  ![A monthly template note previewed live as the current month, with the TEMPLATE ribbon in the corner](../screenshots/template-preview.png)

- **Putting a token in every new note.** Add a `{journal-header}` line to a [template note](../guide/templates.md) to fix where the header sits in new notes.
- **With *Show header automatically* off**, the built-in default template is the `{journal-header}` token on a line of its own, and **Create template files** creates template notes holding that line. With it on, both are empty.

## Outside journal notes

Outside a journal note or a recognised template note, the token (like the code block) does nothing — reading view renders nothing in its place, and the editor leaves it as plain, editable text. So a template body containing it stays harmless if it's pasted into `journal-folder.md` or any other note. For the code block, an error only shows if the block's content is malformed config, not because the note's name isn't a journal name.
