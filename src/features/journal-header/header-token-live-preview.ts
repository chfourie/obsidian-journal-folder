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

import {
  type EditorState,
  type Extension,
  Prec,
  RangeSet,
  RangeValue,
  StateEffect,
  StateField,
  type Transaction,
} from '@codemirror/state'
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  ViewPlugin,
  WidgetType,
} from '@codemirror/view'
import {
  editorInfoField,
  editorLivePreviewField,
  setIcon,
  type TFile,
} from 'obsidian'
import {
  type DocSpan,
  findHeaderTokenLines,
  headerTokenCursorRedirect,
  headerTokenEditPosition,
  headerTokenSourceShowing,
  headerTokenStepInPosition,
  isHeaderTokenLine,
} from './header-token'
import { HEADER_TOKEN_HOST_CLASS } from './process-header-tokens'

export interface HeaderTokenLivePreviewContext {
  // Mounts the header for `file` into `host`; the returned function tears it
  // down.
  render: (host: HTMLElement, file: TFile) => () => void
  // False for a note the header renders nothing in. Its token then stays
  // plain text, since an empty widget would leave the line unreachable.
  rendersIn: (file: TFile) => boolean
}

const refreshHeaderTokensEffect = StateEffect.define<null>()

// Redraws the rendered headers of an editor — after a settings change or a
// rename, neither of which reaches the editor as a transaction of its own.
export function refreshHeaderTokens(view: EditorView): void {
  view.dispatch({ effects: refreshHeaderTokensEffect.of(null) })
}

class RenderedHeader extends RangeValue {}

const RENDERED_HEADER = new RenderedHeader()

interface HeaderTokenState {
  livePreview: boolean
  file: TFile | null
  path: string | null
  rendersInFile: boolean
  generation: number
  tokens: readonly DocSpan[]
  rendered: readonly DocSpan[]
  decorations: DecorationSet
  atomic: RangeSet<RenderedHeader>
}

const teardowns = new WeakMap<HTMLElement, () => void>()

function showSource(view: EditorView, host: HTMLElement): void {
  let position: number
  try {
    position = view.posAtDOM(host)
  } catch {
    return
  }
  const line = view.state.doc.lineAt(position)
  if (!isHeaderTokenLine(line.text)) return
  view.dispatch({
    selection: { anchor: headerTokenEditPosition(line.from, line.text) },
    scrollIntoView: true,
  })
  view.focus()
}

function editSourceControl(view: EditorView, host: HTMLElement): HTMLElement {
  const control = activeWindow.createSpan()
  control.className = 'jf-header-edit-source'
  control.setAttribute('role', 'button')
  control.setAttribute('tabindex', '0')
  control.setAttribute('aria-label', 'Edit header source')
  control.dataset.jfHeaderEditSource = ''
  setIcon(control, 'code-xml')
  // Keeps the editor's focus and selection where they are until the click
  // moves the cursor into the token.
  control.addEventListener('mousedown', (event) => event.preventDefault())
  control.addEventListener('click', (event) => {
    event.preventDefault()
    showSource(view, host)
  })
  control.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    showSource(view, host)
  })
  return control
}

class HeaderTokenWidget extends WidgetType {
  constructor(
    private readonly key: string,
    private readonly file: TFile,
    private readonly ctx: HeaderTokenLivePreviewContext
  ) {
    super()
  }

  eq(other: HeaderTokenWidget): boolean {
    return other.key === this.key
  }

  toDOM(view: EditorView): HTMLElement {
    const host = activeWindow.createDiv()
    // `markdown-rendered` is Obsidian's own marker for rendered markdown, so
    // theme typography reaches the header as it does in a rendered code block.
    host.className = `${HEADER_TOKEN_HOST_CLASS} jf-header-token-live markdown-rendered`
    const body = activeWindow.createDiv()
    host.appendChild(body)
    // Keyed by the DOM, not the widget: CodeMirror keeps the DOM and swaps in
    // the newer, equal widget instance, which is the one `destroy` runs on.
    teardowns.set(host, this.ctx.render(body, this.file))
    host.classList.toggle(
      'jf-header-token-template',
      body.querySelector('[data-jf-template-ribbon]') !== null
    )
    host.appendChild(editSourceControl(view, host))
    return host
  }

  destroy(dom: HTMLElement): void {
    teardowns.get(dom)?.()
    teardowns.delete(dom)
  }

  // The header's own links and controls handle their clicks; the editor must
  // not move the cursor for them.
  ignoreEvent(): boolean {
    return true
  }
}

function scanTokens(state: EditorState): DocSpan[] {
  const doc = state.doc
  let hasCandidate = false
  for (const line of doc.iterLines()) {
    if (isHeaderTokenLine(line)) {
      hasCandidate = true
      break
    }
  }
  if (!hasCandidate) return []
  return findHeaderTokenLines(doc.iterLines()).map((index) => {
    const line = doc.line(index + 1)
    return { from: line.from, to: line.to }
  })
}

const sameSpans = (a: readonly DocSpan[], b: readonly DocSpan[]): boolean =>
  a.length === b.length &&
  a.every((span, i) => span.from === b[i].from && span.to === b[i].to)

const NOTHING_RENDERED = {
  rendered: [] as readonly DocSpan[],
  decorations: Decoration.none,
  atomic: RangeSet.empty as RangeSet<RenderedHeader>,
}

