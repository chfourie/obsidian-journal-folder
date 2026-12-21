# Templates for new notes

[← Going further](README.md)

The plugin can start every new journal note from a template, so each entry begins with the sections you want. Templates are **ordinary notes** — you write and preview them like any other note. The header needs no template; it shows automatically.

## Turning it on

Off by default.

- **For the whole vault** — *Settings → Community plugins → Journal Folder → New-note template → Auto-fill new journal notes*.
- **For one folder** — sidebar → **More... → Edit folder configuration**.

A new note is filled in only when it has a journal [name](../../README.md#how-notes-are-named), sits in a journal folder, and is empty. Existing content is never overwritten.

## Template notes

Each template is a note with a fixed name, kept in a template folder. One per kind of note, plus a fallback:

| Template note | Used for |
| --- | --- |
| `daily-template.md` | daily notes |
| `weekly-template.md` | weekly notes |
| `monthly-template.md` | monthly notes |
| `quarterly-template.md` | quarterly notes |
| `yearly-template.md` | yearly notes |
| `default-template.md` | any kind without its own template |

The whole template note — properties included — is copied into the new entry, so you can template tags and properties too.

Two settings under *New-note template* say where the plugin looks:

- **Template folder** — the vault-wide folder holding the template notes. Default `Templates/journal-folder`. The **Create template files** button creates any that are missing.
- **Per-folder override subfolder** — a subfolder name (default `Templates`) looked up inside each journal folder. Put a `monthly-template.md` in `<journal folder>/Templates/` and that folder uses it instead of the vault-wide one.

## Which template wins

The first one that exists and isn't empty:

1. The journal folder's own template for that kind of note, then its own `default-template.md`.
2. The vault-wide template for that kind of note, then the vault-wide `default-template.md`.
3. Nothing — the new note stays empty and still shows its header.

## Example: a monthly template

Create `Templates/journal-folder/monthly-template.md`:

```markdown
## Theme for the month

## Goals
-
-

## Review
```

Every new monthly note now starts with these sections.

## Re-applying a template

Changed a template after creating some notes? Open one of those notes and choose **Re-populate note from template** in the sidebar's **More...** menu. It **replaces the whole note**, so it asks you to confirm first.

## Using another template plugin instead

[Templater](https://silentvoid13.github.io/Templater/) with *Folder Templates*, or the core *Templates* plugin, work fine alongside Journal Folder if you prefer them. Leave *Auto-fill new journal notes* off in that case.
