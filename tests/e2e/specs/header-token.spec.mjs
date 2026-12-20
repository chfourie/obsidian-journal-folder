/*
Obsidian Journal Folder - Utilities for folder-based journaling in Obsidian
Copyright (C) 2024  Charl Fourie

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

// The one-line `{journal-header}` token. Reading view swaps the token line for
// the header; Live Preview draws it as a CodeMirror block widget that stays
// rendered wherever the cursor goes — the cursor is carried past it rather
// than resting on its line — and shows its source only through the
// edit-source control (or Backspace pressed just after it). Raw Source mode
// and non-journal notes leave the token as plain text.

const RV = '.workspace-leaf.mod-active .markdown-reading-view'
const SRC = '.workspace-leaf.mod-active .markdown-source-view'
const LP_HEADER = `${SRC} .jf-header-token-live .journal-folder-header`
const EDIT_SOURCE = `${SRC} [data-jf-header-edit-source]`

const NOTE = 'Journal/2026-06-04'
const BODY = [
  '{journal-header}',
  'Text directly under the token',
  '',
  '- a list item',
  '',
  '```markdown',
  '{journal-header}',
  '```',
  '',
].join('\n')

// A header on the note's last line: the one place the cursor rests at its end.
const LAST_LINE_NOTE = 'Journal/2026-06-03'
const LAST_LINE_BODY = 'Intro line\n{journal-header}'

const PLAIN_NOTE = 'Misc/token-outside-journal'
const PLAIN_BODY = '{journal-header}\n\nPlain note body\n'

function detachMarkdownLeaves(ctx) {
  return ctx.eval(
    `(()=>{for(const l of app.workspace.getLeavesOfType('markdown'))l.detach();return 'ok'})()`
  )
}

function setCursor(ctx, line, ch) {
  return ctx.inPage(
    `const ed=app.workspace.activeEditor.editor; ed.focus(); ` +
      `ed.setCursor({line:${line},ch:${ch}}); await sleep(250); return true;`
  )
}

function cursor(ctx) {
  return ctx.evalJSON(
    `(()=>{const c=app.workspace.activeEditor.editor.getCursor();return {line:c.line,ch:c.ch};})()`
  )
}

function editorLine(ctx, n) {
  return ctx.evalJSON(`app.workspace.activeEditor.editor.getLine(${n})`)
}

function pressKey(ctx, key) {
  return ctx.inPage(
    `const cm=app.workspace.activeEditor.editor.cm; ` +
      `cm.contentDOM.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,cancelable:true,key:${JSON.stringify(key)}})); ` +
      `await sleep(250); return true;`
  )
}

async function openLivePreview(ctx, note = NOTE) {
  await detachMarkdownLeaves(ctx)
  await ctx.openNote(note, 'source', { raw: false })
}

export const suite = {
  name: 'header-token',
  description:
    'The one-line `{journal-header}` token renders the journal header in reading view and in Live Preview, where it stays rendered wherever the cursor goes and shows its source only through the edit-source control.',
  settings: {},
  before: async (ctx) => {
    await ctx.createNoteViaApp(`${NOTE}.md`, BODY)
    await ctx.createNoteViaApp(`${LAST_LINE_NOTE}.md`, LAST_LINE_BODY)
    await ctx.createNoteViaApp(`${PLAIN_NOTE}.md`, PLAIN_BODY)
  },
  tests: [
    [
      'reading view renders the header in place of the token line',
      async (ctx) => {
        await ctx.openNote(NOTE, 'preview')
        ctx.step('Open a daily note whose first line is the {journal-header} token in reading view.')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} .jf-header-token .journal-folder-header`)),
          'header mounted in the token host'
        )
        const h1 = await ctx.text(`${RV} .journal-folder-header-title`)
        ctx.assert.ok(h1 && h1.length > 0, 'H1 title rendered')
        const shown = await ctx.inPage(
          `const v=document.querySelector(${JSON.stringify(RV)}); ` +
            `return [...v.querySelectorAll('p')].map((p)=>txt(p));`
        )
        ctx.assert.ok(
          shown.includes('Text directly under the token'),
          'the line sharing the token paragraph keeps its own paragraph'
        )
        ctx.assert.ok(
          !shown.some((t) => t.includes('{journal-header}')),
          'no paragraph shows the raw token'
        )
        ctx.assert.eq(
          await ctx.count(`${RV} .journal-folder-header`),
          1,
          'the fenced token stays code — exactly one header'
        )
        await ctx.shot('Token header in reading view', {
          rect: "rectOf('.journal-folder-header')",
        })
      },
    ],
    [
      'reading-view header chips navigate',
      async (ctx) => {
        await ctx.openNote(NOTE, 'preview')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} [data-jf-id="nav-forward"]`)),
          'forward chip present'
        )
        await ctx.click(`${RV} [data-jf-id="nav-forward"]`, { settleMs: 800 })
        const path = await ctx.evalJSON(`app.workspace.getActiveFile().path`)
        ctx.assert.eq(path, 'Journal/2026-06-05.md', 'forward chip opened the next day')
      },
    ],
    [
      'live preview keeps the header rendered when the cursor is put on the token line',
      async (ctx) => {
        await openLivePreview(ctx)
        ctx.step('Open the note in Live Preview and put the cursor on the token line.')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(LP_HEADER)),
          'header rendered in Live Preview'
        )
        let at = await cursor(ctx)
        ctx.assert.eq(at.line, 1, 'a freshly opened note starts its cursor below the first-line header')
        await setCursor(ctx, 3, 0)
        await setCursor(ctx, 0, 0)
        ctx.assert.ok(await ctx.exists(LP_HEADER), 'rendered with the cursor put before the token')
        at = await cursor(ctx)
        ctx.assert.eq(at.line, 1, 'cursor carried to the line below the header')
        ctx.assert.eq(at.ch, 0, 'at the start of that line')
        await setCursor(ctx, 3, 0)
        await setCursor(ctx, 0, 16)
        ctx.assert.ok(await ctx.exists(LP_HEADER), 'rendered with the cursor put after the token')
        at = await cursor(ctx)
        ctx.assert.eq(at.line, 1, 'a cursor arriving from below turns back under a first-line header')
        ctx.assert.eq(await editorLine(ctx, 0), '{journal-header}', 'token text untouched')
        ctx.assert.eq(
          await ctx.count(`${SRC} .journal-folder-header`),
          1,
          'the fenced token stays code — exactly one header'
        )
        ctx.assert.ok(await ctx.exists(EDIT_SOURCE), 'edit-source control present')
        ctx.assert.ok(
          await ctx.exists(`${EDIT_SOURCE} svg`),
          'edit-source control carries an icon'
        )
        await ctx.shot('Token header in Live Preview', {
          rect: "rectOf('.jf-header-token-live')",
        })
      },
    ],
    [
      'typing with the cursor on the header line writes below the header',
      async (ctx) => {
        await openLivePreview(ctx)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(LP_HEADER)), 'header rendered')
        await setCursor(ctx, 0, 0)
        await ctx.inPage(
          `app.workspace.activeEditor.editor.replaceSelection('Typed '); await sleep(250); return true;`
        )
        ctx.assert.eq(await editorLine(ctx, 0), '{journal-header}', 'token line untouched')
        ctx.assert.eq(
          await editorLine(ctx, 1),
          'Typed Text directly under the token',
          'text landed on the line below'
        )
        ctx.assert.ok(await ctx.exists(LP_HEADER), 'header still rendered')
      },
    ],
    [
      'the calendar keeps its day numbers on one line inside the editor widget',
      async (ctx) => {
        await ctx.applySettings({ defaultCalendarVisibleDesktop: true })
        await openLivePreview(ctx)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${SRC} .jf-header-token-live [data-jf-cell="day"]`)),
          'calendar rendered in the widget'
        )
        const wrapped = await ctx.inPage(
          `const cells=[...document.querySelectorAll(${JSON.stringify(`${SRC} .jf-header-token-live [data-jf-cell="day"]`)})]; ` +
            `const h=cells.map((c)=>Math.round(c.getBoundingClientRect().height)); ` +
            `return {min:Math.min(...h),max:Math.max(...h),ws:getComputedStyle(cells[0]).whiteSpace,ow:getComputedStyle(cells[0]).overflowWrap};`
        )
        ctx.assert.eq(wrapped.min, wrapped.max, 'every day cell has the same height (no wrapped two-digit days)')
        ctx.assert.ok(wrapped.ow !== 'anywhere', 'editor break-anywhere wrapping not inherited')
      },
    ],
    [
      'the edit-source control shows the token text; leaving it renders the header again',
      async (ctx) => {
        await openLivePreview(ctx)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(EDIT_SOURCE)), 'control present')
        ctx.assert.ok(await ctx.click(EDIT_SOURCE), 'control clicked')
        ctx.step('Click the edit-source control on the rendered header.')
        ctx.assert.ok(
          await ctx.waitFor(async () => !(await ctx.exists(LP_HEADER))),
          'header gives way to its source'
        )
        ctx.assert.eq(await editorLine(ctx, 0), '{journal-header}', 'token text intact')
        const at = await cursor(ctx)
        ctx.assert.eq(at.line, 0, 'cursor on the token line')
        ctx.assert.eq(at.ch, 15, 'cursor just before the closing brace')
        const visible = await ctx.inPage(
          `const l=document.querySelector(${JSON.stringify(`${SRC} .cm-content .cm-line`)}); return txt(l);`
        )
        ctx.assert.eq(visible, '{journal-header}', 'raw token line is visible')

        await setCursor(ctx, 3, 0)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(LP_HEADER)),
          'header renders again once the cursor leaves the token'
        )
        ctx.step('Moving the cursor off the token renders the header again.')
      },
    ],
    [
      'the cursor passes over a header between two lines in one step',
      async (ctx) => {
        await ctx.createNoteViaApp(`${LAST_LINE_NOTE}.md`, 'Intro line\n{journal-header}\nOutro line\n')
        await openLivePreview(ctx, LAST_LINE_NOTE)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(LP_HEADER)), 'header rendered')
        await setCursor(ctx, 0, 3)
        await pressKey(ctx, 'ArrowDown')
        let at = await cursor(ctx)
        ctx.assert.eq(at.line, 2, 'ArrowDown from above lands on the line below the header')
        await pressKey(ctx, 'ArrowUp')
        at = await cursor(ctx)
        ctx.assert.eq(at.line, 0, 'ArrowUp from below lands on the line above the header')
        ctx.assert.ok(await ctx.exists(LP_HEADER), 'header stayed rendered throughout')
      },
    ],
    [
      'Backspace just after a last-line header steps into its source instead of deleting',
      async (ctx) => {
        await openLivePreview(ctx, LAST_LINE_NOTE)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(LP_HEADER)), 'header rendered')
        await setCursor(ctx, 0, 0)
        await setCursor(ctx, 1, 0)
        let at = await cursor(ctx)
        ctx.assert.eq(at.line, 1, 'cursor rests on the last-line header')
        ctx.assert.eq(at.ch, 16, 'at its end, where Enter opens a line below')
        ctx.assert.ok(await ctx.exists(LP_HEADER), 'header still rendered')
        await pressKey(ctx, 'Backspace')
        ctx.assert.eq(await editorLine(ctx, 1), '{journal-header}', 'nothing deleted')
        at = await cursor(ctx)
        ctx.assert.eq(at.ch, 15, 'cursor stepped inside the closing brace')
        ctx.assert.ok(
          await ctx.waitFor(async () => !(await ctx.exists(LP_HEADER))),
          'source showing'
        )
      },
    ],
    [
      'live-preview header chips navigate',
      async (ctx) => {
        await openLivePreview(ctx)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${SRC} .jf-header-token-live [data-jf-id="nav-forward"]`)),
          'forward chip present'
        )
        await ctx.click(`${SRC} .jf-header-token-live [data-jf-id="nav-forward"]`, {
          settleMs: 800,
        })
        const path = await ctx.evalJSON(`app.workspace.getActiveFile().path`)
        ctx.assert.eq(path, 'Journal/2026-06-05.md', 'forward chip opened the next day')
      },
    ],
    [
      'raw Source mode leaves the token as text',
      async (ctx) => {
        await detachMarkdownLeaves(ctx)
        await ctx.openNote(NOTE, 'source', { raw: true })
        ctx.step('Open the note in raw Source mode.')
        await ctx.sleep(400)
        ctx.assert.ok(!(await ctx.exists(`${SRC} .journal-folder-header`)), 'no header in Source mode')
        ctx.assert.ok(!(await ctx.exists(EDIT_SOURCE)), 'no edit-source control in Source mode')
      },
    ],
    [
      'outside a journal folder the token renders no header',
      async (ctx) => {
        await openLivePreview(ctx, PLAIN_NOTE)
        await ctx.sleep(400)
        ctx.assert.ok(
          !(await ctx.exists(`${SRC} .jf-header-token-live`)),
          'Live Preview leaves the token editable as text'
        )
        const visible = await ctx.inPage(
          `const l=document.querySelector(${JSON.stringify(`${SRC} .cm-content .cm-line`)}); return txt(l);`
        )
        ctx.assert.eq(visible, '{journal-header}', 'raw token line is visible')

        await ctx.openNote(PLAIN_NOTE, 'preview')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} .jf-header-token`)),
          'reading view swaps the token for an (empty) host'
        )
        ctx.assert.ok(!(await ctx.exists(`${RV} .journal-folder-header`)), 'no header rendered')
      },
    ],
  ],
}
