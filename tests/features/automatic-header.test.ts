import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  AUTOMATIC_HEADER_HOST_CLASS,
  AutomaticHeaderRegistry,
  automaticHeaderShowsOn,
  automaticHeaderSlot,
  classifyRenderedSurface,
  type SurfaceContent,
} from '../../src/features/journal-header/automatic-header'

const build = (html: string): HTMLElement => {
  const root = document.createElement('div')
  root.innerHTML = html
  document.body.appendChild(root)
  return root
}

const SIZER =
  '<div class="markdown-preview-sizer">' +
  '<div class="markdown-preview-pusher"></div>' +
  '<div class="mod-header mod-ui"><div class="inline-title"></div><div class="metadata-container"></div></div>' +
  '<div class="el-p"><p>Body</p></div>' +
  '</div>'

const sizerIn = (root: HTMLElement): HTMLElement =>
  root.querySelector<HTMLElement>('.markdown-preview-sizer')!

const hostsIn = (root: ParentNode): HTMLElement[] =>
  Array.from(
    root.querySelectorAll<HTMLElement>(`.${AUTOMATIC_HEADER_HOST_CLASS}`)
  )

const nextMutation = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('automaticHeaderShowsOn', () => {
  it("always shows on the note's own tab", () => {
    expect(automaticHeaderShowsOn('note', 'note')).toBe(true)
    expect(automaticHeaderShowsOn('hover', 'note')).toBe(true)
    expect(automaticHeaderShowsOn('everywhere', 'note')).toBe(true)
  })

  it('adds hover previews from the second level up', () => {
    expect(automaticHeaderShowsOn('note', 'hover')).toBe(false)
    expect(automaticHeaderShowsOn('hover', 'hover')).toBe(true)
    expect(automaticHeaderShowsOn('everywhere', 'hover')).toBe(true)
  })

  it('adds embeds and PDF export only at the widest level', () => {
    for (const surface of ['embed', 'print'] as const) {
      expect(automaticHeaderShowsOn('note', surface)).toBe(false)
      expect(automaticHeaderShowsOn('hover', surface)).toBe(false)
      expect(automaticHeaderShowsOn('everywhere', surface)).toBe(true)
    }
  })
})

describe('classifyRenderedSurface', () => {
  it("leaves the note's own reading view unclassified", () => {
    const root = build(
      `<div class="markdown-reading-view"><div class="markdown-preview-view">${SIZER}</div></div>`
    )
    expect(classifyRenderedSurface(sizerIn(root))).toBeNull()
  })

  it('names a page preview', () => {
    const root = build(
      `<div class="popover hover-popover"><div class="markdown-embed is-loaded"><div class="markdown-embed-content"><div class="markdown-preview-view">${SIZER}</div></div></div></div>`
    )
    expect(classifyRenderedSurface(sizerIn(root))).toBe('hover')
  })

  it('names an embedded note, also one embedded inside a page preview', () => {
    const embed = `<span class="internal-embed markdown-embed" src="2026-06-06"><div class="markdown-embed-content"><div class="markdown-preview-view">${SIZER}</div></div></span>`
    expect(classifyRenderedSurface(sizerIn(build(embed)))).toBe('embed')
    const nested = build(
      `<div class="popover hover-popover"><div class="markdown-embed"><div class="markdown-embed-content"><div class="markdown-preview-view"><div class="markdown-preview-sizer" data-outer><div class="el-p">${embed}</div></div></div></div></div></div>`
    )
    const inner = nested.querySelector<HTMLElement>(
      '.internal-embed .markdown-preview-sizer'
    )!
    expect(classifyRenderedSurface(inner)).toBe('embed')
  })

  it('names an embed without a link source, such as a canvas card', () => {
    const root = build(
      `<div class="canvas-node-content markdown-embed"><div class="markdown-embed-content"><div class="markdown-preview-view">${SIZER}</div></div></div>`
    )
    expect(classifyRenderedSurface(sizerIn(root))).toBe('embed')
  })

  it('skips an embed of one heading or block of a note', () => {
    for (const src of ['2026-06-06#Later', '2026-06-06#^block']) {
      const root = build(
        `<span class="internal-embed markdown-embed" src="${src}"><div class="markdown-embed-content"><div class="markdown-preview-view">${SIZER}</div></div></span>`
      )
      expect(classifyRenderedSurface(sizerIn(root))).toBeNull()
    }
  })

  it('names the page container of a PDF export', () => {
    const root = build(
      '<div class="print"><div class="markdown-preview-view markdown-rendered"><div><p>Body</p></div></div></div>'
    )
    const page = root.querySelector<HTMLElement>('.markdown-preview-view')!
    expect(classifyRenderedSurface(page)).toBe('print')
  })

  it('leaves a fragment rendered inside a PDF export unclassified', () => {
    const root = build(
      '<div class="print"><div class="markdown-preview-view"><div><div class="fragment"><p>x</p></div></div></div></div>'
    )
    expect(
      classifyRenderedSurface(root.querySelector<HTMLElement>('.fragment')!)
    ).toBeNull()
  })
})

