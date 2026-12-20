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

import { isHeaderTokenLine } from './header-token'

export const HEADER_TOKEN_HOST_CLASS = 'jf-header-token'

const TOKEN_ANYWHERE = /\{\s*journal-header\s*\}/i

interface ParagraphLine {
  nodes: ChildNode[]
  breaks: ChildNode[]
}

const isText = (node: ChildNode): node is Text => node.nodeType === 3

const isLineBreak = (node: ChildNode): boolean =>
  node.nodeName === 'BR' || (isText(node) && node.data === '\n')

// Gives every newline its own text node, so a soft break reads as a break
// node whether the renderer emitted `<br>`, a bare newline (strict line
// breaks), or both.
function isolateNewlines(paragraph: HTMLElement): void {
  for (const node of Array.from(paragraph.childNodes)) {
    if (!isText(node) || !node.data.includes('\n') || node.data === '\n') {
      continue
    }
    const pieces = node.data
      .split(/(\n)/)
      .filter((piece) => piece !== '')
      .map((piece) => activeDocument.createTextNode(piece))
    node.replaceWith(...pieces)
  }
}

function paragraphLines(paragraph: HTMLElement): ParagraphLine[] {
  const lines: ParagraphLine[] = []
  let current: ParagraphLine = { nodes: [], breaks: [] }
  for (const node of Array.from(paragraph.childNodes)) {
    if (isLineBreak(node)) {
      current.breaks.push(node)
      continue
    }
    if (current.breaks.length > 0) {
      lines.push(current)
      current = { nodes: [], breaks: [] }
    }
    current.nodes.push(node)
  }
  lines.push(current)
  return lines.filter((line) => line.nodes.length > 0)
}

const isTokenLine = (line: ParagraphLine): boolean =>
  line.nodes.every(isText) &&
  isHeaderTokenLine(line.nodes.map((node) => node.textContent).join('').trim())

// A paragraph's source lines render into one `<p>`, so a token line that has
// text directly above or below it shares that `<p>`. The paragraph is split
// around each token line: the text keeps its own `<p>` and the token becomes
// a block host between them.
function splitParagraph(paragraph: HTMLElement): HTMLElement[] {
  isolateNewlines(paragraph)
  const lines = paragraphLines(paragraph)
  if (!lines.some(isTokenLine)) return []

  const hosts: HTMLElement[] = []
  const replacement: HTMLElement[] = []
  let run: ParagraphLine[] = []
  const flushRun = (): void => {
    if (run.length === 0) return
    const text = paragraph.cloneNode(false) as HTMLElement
    run.forEach((line, position) => {
      text.append(...line.nodes)
      if (position < run.length - 1) text.append(...line.breaks)
    })
    replacement.push(text)
    run = []
  }
  for (const line of lines) {
    if (!isTokenLine(line)) {
      run.push(line)
      continue
    }
    flushRun()
    const host = activeWindow.createDiv()
    host.className = HEADER_TOKEN_HOST_CLASS
    hosts.push(host)
    replacement.push(host)
  }
  flushRun()
  paragraph.replaceWith(...replacement)
  return hosts
}

// Replaces every header-token line among the top-level paragraphs of a
// rendered section with an empty host element, returned for the caller to
// mount a header into. Tokens nested in lists, quotes or callouts are left as
// text — the header is a top-level block.
export function replaceHeaderTokens(el: HTMLElement): HTMLElement[] {
  const hosts: HTMLElement[] = []
  for (const child of Array.from(el.children)) {
    if (child.tagName !== 'P') continue
    if (!TOKEN_ANYWHERE.test(child.textContent ?? '')) continue
    hosts.push(...splitParagraph(child as HTMLElement))
  }
  return hosts
}