export function headerTokenLivePreviewExtension(
  ctx: HeaderTokenLivePreviewContext
): Extension {
  const renderedSpans = (
    state: EditorState,
    tokens: readonly DocSpan[]
  ): DocSpan[] =>
    tokens.filter(
      (span) => !headerTokenSourceShowing(span, state.selection.ranges)
    )

  const draw = (
    base: Omit<HeaderTokenState, 'rendered' | 'decorations' | 'atomic'>,
    rendered: readonly DocSpan[]
  ): HeaderTokenState => {
    const file = base.file
    if (file === null || rendered.length === 0) {
      return { ...base, ...NOTHING_RENDERED }
    }
    const key = `${file.path}#${base.generation}`
    return {
      ...base,
      rendered,
      decorations: Decoration.set(
        rendered.map(({ from, to }) =>
          Decoration.replace({
            widget: new HeaderTokenWidget(key, file, ctx),
            block: true,
          }).range(from, to)
        )
      ),
      atomic: RangeSet.of(
        rendered.map(({ from, to }) => RENDERED_HEADER.range(from, to))
      ),
    }
  }

  // `rendersIn` can walk the vault (template-folder detection), so it is asked
  // again only when the file or the settings changed — or when the note gains
  // its first token — never per keystroke.
  const compute = (
    state: EditorState,
    previous: HeaderTokenState | null,
    refreshed: boolean
  ): HeaderTokenState => {
    // Source mode is a raw editing experience: no rendered header there.
    const livePreview = state.field(editorLivePreviewField, false) ?? false
    const file = state.field(editorInfoField, false)?.file ?? null
    const path = file?.path ?? null
    const generation = (previous?.generation ?? 0) + (refreshed ? 1 : 0)
    const tokens = livePreview && file !== null ? scanTokens(state) : []
    const contextKept =
      previous !== null &&
      !refreshed &&
      previous.path === path &&
      previous.tokens.length > 0
    const rendersInFile =
      file !== null && tokens.length > 0
        ? contextKept
          ? previous.rendersInFile
          : ctx.rendersIn(file)
        : false
    const base = { livePreview, file, path, rendersInFile, generation, tokens }
    return draw(base, rendersInFile ? renderedSpans(state, tokens) : [])
  }

  const update = (
    value: HeaderTokenState,
    transaction: Transaction
  ): HeaderTokenState => {
    const state = transaction.state
    const refreshed = transaction.effects.some((effect) =>
      effect.is(refreshHeaderTokensEffect)
    )
    const livePreview = state.field(editorLivePreviewField, false) ?? false
    const path = state.field(editorInfoField, false)?.file?.path ?? null
    if (
      transaction.docChanged ||
      refreshed ||
      livePreview !== value.livePreview ||
      path !== value.path
    ) {
      return compute(state, value, refreshed)
    }
    // A bare cursor move costs nothing unless it changes which headers show
    // their source.
    if (!transaction.selection || !value.rendersInFile) return value
    const rendered = renderedSpans(state, value.tokens)
    return sameSpans(rendered, value.rendered) ? value : draw(value, rendered)
  }

  const field = StateField.define<HeaderTokenState>({
    create: (state) => compute(state, null, false),
    update,
    provide: (self) => [
      EditorView.decorations.from(self, (value) => value.decorations),
      EditorView.atomicRanges.of((view) => view.state.field(self).atomic),
    ],
  })

  const stepInto = (view: EditorView): boolean => {
    const { main, ranges } = view.state.selection
    if (ranges.length !== 1 || !main.empty) return false
    const position = headerTokenStepInPosition(
      view.state.field(field).rendered,
      main.head
    )
    if (position === null) return false
    view.dispatch({ selection: { anchor: position }, scrollIntoView: true })
    return true
  }

  const carryCursorPastHeaders = (
    view: EditorView,
    previous: number | null
  ): void => {
    const state = view.state
    const rendered = state.field(field, false)?.rendered ?? []
    const { main, ranges } = state.selection
    if (rendered.length === 0 || ranges.length !== 1 || !main.empty) return
    const target = headerTokenCursorRedirect(
      rendered,
      main.head,
      previous,
      state.doc.length
    )
    if (target === null || target === main.head) return
    view.dispatch({ selection: { anchor: target } })
  }

  // Runs after the update, when dispatching is allowed again; the follow-up
  // transaction lands the cursor off the header's edge, so it settles at once.
  const carryAfterUpdate = EditorView.updateListener.of((update) => {
    if (
      !update.selectionSet &&
      !update.docChanged &&
      update.startState.field(field, false)?.rendered ===
        update.state.field(field).rendered
    ) {
      return
    }
    carryCursorPastHeaders(
      update.view,
      update.docChanged ? null : update.startState.selection.main.head
    )
  })

  // A note opens with its cursor at the very top — on a first-line header —
  // through a fresh editor state rather than a transaction, which no update
  // listener hears. The carry is deferred because a view may not dispatch
  // while it is still being set up.
  const carryOnOpen = ViewPlugin.define((view) => {
    queueMicrotask(() => carryCursorPastHeaders(view, null))
    return {}
  })

  return [
    field,
    carryAfterUpdate,
    carryOnOpen,
    Prec.high(keymap.of([{ key: 'Backspace', run: stepInto }])),
  ]
}
