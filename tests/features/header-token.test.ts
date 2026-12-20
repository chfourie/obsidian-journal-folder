import { describe, expect, it } from 'vitest'
import {
  findHeaderTokenLines,
  frontMatterEndLine,
  hasExplicitHeader,
  headerTokenCursorRedirect,
  headerTokenEditPosition,
  headerTokenSourceShowing,
  headerTokenStepInPosition,
  HEADER_TOKEN,
  isHeaderTokenLine,
  mentionsHeader,
} from '../../src/features/journal-header/header-token'

describe('isHeaderTokenLine', () => {
  it('matches the token alone on a line', () => {
    expect(isHeaderTokenLine(HEADER_TOKEN)).toBe(true)
  })

  it('tolerates case, inner spacing, trailing whitespace and a paragraph indent', () => {
    expect(isHeaderTokenLine('{Journal-Header}')).toBe(true)
    expect(isHeaderTokenLine('{ journal-header }')).toBe(true)
    expect(isHeaderTokenLine('{journal-header}  ')).toBe(true)
    expect(isHeaderTokenLine('   {journal-header}')).toBe(true)
  })

  it('rejects a token that shares its line or sits in a code indent', () => {
    expect(isHeaderTokenLine('See {journal-header}')).toBe(false)
    expect(isHeaderTokenLine('{journal-header} today')).toBe(false)
    expect(isHeaderTokenLine('- {journal-header}')).toBe(false)
    expect(isHeaderTokenLine('> {journal-header}')).toBe(false)
    expect(isHeaderTokenLine('`{journal-header}`')).toBe(false)
    expect(isHeaderTokenLine('    {journal-header}')).toBe(false)
    expect(isHeaderTokenLine('\t{journal-header}')).toBe(false)
  })

  it('rejects other brace tokens', () => {
    expect(isHeaderTokenLine('{journal-tasks}')).toBe(false)
    expect(isHeaderTokenLine('{{journal-header}}')).toBe(false)
    expect(isHeaderTokenLine('{John 3:16}')).toBe(false)
  })
})

describe('findHeaderTokenLines', () => {
  it('finds token lines by zero-based index', () => {
    expect(
      findHeaderTokenLines(['{journal-header}', '', 'text', '{journal-header}'])
    ).toEqual([0, 3])
  })

  it('finds a token directly after front matter', () => {
    expect(
      findHeaderTokenLines(['---', 'tags: [a]', '---', '{journal-header}'])
    ).toEqual([3])
  })

  it('ignores a token inside front matter', () => {
    expect(
      findHeaderTokenLines(['---', '{journal-header}', '---', 'body'])
    ).toEqual([])
  })

  it('treats a thematic break later in the note as content, not front matter', () => {
    expect(
      findHeaderTokenLines(['intro', '---', '{journal-header}', '---'])
    ).toEqual([2])
  })

  it('ignores a token inside a fenced code block', () => {
    expect(
      findHeaderTokenLines([
        '```markdown',
        '{journal-header}',
        '```',
        '{journal-header}',
      ])
    ).toEqual([3])
  })

  it('ignores every token after an unclosed fence', () => {
    expect(findHeaderTokenLines(['~~~', '{journal-header}'])).toEqual([])
  })

  it('accepts any iterable of lines', () => {
    const lines = new Set(['{journal-header}', 'body'])
    expect(findHeaderTokenLines(lines)).toEqual([0])
  })
})

describe('headerTokenSourceShowing', () => {
  const span = { from: 10, to: 26 }

  it('keeps the header rendered while the cursor is at either edge', () => {
    expect(headerTokenSourceShowing(span, [{ from: 10, to: 10 }])).toBe(false)
    expect(headerTokenSourceShowing(span, [{ from: 26, to: 26 }])).toBe(false)
  })

  it('keeps the header rendered while the cursor is elsewhere', () => {
    expect(headerTokenSourceShowing(span, [{ from: 0, to: 0 }])).toBe(false)
    expect(headerTokenSourceShowing(span, [{ from: 40, to: 40 }])).toBe(false)
  })

  it('keeps the header rendered under a selection that spans it whole', () => {
    expect(headerTokenSourceShowing(span, [{ from: 0, to: 40 }])).toBe(false)
    expect(headerTokenSourceShowing(span, [{ from: 10, to: 26 }])).toBe(false)
  })

  it('shows the source while the cursor stands inside the token', () => {
    expect(headerTokenSourceShowing(span, [{ from: 25, to: 25 }])).toBe(true)
    expect(headerTokenSourceShowing(span, [{ from: 11, to: 11 }])).toBe(true)
  })

  it('shows the source while one end of a selection stands inside the token', () => {
    expect(headerTokenSourceShowing(span, [{ from: 0, to: 15 }])).toBe(true)
    expect(headerTokenSourceShowing(span, [{ from: 15, to: 40 }])).toBe(true)
  })

  it('considers every selection range', () => {
    expect(
      headerTokenSourceShowing(span, [
        { from: 0, to: 0 },
        { from: 12, to: 12 },
      ])
    ).toBe(true)
  })
})

