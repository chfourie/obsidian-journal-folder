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

// The automatic journal header: a correctly named note in a journal folder
// shows the header with no token or code block in its text. Reading view
// carries it below the properties, Live Preview as a block widget leading the
// body; Source mode shows nothing. A note that has a token or a block keeps
// that one instead. A global setting turns it off, and a second one widens it
// from the note's own tab to hover previews and to embeds.

const LEAF = '.workspace-leaf.mod-active'
const RV = `${LEAF} .markdown-reading-view`
const SRC = `${LEAF} .markdown-source-view`
const RV_AUTO = `${RV} .mod-header > .jf-header-auto .journal-folder-header`
const LP_AUTO = `${SRC} .jf-header-auto-live .journal-folder-header`

const PLAIN = 'Journal/2026-06-10'
const PLAIN_BODY = 'First body line\n\n## Later\n\nSecond paragraph\n'
const EMPTY = 'Journal/2026-06-11'
const FRONT_MATTER = 'Journal/2026-06-12'
const FRONT_MATTER_BODY = '---\ntags: [probe]\n---\nBody under front matter\n'
const TOKEN = 'Journal/2026-06-13'
const TOKEN_BODY = 'Intro line\n\n{journal-header}\n\nAfter the header\n'
const BLOCK = 'Journal/2026-06-06'
const OUTSIDE = 'Misc/2026-06-10'
const HOST = 'Misc/embeds-journal-notes'
const HOST_BODY = [
  'A [[Journal/2026-06-10]] link',
  '',
  '![[Journal/2026-06-10]]',
  '',
  '![[Journal/2026-06-10#Later]]',
  '',
  '![[Journal/2026-06-13]]',
  '',
].join('\n')

function detachMarkdownLeaves(ctx) {
  return ctx.eval(
    `(()=>{for(const l of app.workspace.getLeavesOfType('markdown'))l.detach();return 'ok'})()`
  )
}

async function openReading(ctx, note) {
  await detachMarkdownLeaves(ctx)
  await ctx.openNote(note, 'preview')
}

async function openLivePreview(ctx, note) {
  await detachMarkdownLeaves(ctx)
  await ctx.openNote(note, 'source', { raw: false })
}

function activeFile(ctx) {
  return ctx.evalJSON(`app.workspace.getActiveFile()?.path ?? null`)
}

function writeNote(ctx, note, body) {
  return ctx.inPage(
    `const f=app.vault.getAbstractFileByPath(${JSON.stringify(`${note}.md`)}); ` +
      `await app.vault.modify(f, ${JSON.stringify(body)}); await sleep(700); return true;`
  )
}

function setEditorText(ctx, body) {
  return ctx.inPage(
    `const cm=app.workspace.activeEditor.editor.cm; ` +
      `cm.dispatch({changes:{from:0,to:cm.state.doc.length,insert:${JSON.stringify(body)}},selection:{anchor:0}}); ` +
      `await sleep(300); return true;`
  )
}

// Opens the page preview Obsidian shows for a hovered link to `linktext` and
// reports whether it carries an automatic header.
function hoverPreviewHasHeader(ctx, linktext) {
  return ctx.inPage(
    `const view=app.workspace.getMostRecentLeaf().view; ` +
      `const dismiss=()=>{view.previewMode.hoverPopover?.hide(); DA('.hover-popover').forEach((p)=>p.remove());}; ` +
      `dismiss(); await sleep(200); ` +
      `const link=Q('a.internal-link'); if(!link) return 'no-link'; ` +
      `const r=link.getBoundingClientRect(); ` +
      `const event=new MouseEvent('mouseover',{bubbles:true,metaKey:true,ctrlKey:true,clientX:r.left+4,clientY:r.top+4}); ` +
      `app.workspace.trigger('hover-link',{event,source:'preview',hoverParent:view.previewMode,targetEl:link,linktext:${JSON.stringify(linktext)},sourcePath:view.file.path}); ` +
      `let pop=null; for(let i=0;i<24&&!(pop&&pop.querySelector('.markdown-preview-sizer .el-p'));i++){await sleep(250); pop=D('.hover-popover');} ` +
      `await sleep(400); ` +
      `const found=!!(pop&&pop.querySelector('.mod-header > .jf-header-auto .journal-folder-header')); ` +
      `dismiss(); ` +
      `return pop?found:'no-popover';`
  )
}

function embedHeaders(ctx) {
  return ctx.inPage(
    `return QA('.internal-embed').map((e)=>({src:e.getAttribute('src'),` +
      `auto:e.querySelectorAll('.jf-header-auto .journal-folder-header').length,` +
      `token:e.querySelectorAll('.jf-header-token .journal-folder-header').length}));`
  )
}

