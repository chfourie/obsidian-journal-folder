import { describe, expect, it } from 'vitest'
import {
  HEADER_TOKEN_HOST_CLASS,
  replaceHeaderTokens,
} from '../../src/features/journal-header/process-header-tokens'

const section = (html: string): HTMLElement => {
  const el = document.createElement('div')
  el.innerHTML = html
  return el
}

const shape = (el: HTMLElement): string[] =>
  Array.from(el.children).map((child) =>
    child.classList.contains(HEADER_TOKEN_HOST_CLASS)
      ? 'HOST'
      : `${child.tagName}:${child.textContent}`
  )

describe('replaceHeaderTokens', () => {
  it('replaces a paragraph that is only the token with a host', () => {
    const el = section('<p>{journal-header}</p>')
    const hosts = replaceHeaderTokens(el)
    expect(hosts).toHaveLength(1)
    expect(hosts[0].tagName).toBe('DIV')
    expect(hosts[0].childNodes).toHaveLength(0)
    expect(shape(el)).toEqual(['HOST'])
  })

  it('tolerates case and spacing', () => {
    const el = section('<p> { Journal-Header } </p>')
    expect(replaceHeaderTokens(el)).toHaveLength(1)
    expect(shape(el)).toEqual(['HOST'])
  })

  it('leaves the section alone when there is no token', () => {
    const el = section('<p>Just {some} text<br>\nand more</p>')
    const before = el.innerHTML
    expect(replaceHeaderTokens(el)).toEqual([])
    expect(el.innerHTML).toBe(before)
  })

  it('leaves a token that shares its line as text', () => {
    const el = section('<p>See {journal-header} above</p>')
    const before = el.innerHTML
    expect(replaceHeaderTokens(el)).toEqual([])
    expect(el.innerHTML).toBe(before)
  })

  it('leaves a formatted token as text', () => {
    const el = section('<p><strong>{journal-header}</strong></p>')
    expect(replaceHeaderTokens(el)).toEqual([])
    expect(shape(el)).toEqual(['P:{journal-header}'])
  })

  it('splits the token off text that follows it in the same paragraph', () => {
    const el = section('<p>{journal-header}<br>\nToday I wrote</p>')
    expect(replaceHeaderTokens(el)).toHaveLength(1)
    expect(shape(el)).toEqual(['HOST', 'P:Today I wrote'])
  })

  it('splits the token off text that precedes it', () => {
    const el = section('<p>Intro<br>\n{journal-header}</p>')
    expect(replaceHeaderTokens(el)).toHaveLength(1)
    expect(shape(el)).toEqual(['P:Intro', 'HOST'])
  })

  it('splits a paragraph around a token in its middle, keeping inner breaks', () => {
    const el = section(
      '<p>One<br>\nTwo<br>\n{journal-header}<br>\nThree<br>\nFour</p>'
    )
    expect(replaceHeaderTokens(el)).toHaveLength(1)
    expect(Array.from(el.children).map((child) => child.tagName)).toEqual([
      'P',
      'DIV',
      'P',
    ])
    expect(el.children[0].innerHTML).toBe('One<br>\nTwo')
    expect(el.children[2].innerHTML).toBe('Three<br>\nFour')
  })

  it('handles soft breaks rendered as bare newlines (strict line breaks)', () => {
    const el = section('<p>Intro\n{journal-header}\nOutro</p>')
    expect(replaceHeaderTokens(el)).toHaveLength(1)
    expect(shape(el)).toEqual(['P:Intro', 'HOST', 'P:Outro'])
  })

  it('keeps inline formatting of neighbouring lines', () => {
    const el = section('<p>{journal-header}<br>\nSome <em>styled</em> text</p>')
    replaceHeaderTokens(el)
    expect(el.children[1].innerHTML).toBe('Some <em>styled</em> text')
  })

  it('carries the paragraph attributes onto the split paragraphs', () => {
    const el = section('<p dir="auto">{journal-header}<br>\nText</p>')
    replaceHeaderTokens(el)
    expect(el.children[1].getAttribute('dir')).toBe('auto')
  })

  it('returns one host per token line, in document order', () => {
    const el = section(
      '<p>{journal-header}</p><p>Between</p><p>{journal-header}</p>'
    )
    const hosts = replaceHeaderTokens(el)
    expect(hosts).toHaveLength(2)
    expect(shape(el)).toEqual(['HOST', 'P:Between', 'HOST'])
    expect(hosts[0]).toBe(el.children[0])
    expect(hosts[1]).toBe(el.children[2])
  })

  it('ignores tokens nested in lists, quotes and code', () => {
    const el = section(
      '<ul><li><p>{journal-header}</p></li></ul>' +
        '<blockquote><p>{journal-header}</p></blockquote>' +
        '<pre><code>{journal-header}</code></pre>'
    )
    const before = el.innerHTML
    expect(replaceHeaderTokens(el)).toEqual([])
    expect(el.innerHTML).toBe(before)
  })
})