describe('headerTokenEditPosition', () => {
  it('lands just before the closing brace', () => {
    expect(headerTokenEditPosition(0, '{journal-header}')).toBe(15)
    expect(headerTokenEditPosition(100, '{journal-header}')).toBe(115)
  })

  it('ignores trailing whitespace and a leading indent', () => {
    expect(headerTokenEditPosition(0, '  {journal-header}   ')).toBe(17)
  })
})

describe('headerTokenStepInPosition', () => {
  const spans = [
    { from: 0, to: 16 },
    { from: 30, to: 46 },
  ]

  it('steps inside the closing brace when Backspace is pressed just after a header', () => {
    expect(headerTokenStepInPosition(spans, 16)).toBe(15)
    expect(headerTokenStepInPosition(spans, 46)).toBe(45)
  })

  it('leaves the key alone anywhere else', () => {
    expect(headerTokenStepInPosition(spans, 0)).toBeNull()
    expect(headerTokenStepInPosition(spans, 17)).toBeNull()
    expect(headerTokenStepInPosition([], 0)).toBeNull()
  })
})

describe('headerTokenCursorRedirect', () => {
  // "{journal-header}\nbody" — header on the first line.
  const top = [{ from: 0, to: 16 }]
  // "intro\n{journal-header}\nbody" — header between two lines.
  const middle = [{ from: 6, to: 22 }]

  it('leaves a cursor that is not on a header edge alone', () => {
    expect(headerTokenCursorRedirect(top, 17, null, 21)).toBeNull()
    expect(headerTokenCursorRedirect(middle, 3, 0, 27)).toBeNull()
    expect(headerTokenCursorRedirect([], 0, null, 10)).toBeNull()
  })

  it('leaves a cursor inside the token alone, so its source can be edited', () => {
    expect(headerTokenCursorRedirect(top, 15, 16, 21)).toBeNull()
  })

  it('starts a note opened at its top on the line below the header', () => {
    expect(headerTokenCursorRedirect(top, 0, null, 21)).toBe(17)
  })

  it('carries a cursor arriving from above to the line below', () => {
    expect(headerTokenCursorRedirect(middle, 6, 5, 27)).toBe(23)
    expect(headerTokenCursorRedirect(middle, 22, 2, 27)).toBe(23)
  })

  it('carries a cursor arriving from below to the line above', () => {
    expect(headerTokenCursorRedirect(middle, 22, 23, 27)).toBe(5)
    expect(headerTokenCursorRedirect(middle, 6, 25, 27)).toBe(5)
  })

  it('turns a cursor arriving from below back when the header is the first line', () => {
    expect(headerTokenCursorRedirect(top, 16, 17, 21)).toBe(17)
    expect(headerTokenCursorRedirect(top, 0, 19, 21)).toBe(17)
  })

  it('carries a cursor leaving the token source to the line below', () => {
    expect(headerTokenCursorRedirect(top, 16, 15, 21)).toBe(17)
    expect(headerTokenCursorRedirect(top, 0, 1, 21)).toBe(17)
  })

  it('rests at the end of a header on the last line', () => {
    const last = [{ from: 6, to: 22 }]
    expect(headerTokenCursorRedirect(last, 6, 5, 22)).toBe(22)
    expect(headerTokenCursorRedirect(last, 22, 6, 22)).toBeNull()
  })

  it('rests at the end of a header that is the whole note', () => {
    const only = [{ from: 0, to: 16 }]
    expect(headerTokenCursorRedirect(only, 0, null, 16)).toBe(16)
    expect(headerTokenCursorRedirect(only, 16, 0, 16)).toBeNull()
  })

  it('settles past consecutive headers in a bounded number of steps', () => {
    const pair = [
      { from: 0, to: 16 },
      { from: 17, to: 33 },
    ]
    const settle = (cursor: number, previous: number | null): number => {
      let at = cursor
      let came = previous
      for (let step = 0; step < 10; step++) {
        const next = headerTokenCursorRedirect(pair, at, came, 38)
        if (next === null || next === at) return at
        came = at
        at = next
      }
      throw new Error('cursor did not settle')
    }
    expect(settle(0, null)).toBe(34)
    expect(settle(33, 34)).toBe(34)
  })
})