export const suite = {
  name: 'automatic-header',
  description:
    'A correctly named note in a journal folder shows the journal header with no token or code block in its text — in reading view and Live Preview, never in Source mode — while a note that has a token or block keeps that one. Global settings turn it off and widen it to hover previews and embeds.',
  settings: {
    automaticHeader: true,
    automaticHeaderSurfaces: 'note',
    // Notes are created empty on purpose; no template may fill them.
    autoTemplateEnabled: false,
  },
  before: async (ctx) => {
    await ctx.createNoteViaApp(`${PLAIN}.md`, PLAIN_BODY)
    await ctx.createNoteViaApp(`${EMPTY}.md`, '')
    await ctx.createNoteViaApp(`${FRONT_MATTER}.md`, FRONT_MATTER_BODY)
    await ctx.createNoteViaApp(`${TOKEN}.md`, TOKEN_BODY)
    await ctx.createNoteViaApp(`${OUTSIDE}.md`, PLAIN_BODY)
    await ctx.createNoteViaApp(`${HOST}.md`, HOST_BODY)
  },
  tests: [
    [
      'reading view shows the header below the properties with no token in the note',
      async (ctx) => {
        await openReading(ctx, PLAIN)
        ctx.step('Open a daily note that has no header token or block in reading view.')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(RV_AUTO)),
          'automatic header mounted in the header section'
        )
        ctx.assert.eq(await ctx.count(`${RV} .journal-folder-header`), 1, 'exactly one header')
        const title = await ctx.text(`${RV} .journal-folder-header-title`)
        ctx.assert.contains(title, '10 June 2026', 'header is for this note')
        const order = await ctx.inPage(
          `const host=Q('.mod-header > .jf-header-auto'); const body=Q('.el-p'); ` +
            `return {afterProperties: host.previousElementSibling?.classList.contains('metadata-container') ?? false, ` +
            `aboveBody: host.getBoundingClientRect().bottom <= body.getBoundingClientRect().top + 1};`
        )
        ctx.assert.ok(order.afterProperties, 'sits after the properties')
        ctx.assert.ok(order.aboveBody, 'sits above the body')
        ctx.assert.eq(ctx.readNote(`${PLAIN}.md`), PLAIN_BODY, 'note text untouched')
        await ctx.shot('Automatic header in reading view', {
          rect: "rectOf('.jf-header-auto')",
        })
      },
    ],
    [
      'an empty journal note shows the header in reading view',
      async (ctx) => {
        await openReading(ctx, EMPTY)
        ctx.step('Open a brand-new, empty daily note in reading view.')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(RV_AUTO)),
          'header shown though the note renders no section'
        )
        ctx.assert.eq(ctx.readNote(`${EMPTY}.md`), '', 'note stays empty')
      },
    ],
    [
      'reading-view chips of the automatic header navigate',
      async (ctx) => {
        await openReading(ctx, PLAIN)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(RV_AUTO)), 'header mounted')
        ctx.step('Click the forward chip of the automatic header.')
        await ctx.click(`${RV} .jf-header-auto [data-jf-id="nav-forward"]`, {
          settleMs: 900,
        })
        ctx.assert.ok(
          await ctx.waitFor(async () => (await activeFile(ctx)) === `${EMPTY}.md`),
          'forward chip opened the next day'
        )
        ctx.assert.eq(
          await ctx.count(`${RV} .mod-header > .jf-header-auto`),
          1,
          'the next note shows its own single header'
        )
        ctx.assert.contains(
          await ctx.text(`${RV} .journal-folder-header-title`),
          '11 June 2026',
          'header follows the note the tab now shows'
        )
      },
    ],
    [
      'Live Preview shows the header as a widget with no source to edit',
      async (ctx) => {
        await openLivePreview(ctx, PLAIN)
        ctx.step('Open the same note in Live Preview.')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(LP_AUTO)),
          'automatic header widget rendered'
        )
        ctx.assert.ok(
          !(await ctx.exists(`${SRC} [data-jf-header-edit-source]`)),
          'no edit-source control'
        )
        const state = await ctx.inPage(
          `const ed=app.workspace.activeEditor.editor; const c=ed.getCursor(); ` +
            `const content=document.querySelector(${JSON.stringify(`${SRC} .cm-content`)}); ` +
            `return {line:c.line,ch:c.ch,first:content.firstElementChild.classList.contains('jf-header-auto'),text:ed.getLine(0)};`
        )
        ctx.assert.eq(state.line, 0, 'cursor stays on the first line')
        ctx.assert.eq(state.ch, 0, 'cursor stays at its start')
        ctx.assert.ok(state.first, 'widget leads the document')
        ctx.assert.eq(state.text, 'First body line', 'first line is the note text')
        await ctx.shot('Automatic header in Live Preview', {
          rect: "rectOf('.jf-header-auto-live')",
        })
      },
    ],
    [
      'typing at the top of a Live Preview note writes into the note, under the header',
      async (ctx) => {
        await openLivePreview(ctx, EMPTY)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(LP_AUTO)), 'header on an empty note')
        ctx.step('Type into the empty note.')
        await ctx.inPage(
          `const ed=app.workspace.activeEditor.editor; ed.focus(); ed.replaceSelection('typed'); await sleep(300); return true;`
        )
        const state = await ctx.inPage(
          `const ed=app.workspace.activeEditor.editor; ` +
            `const host=document.querySelector(${JSON.stringify(`${SRC} .jf-header-auto-live`)}); ` +
            `const line=document.querySelector(${JSON.stringify(`${SRC} .cm-content .cm-line`)}); ` +
            `return {text:ed.getValue(),below:!!host&&host.getBoundingClientRect().bottom<=line.getBoundingClientRect().top+1};`
        )
        ctx.assert.eq(state.text, 'typed', 'text landed in the note')
        ctx.assert.ok(state.below, 'the typed line sits below the header')
      },
    ],
    [
      'Live Preview puts the header after the front matter',
      async (ctx) => {
        await openLivePreview(ctx, FRONT_MATTER)
        ctx.step('Open a note with front matter in Live Preview.')
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(LP_AUTO)), 'header rendered')
        const order = await ctx.inPage(
          `const src=document.querySelector(${JSON.stringify(SRC)}); ` +
            `const host=src.querySelector('.jf-header-auto-live').getBoundingClientRect(); ` +
            `const props=src.querySelector('.metadata-container').getBoundingClientRect(); ` +
            `const body=[...src.querySelectorAll('.cm-content .cm-line')].find((l)=>txt(l)==='Body under front matter').getBoundingClientRect(); ` +
            `return {belowProperties:host.top>=props.bottom-1,aboveBody:host.bottom<=body.top+1};`
        )
        ctx.assert.ok(order.belowProperties, 'below the properties')
        ctx.assert.ok(order.aboveBody, 'above the first body line')
      },
    ],
    [
      'raw Source mode shows no automatic header',
      async (ctx) => {
        await detachMarkdownLeaves(ctx)
        await ctx.openNote(PLAIN, 'source', { raw: true })
        ctx.step('Open the note in raw Source mode.')
        await ctx.sleep(400)
        ctx.assert.ok(
          !(await ctx.exists(`${SRC} .journal-folder-header`)),
          'no header in Source mode'
        )
      },
    ],
    [
      'a note with a token keeps its own header, where the token sits',
      async (ctx) => {
        await openReading(ctx, TOKEN)
        ctx.step('Open a note whose header token sits mid-note.')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} .jf-header-token .journal-folder-header`)),
          'token header rendered'
        )
        ctx.assert.ok(!(await ctx.exists(`${RV} .jf-header-auto`)), 'no automatic header')
        ctx.assert.eq(await ctx.count(`${RV} .journal-folder-header`), 1, 'exactly one header')

        await openLivePreview(ctx, TOKEN)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${SRC} .jf-header-token-live .journal-folder-header`)),
          'token widget rendered in Live Preview'
        )
        ctx.assert.ok(!(await ctx.exists(`${SRC} .jf-header-auto`)), 'no automatic widget')
      },
    ],
    [
      'a note with a journal-header code block keeps its own header',
      async (ctx) => {
        await openReading(ctx, BLOCK)
        ctx.step('Open a fixture note that uses the journal-header code block.')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} .block-language-journal-header .journal-folder-header`)),
          'code-block header rendered'
        )
        ctx.assert.ok(!(await ctx.exists(`${RV} .jf-header-auto`)), 'no automatic header')
        ctx.assert.eq(await ctx.count(`${RV} .journal-folder-header`), 1, 'exactly one header')

        await openLivePreview(ctx, BLOCK)
        await ctx.sleep(400)
        ctx.assert.ok(!(await ctx.exists(`${SRC} .jf-header-auto`)), 'no automatic widget')
      },
    ],
    [
      'typing a token in Live Preview hands the header over to it, and back',
      async (ctx) => {
        await openLivePreview(ctx, PLAIN)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(LP_AUTO)), 'automatic header first')
        ctx.step('Add a header token to the note.')
        await setEditorText(ctx, `Intro\n\n{journal-header}\n\n${PLAIN_BODY}`)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${SRC} .jf-header-token-live .journal-folder-header`)),
          'token header took over'
        )
        ctx.assert.ok(!(await ctx.exists(`${SRC} .jf-header-auto`)), 'automatic header gone')
        ctx.step('Swap the token for a journal-header code block.')
        await setEditorText(ctx, `Intro\n\n\`\`\`journal-header\n\`\`\`\n\n${PLAIN_BODY}`)
        ctx.assert.ok(!(await ctx.exists(`${SRC} .jf-header-auto`)), 'a code block also wins')
        ctx.step('Remove it again.')
        await setEditorText(ctx, PLAIN_BODY)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(LP_AUTO)),
          'automatic header back once nothing asks for one'
        )
        ctx.assert.ok(!(await ctx.exists(`${SRC} .jf-header-token-live`)), 'no token widget left')
      },
    ],
    [
      'reading view follows a token added to or removed from the file',
      async (ctx) => {
        await openReading(ctx, PLAIN)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(RV_AUTO)), 'automatic header first')
        ctx.step('Write a header token into the file from outside the view.')
        await writeNote(ctx, PLAIN, `{journal-header}\n\n${PLAIN_BODY}`)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} .jf-header-token .journal-folder-header`)),
          'token header rendered'
        )
        ctx.assert.ok(
          await ctx.waitFor(async () => !(await ctx.exists(`${RV} .jf-header-auto`))),
          'automatic header removed'
        )
        ctx.step('Take the token out again.')
        await writeNote(ctx, PLAIN, PLAIN_BODY)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(RV_AUTO)), 'automatic header restored')
        ctx.assert.eq(await ctx.count(`${RV} .journal-folder-header`), 1, 'exactly one header')
      },
    ],
    [
      'the header survives being scrolled far out of view',
      async (ctx) => {
        const long =
          Array.from({ length: 300 }, (_, i) => `Paragraph ${i} of a long entry.`).join('\n\n') + '\n'
        await writeNote(ctx, PLAIN, long)
        await openReading(ctx, PLAIN)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(RV_AUTO)), 'header at the top')
        ctx.step('Scroll to the end, let the note change, and scroll back.')
        const away = await ctx.inPage(
          `const s=Q('.markdown-preview-view'); s.scrollTop=s.scrollHeight; await sleep(700); ` +
            `return !Q('.markdown-preview-sizer > .mod-header');`
        )
        ctx.assert.ok(away, 'precondition: Obsidian took the header section out of the DOM')
        await writeNote(ctx, PLAIN, `${long}\nOne more line\n`)
        await ctx.inPage(`const s=Q('.markdown-preview-view'); s.scrollTop=0; await sleep(700); return true;`)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(RV_AUTO)), 'header back at the top')
        ctx.assert.eq(await ctx.count(`${RV} .jf-header-auto`), 1, 'still a single header')
      },
    ],
    [
      'notes that are not journal entries get no automatic header',
      async (ctx) => {
        ctx.step('Open a date-named note outside any journal folder, then the config note.')
        for (const note of [OUTSIDE, 'Journal/journal-folder', 'Misc/not-a-journal']) {
          await openReading(ctx, note)
          await ctx.sleep(500)
          ctx.assert.ok(
            !(await ctx.exists(`${RV} .journal-folder-header`)),
            `no header in reading view of ${note}`
          )
          await openLivePreview(ctx, note)
          await ctx.sleep(400)
          ctx.assert.ok(
            !(await ctx.exists(`${SRC} .journal-folder-header`)),
            `no header in Live Preview of ${note}`
          )
        }
      },
    ],
    [
      'a folder gains and loses automatic headers with its config note',
      async (ctx) => {
        await openReading(ctx, OUTSIDE)
        await ctx.sleep(400)
        ctx.assert.ok(!(await ctx.exists(RV_AUTO)), 'precondition: no header')
        ctx.step('Mark the folder as a journal folder.')
        await ctx.createNoteViaApp('Misc/journal-folder.md', '')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(RV_AUTO)),
          'header appears once the folder is a journal folder'
        )
        ctx.step('Remove the config note again.')
        await ctx.inPage(
          `await app.vault.delete(app.vault.getAbstractFileByPath('Misc/journal-folder.md')); await sleep(500); return true;`
        )
        ctx.assert.ok(
          await ctx.waitFor(async () => !(await ctx.exists(RV_AUTO))),
          'header gone with the config note'
        )
      },
    ],
    [
      'turning the setting off leaves only the headers notes ask for',
      async (ctx) => {
        await openReading(ctx, PLAIN)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(RV_AUTO)), 'header shown while on')
        ctx.step('Turn "Show header automatically" off.')
        await ctx.applySettings({ automaticHeader: false })
        ctx.assert.ok(
          await ctx.waitFor(async () => !(await ctx.exists(`${RV} .journal-folder-header`))),
          'reading view drops the automatic header'
        )
        await openLivePreview(ctx, PLAIN)
        await ctx.sleep(400)
        ctx.assert.ok(!(await ctx.exists(`${SRC} .journal-folder-header`)), 'none in Live Preview')

        await openReading(ctx, TOKEN)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} .jf-header-token .journal-folder-header`)),
          'a token still renders its header'
        )
        await openReading(ctx, BLOCK)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} .block-language-journal-header .journal-folder-header`)),
          'a code block still renders its header'
        )

        ctx.step('Turn it back on.')
        await ctx.applySettings({ automaticHeader: true })
        await openReading(ctx, PLAIN)
        ctx.assert.ok(await ctx.waitFor(() => ctx.exists(RV_AUTO)), 'header back when on again')
      },
    ],
    [
      'hover previews show the header only from the "hover" level up',
      async (ctx) => {
        await openReading(ctx, HOST)
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.exists(`${RV} a.internal-link`)),
          'host note rendered'
        )
        ctx.step('Hover a link to a journal note with the surfaces setting on "own tab".')
        ctx.assert.eq(
          await hoverPreviewHasHeader(ctx, PLAIN),
          false,
          'no header in the preview at the "note" level'
        )
        ctx.step('Widen the setting to hover previews.')
        await ctx.applySettings({ automaticHeaderSurfaces: 'hover' })
        ctx.assert.eq(
          await hoverPreviewHasHeader(ctx, PLAIN),
          true,
          'header in the preview at the "hover" level'
        )
        const embeds = await embedHeaders(ctx)
        ctx.assert.eq(
          embeds.reduce((sum, e) => sum + e.auto, 0),
          0,
          'embeds stay without an automatic header at the "hover" level'
        )
      },
    ],
    [
      'embeds show the header only at the "everywhere" level',
      async (ctx) => {
        await ctx.applySettings({ automaticHeaderSurfaces: 'everywhere' })
        await openReading(ctx, HOST)
        ctx.step('Open a note that embeds journal notes with the setting on "everywhere".')
        ctx.assert.ok(
          await ctx.waitFor(() =>
            ctx.exists(`${RV} .internal-embed .mod-header > .jf-header-auto .journal-folder-header`)
          ),
          'whole-note embed shows the automatic header'
        )
        const embeds = await embedHeaders(ctx)
        const bySrc = Object.fromEntries(embeds.map((e) => [e.src, e]))
        ctx.assert.eq(bySrc['Journal/2026-06-10'].auto, 1, 'one header in the whole-note embed')
        ctx.assert.eq(bySrc['Journal/2026-06-10#Later'].auto, 0, 'none in a heading embed')
        ctx.assert.eq(bySrc['Journal/2026-06-13'].auto, 0, 'none where the note has a token')
        ctx.assert.eq(bySrc['Journal/2026-06-13'].token, 1, 'the token renders its own header there')
        ctx.assert.eq(
          await ctx.count(`${RV} .jf-header-auto`),
          1,
          'no other automatic header on the page, the embedding note included'
        )
        await ctx.shot('Automatic header in an embed', {
          rect: "rectOf('.internal-embed')",
        })
      },
    ],
    [
      'the settings tab offers the toggle and its surfaces dropdown',
      async (ctx) => {
        await ctx.openSettings()
        ctx.step('Open settings and find the journal-header group.')
        ctx.assert.ok(await ctx.settingExists('Show header automatically'), 'toggle row present')
        ctx.assert.ok(await ctx.settingExists('Automatic header appears in'), 'surfaces row present')
        ctx.step('Pick "everywhere" and then switch the feature off.')
        ctx.assert.ok(
          await ctx.setSettingValue('Automatic header appears in', 'everywhere'),
          'dropdown changed'
        )
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.readSettings().automaticHeaderSurfaces === 'everywhere'),
          'surfaces choice persisted'
        )
        ctx.assert.ok(await ctx.clickSetting('Show header automatically'), 'toggle clicked')
        ctx.assert.ok(
          await ctx.waitFor(() => ctx.readSettings().automaticHeader === false),
          'toggle persisted as off'
        )
        ctx.assert.ok(
          !(await ctx.settingExists('Automatic header appears in')),
          'surfaces row hidden while the feature is off'
        )
        await ctx.closeSettings()
      },
    ],
  ],
}