describe('automaticHeaderSlot', () => {
  it('is the end of the header section of a reading view, embed or preview', () => {
    const sizer = sizerIn(build(SIZER))
    for (const surface of ['note', 'hover', 'embed'] as const) {
      const slot = automaticHeaderSlot(sizer, surface)
      expect(slot?.parent.classList.contains('mod-header')).toBe(true)
      expect(slot?.before).toBeNull()
    }
  })

  it('is absent while the header section is out of the DOM', () => {
    const sizer = sizerIn(
      build('<div class="markdown-preview-sizer"><div class="el-p"></div></div>')
    )
    expect(automaticHeaderSlot(sizer, 'note')).toBeNull()
  })

  it("ignores an embedded note's header section", () => {
    const sizer = sizerIn(
      build(
        `<div class="markdown-preview-sizer"><div class="el-p"><span class="internal-embed">${SIZER}</span></div></div>`
      )
    )
    expect(automaticHeaderSlot(sizer, 'note')).toBeNull()
  })

  it('leads a printed note', () => {
    const page = build('<div><p>First</p></div><div><p>Second</p></div>')
    const slot = automaticHeaderSlot(page, 'print')
    expect(slot?.parent).toBe(page)
    expect(slot?.before).toBe(page.firstChild)
  })

  it('follows the file-name title of a printed note', () => {
    const page = build('<h1>2026-06-06</h1><div><h1>Own heading</h1></div>')
    expect(automaticHeaderSlot(page, 'print')?.before).toBe(page.children[1])
  })

  it('takes an empty printed note', () => {
    const page = build('')
    expect(automaticHeaderSlot(page, 'print')).toEqual({
      parent: page,
      before: null,
    })
  })
})

