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

import { createFenceTracker } from '../journal-tasks/fence-tracker'

// The one-line header token. It renders the journal header wherever it stands
// alone on a line; unlike the `journal-header` code block it carries no
// embedded config.
export const HEADER_TOKEN = '{journal-header}'

// Up to three leading spaces is still a paragraph line in markdown (four make
// an indented code block), so the editor and the reading view agree on which
// lines are tokens.
const HEADER_TOKEN_LINE = /^ {0,3}\{\s*journal-header\s*\}\s*$/i

const FRONT_MATTER_FENCE = /^---\s*$/

export function isHeaderTokenLine(text: string): boolean {
  return HEADER_TOKEN_LINE.test(text)
}

// Zero-based indexes of the lines that are header tokens. A token inside front
// matter or a fenced code block is content, not a header — documentation that
// shows the token in a fence must stay raw.
export function findHeaderTokenLines(lines: Iterable<string>): number[] {
  const found: number[] = []
  const fences = createFenceTracker()
  let inFrontMatter = false
  let index = 0
  for (const line of lines) {
    const current = index++
    if (current === 0 && FRONT_MATTER_FENCE.test(line)) {
      inFrontMatter = true
      continue
    }
    if (inFrontMatter) {
      if (FRONT_MATTER_FENCE.test(line)) inFrontMatter = false
      continue
    }
    if (fences.next(line)) continue
    if (isHeaderTokenLine(line)) found.push(current)
  }
  return found
}

const HEADER_BLOCK_LANGUAGE = 'journal-header'

const HEADER_MENTION = /journal-header/i

// A cheap first look: a line that fails this can be neither a token nor the
// opening of a `journal-header` code block.
export function mentionsHeader(text: string): boolean {
  return HEADER_MENTION.test(text)
}

interface HeaderScan {
  found: boolean
  frontMatterLeftOpen: boolean
}

function scanForHeader(
  lines: readonly string[],
  honourFrontMatter: boolean
): HeaderScan {
  const fences = createFenceTracker()
  let inFrontMatter = false
  for (const [index, line] of lines.entries()) {
    if (honourFrontMatter && index === 0 && FRONT_MATTER_FENCE.test(line)) {
      inFrontMatter = true
      continue
    }
    if (inFrontMatter) {
      if (FRONT_MATTER_FENCE.test(line)) inFrontMatter = false
      continue
    }
    if (fences.next(line)) {
      const language = fences.openedInfo?.split(/\s+/)[0].toLowerCase()
      if (language === HEADER_BLOCK_LANGUAGE) {
        return { found: true, frontMatterLeftOpen: false }
      }
      continue
    }
    if (isHeaderTokenLine(line)) {
      return { found: true, frontMatterLeftOpen: false }
    }
  }
  return { found: false, frontMatterLeftOpen: inFrontMatter }
}

// True when the note's own text asks for a header: a token line or a
// `journal-header` code block, outside front matter and outside any other
// fenced block. Such a note gets no automatic header — the explicit one wins
// and decides where the header sits. A `---` first line that never closes is
// not front matter, so the text below it still counts.
export function hasExplicitHeader(lines: readonly string[]): boolean {
  if (!lines.some(mentionsHeader)) return false
  const scan = scanForHeader(lines, true)
  if (scan.found || !scan.frontMatterLeftOpen) return scan.found
  return scanForHeader(lines, false).found
}

// Zero-based index of the line that closes the note's front matter; null when
// the note has none (or never closes it).
export function frontMatterEndLine(lines: Iterable<string>): number | null {
  let index = 0
  for (const line of lines) {
    const current = index++
    if (current === 0) {
      if (!FRONT_MATTER_FENCE.test(line)) return null
      continue
    }
    if (FRONT_MATTER_FENCE.test(line)) return current
  }
  return null
}

export interface DocSpan {
  from: number
  to: number
}

const standsInside = (span: DocSpan, position: number): boolean =>
  position > span.from && position < span.to

// A rendered header is one step for the cursor, so its source shows only while
// a selection end stands strictly inside the token line — which the
// edit-source control, a delete key pressed against it, or typing the token
// itself brings about.
export function headerTokenSourceShowing(
  span: DocSpan,
  selections: readonly DocSpan[]
): boolean {
  return selections.some(
    ({ from, to }) => standsInside(span, from) || standsInside(span, to)
  )
}

// Where the edit-source control puts the cursor: just before the closing
// brace.
export function headerTokenEditPosition(
  lineFrom: number,
  lineText: string
): number {
  return lineFrom + lineText.lastIndexOf('}')
}

// Where Backspace pressed just after a rendered header puts the cursor
// instead of deleting: just inside the closing brace, so the source shows and
// the next press takes one character rather than the header.
export function headerTokenStepInPosition(
  spans: readonly DocSpan[],
  cursor: number
): number | null {
  const span = spans.find(({ to }) => to === cursor)
  return span ? span.to - 1 : null
}

// A cursor resting at either edge of a rendered header has nowhere sensible to
// be drawn — the editor paints it on the neighbouring line — and text typed
// there would run into the token and break it. So the header is one step for
// the cursor: it is carried on to the line beyond, in the direction it was
// travelling (`previous` is where it came from; null when unknown, which
// reads as "from above" so a note opened at its top starts below the header).
// With no line on that side it turns back, except after a header on the
// note's last line, where it rests at the end so Enter can open a line below.
// Returns null when the cursor may stay where it is.
export function headerTokenCursorRedirect(
  spans: readonly DocSpan[],
  cursor: number,
  previous: number | null,
  docLength: number
): number | null {
  const span = spans.find(({ from, to }) => cursor === from || cursor === to)
  if (!span) return null
  const below = span.to < docLength ? span.to + 1 : null
  const above = span.from > 0 ? span.from - 1 : null
  if (previous !== null && previous > span.to) return above ?? below
  if (below !== null) return below
  return cursor === span.to ? null : span.to
}