describe('mentionsHeader', () => {
  it('is true for anything that could be a token or a header block', () => {
    expect(mentionsHeader('{journal-header}')).toBe(true)
    expect(mentionsHeader('```Journal-Header')).toBe(true)
    expect(mentionsHeader('some text\n{ journal-header }\n')).toBe(true)
  })

  it('is false for text that names neither', () => {
    expect(mentionsHeader('')).toBe(false)
    expect(mentionsHeader('- [ ] a journal entry with a header')).toBe(false)
  })
})

describe('hasExplicitHeader', () => {
  it('is false for a note without a token or a header block', () => {
    expect(hasExplicitHeader([])).toBe(false)
    expect(hasExplicitHeader(['# Title', '', '- item'])).toBe(false)
    expect(hasExplicitHeader(['See {journal-header} inline'])).toBe(false)
  })

  it('finds a token line anywhere in the body', () => {
    expect(hasExplicitHeader(['{journal-header}'])).toBe(true)
    expect(hasExplicitHeader(['intro', '', '{ Journal-Header }', 'more'])).toBe(true)
    expect(hasExplicitHeader(['---', 'a: 1', '---', '{journal-header}'])).toBe(true)
  })

  it('finds a journal-header code block, with or without embedded config', () => {
    expect(hasExplicitHeader(['```journal-header', '```'])).toBe(true)
    expect(hasExplicitHeader(['intro', '~~~journal-header', 'title: X', '~~~'])).toBe(true)
    expect(hasExplicitHeader(['``` journal-header', '```'])).toBe(true)
    expect(hasExplicitHeader(['- item', '  ```journal-header', '  ```'])).toBe(true)
  })

  it('ignores a token or a header block shown inside another fence', () => {
    expect(hasExplicitHeader(['```markdown', '{journal-header}', '```'])).toBe(false)
    expect(
      hasExplicitHeader(['````markdown', '```journal-header', '```', '````'])
    ).toBe(false)
  })

  it('ignores other code blocks that merely mention the header', () => {
    expect(hasExplicitHeader(['```journal-tasks', 'journal-header', '```'])).toBe(false)
    expect(hasExplicitHeader(['```journal-headers', '```'])).toBe(false)
  })

  it('ignores front matter', () => {
    expect(hasExplicitHeader(['---', '{journal-header}', '---', 'body'])).toBe(false)
    expect(hasExplicitHeader(['---', 'note: journal-header', '---'])).toBe(false)
  })

  it('reads on past a first-line rule that never closes as front matter', () => {
    expect(hasExplicitHeader(['---', '{journal-header}', 'body'])).toBe(true)
    expect(hasExplicitHeader(['---', '```journal-header', '```'])).toBe(true)
    expect(hasExplicitHeader(['---', 'just text'])).toBe(false)
  })

  it('tolerates a carriage return left on a token line', () => {
    expect(hasExplicitHeader(['intro\r', '{journal-header}\r', ''])).toBe(true)
  })
})

describe('frontMatterEndLine', () => {
  it('is null for a note without front matter', () => {
    expect(frontMatterEndLine([])).toBeNull()
    expect(frontMatterEndLine([''])).toBeNull()
    expect(frontMatterEndLine(['body', '---', 'more', '---'])).toBeNull()
  })

  it('gives the index of the closing fence', () => {
    expect(frontMatterEndLine(['---', '---', 'body'])).toBe(1)
    expect(frontMatterEndLine(['---', 'a: 1', 'b: 2', '---'])).toBe(3)
    expect(frontMatterEndLine(['---', 'a: 1', '---  ', 'body', '---'])).toBe(2)
  })

  it('is null when the front matter never closes', () => {
    expect(frontMatterEndLine(['---', 'a: 1', 'body'])).toBeNull()
  })

  it('stops reading at the first line of a note without front matter', () => {
    let read = 0
    function* lines() {
      for (const line of ['body', 'more', 'still more']) {
        read++
        yield line
      }
    }
    expect(frontMatterEndLine(lines())).toBeNull()
    expect(read).toBe(1)
  })
})
