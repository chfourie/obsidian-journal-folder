# Upgrading from older versions

[← Older and under-the-hood ways](README.md)

Upgrades never require you to change your notes. This page explains what changed and what the plugin still honours from earlier setups.

## From 3.7 to 3.8 — the header shows automatically

- Date-named notes in your journal folders that had **no** header now show one.
- Notes that already carry a `{journal-header}` token or a `journal-header` code block are unaffected. Leave them as they are, or [delete the token or block](header-token-and-code-block.md#notes-that-already-have-a-token-or-a-code-block) to hand the note over to the automatic header.
- To go back to 3.7 behaviour, turn off *Settings → Community plugins → Journal Folder → Journal header → Show header automatically*. A note then shows a header only where it has a token or a block.

## Templates stored in settings (older releases)

Earlier releases stored template text in the plugin settings (a *Default template*, an optional *per-tier* mode) and in the body of each folder's `journal-folder.md`.

On first launch after upgrading, that text is **migrated automatically** into [template notes](../guide/templates.md) under your template folder — nothing to do by hand. The old values are left in `data.json` as a backup.

### Template precedence, including the older sources

For a new note the body is resolved in this order, **first non-empty wins**:

1. **Per-folder override** — `<journalFolder>/<override>/<tier>-template.md`, then `<journalFolder>/<override>/default-template.md`.
2. **Legacy folder body** — the markdown body of `journal-folder.md` (everything below its front matter). Still honoured for backward compatibility.
3. **Global template folder** — `<templateFolder>/<tier>-template.md`, then `<templateFolder>/default-template.md`.
4. **Built-in default** — nothing while *Show header automatically* is on (the new note stays empty and still shows its header); the `{journal-header}` token on a line of its own while it is off.

## The `journal-header` code block as the default (up to 3.6.1)

Up to 3.6.1 the built-in template put a `journal-header` code block, with a `%% … %%` comment line above it, into each new note. Those notes keep working. See [The header token and code block](header-token-and-code-block.md).