describe('AutomaticHeaderRegistry', () => {
  const NOTE: SurfaceContent = {
    kind: 'note',
    path: 'Journal/2026-06-06.md',
    text: 'Body',
  }

  function setup(headerKey = (content: SurfaceContent): string | null =>
    content.text.includes('{journal-header}') ? null : `${content.path}#0`
  ) {
    const teardowns: Array<ReturnType<typeof vi.fn>> = []
    const mount = vi.fn((host: HTMLElement, path: string) => {
      host.textContent = `header of ${path}`
      const teardown = vi.fn()
      teardowns.push(teardown)
      return teardown
    })
    const key = vi.fn(headerKey)
    const registry = new AutomaticHeaderRegistry({ headerKey: key, mount })
    return { registry, mount, teardowns, key }
  }

  it('mounts one header below the properties', () => {
    const root = build(SIZER)
    const { registry, mount } = setup()
    registry.show(sizerIn(root), NOTE)
    const hosts = hostsIn(root)
    expect(hosts).toHaveLength(1)
    expect(hosts[0].textContent).toBe('header of Journal/2026-06-06.md')
    expect(hosts[0].parentElement?.classList.contains('mod-header')).toBe(true)
    expect(hosts[0].previousElementSibling?.className).toBe('metadata-container')
    expect(mount).toHaveBeenCalledTimes(1)
  })

  it('keeps the mounted header when shown the same content again', () => {
    const root = build(SIZER)
    const { registry, mount } = setup()
    registry.show(sizerIn(root), NOTE)
    const host = hostsIn(root)[0]
    registry.show(sizerIn(root), { ...NOTE })
    registry.refresh()
    expect(hostsIn(root)).toEqual([host])
    expect(mount).toHaveBeenCalledTimes(1)
  })

  it('mounts nothing when no header is due', () => {
    const root = build(SIZER)
    const { registry, mount } = setup()
    registry.show(sizerIn(root), { ...NOTE, text: '{journal-header}\n' })
    expect(hostsIn(root)).toHaveLength(0)
    expect(mount).not.toHaveBeenCalled()
  })

  it('removes the header when the note gains a token, and restores it when the token goes', () => {
    const root = build(SIZER)
    const { registry, teardowns } = setup()
    registry.show(sizerIn(root), NOTE)
    registry.updateText(NOTE.path, 'intro\n{journal-header}\n')
    expect(hostsIn(root)).toHaveLength(0)
    expect(teardowns[0]).toHaveBeenCalledTimes(1)
    registry.updateText(NOTE.path, 'intro\n')
    expect(hostsIn(root)).toHaveLength(1)
  })

  it('updates only the surfaces showing the changed note', () => {
    const first = build(SIZER)
    const second = build(SIZER)
    const { registry } = setup()
    registry.show(sizerIn(first), NOTE)
    registry.show(sizerIn(second), { ...NOTE, path: 'Journal/2026-06-07.md' })
    registry.updateText(NOTE.path, '{journal-header}')
    expect(hostsIn(first)).toHaveLength(0)
    expect(hostsIn(second)).toHaveLength(1)
  })

  it('replaces the header when the container shows another note', () => {
    const root = build(SIZER)
    const { registry, teardowns } = setup()
    registry.show(sizerIn(root), NOTE)
    registry.show(sizerIn(root), { ...NOTE, path: 'Journal/2026-06-07.md' })
    expect(teardowns[0]).toHaveBeenCalledTimes(1)
    expect(hostsIn(root).map((host) => host.textContent)).toEqual([
      'header of Journal/2026-06-07.md',
    ])
  })

  it('redraws every header when the key changes on refresh', () => {
    const root = build(SIZER)
    let generation = 0
    const { registry, mount, teardowns } = setup(
      (content) => `${content.path}#${generation}`
    )
    registry.show(sizerIn(root), NOTE)
    generation++
    registry.refresh()
    expect(mount).toHaveBeenCalledTimes(2)
    expect(teardowns[0]).toHaveBeenCalledTimes(1)
    expect(hostsIn(root)).toHaveLength(1)
  })

  it('remounts a header whose host was swept out of its slot', () => {
    const root = build(SIZER)
    const { registry, mount } = setup()
    registry.show(sizerIn(root), NOTE)
    hostsIn(root)[0].remove()
    registry.refresh()
    expect(hostsIn(root)).toHaveLength(1)
    expect(mount).toHaveBeenCalledTimes(2)
  })

  it('keeps the header while its section is scrolled out of the DOM', () => {
    const root = build(SIZER)
    const sizer = sizerIn(root)
    const { registry, mount, teardowns } = setup()
    registry.show(sizer, NOTE)
    const headerSection = sizer.querySelector('.mod-header')!
    headerSection.remove()
    registry.refresh()
    registry.updateText(NOTE.path, 'Body, edited')
    expect(teardowns[0]).not.toHaveBeenCalled()
    sizer.prepend(headerSection)
    registry.refresh()
    expect(hostsIn(root)).toHaveLength(1)
    expect(mount).toHaveBeenCalledTimes(1)
  })

  it('mounts a header that fell due while its slot was away, once the slot returns', async () => {
    const root = build(SIZER)
    const sizer = sizerIn(root)
    const headerSection = sizer.querySelector('.mod-header')!
    headerSection.remove()
    const { registry, mount } = setup()
    registry.show(sizer, NOTE)
    expect(mount).not.toHaveBeenCalled()
    sizer.prepend(headerSection)
    await nextMutation()
    expect(hostsIn(root)).toHaveLength(1)
    expect(mount).toHaveBeenCalledTimes(1)
  })

  it('stops waiting for a slot once no header is due', async () => {
    const root = build(SIZER)
    const sizer = sizerIn(root)
    const headerSection = sizer.querySelector('.mod-header')!
    headerSection.remove()
    const { registry, mount, key } = setup()
    registry.show(sizer, NOTE)
    registry.updateText(NOTE.path, '{journal-header}')
    const asked = key.mock.calls.length
    sizer.prepend(headerSection)
    await nextMutation()
    expect(key.mock.calls.length).toBe(asked)
    expect(mount).not.toHaveBeenCalled()
  })

  it('moves the header to a header section that replaced the old one', () => {
    const root = build(SIZER)
    const sizer = sizerIn(root)
    const { registry, teardowns } = setup()
    registry.show(sizer, NOTE)
    sizer.querySelector('.mod-header')!.remove()
    const replacement = document.createElement('div')
    replacement.className = 'mod-header mod-ui'
    sizer.prepend(replacement)
    registry.refresh()
    expect(teardowns[0]).toHaveBeenCalledTimes(1)
    expect(hostsIn(replacement)).toHaveLength(1)
  })

  it('tears down the header of a container that left the DOM', () => {
    const root = build(SIZER)
    const other = build(SIZER)
    const { registry, teardowns, key } = setup()
    registry.show(sizerIn(root), NOTE)
    root.remove()
    registry.show(sizerIn(other), { ...NOTE, path: 'Journal/2026-06-07.md' })
    expect(teardowns[0]).toHaveBeenCalledTimes(1)
    const asked = key.mock.calls.length
    registry.updateText(NOTE.path, 'changed')
    expect(key.mock.calls.length).toBe(asked)
  })

  it('forgets one container, the containers of a path, or everything', () => {
    const first = build(SIZER)
    const second = build(SIZER)
    const third = build(SIZER)
    const { registry, teardowns } = setup()
    registry.show(sizerIn(first), NOTE)
    registry.show(sizerIn(second), { ...NOTE, path: 'Journal/2026-06-07.md' })
    registry.show(sizerIn(third), { ...NOTE, path: 'Journal/2026-06-08.md' })
    registry.forget(sizerIn(first))
    expect(hostsIn(first)).toHaveLength(0)
    registry.forgetPath('Journal/2026-06-07.md')
    expect(hostsIn(second)).toHaveLength(0)
    expect(hostsIn(third)).toHaveLength(1)
    registry.clear()
    expect(hostsIn(third)).toHaveLength(0)
    expect(teardowns.every((teardown) => teardown.mock.calls.length === 1)).toBe(
      true
    )
  })

  it('leads a printed note with the header, after its file-name title', () => {
    const root = build(
      '<div class="print"><div class="markdown-preview-view"><h1>2026-06-06</h1><div><p>Body</p></div></div></div>'
    )
    const page = root.querySelector<HTMLElement>('.markdown-preview-view')!
    const { registry } = setup()
    registry.show(page, { ...NOTE, kind: 'print' })
    expect(Array.from(page.children).map((child) => child.tagName)).toEqual([
      'H1',
      'DIV',
      'DIV',
    ])
    expect(page.children[1].classList.contains(AUTOMATIC_HEADER_HOST_CLASS)).toBe(
      true
    )
  })
})
