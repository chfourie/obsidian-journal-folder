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

import type { AutomaticHeaderSurfaces } from '../../data-access/journal-folder-settings.type'

// The places a note's rendered markdown can appear. `note` is the note's own
// tab; the others are discovered as Obsidian renders into them.
export type HeaderSurface = 'note' | 'hover' | 'embed' | 'print'

export type RenderedHeaderSurface = Exclude<HeaderSurface, 'note'>

export const AUTOMATIC_HEADER_HOST_CLASS = 'jf-header-auto'

export function automaticHeaderShowsOn(
  surfaces: AutomaticHeaderSurfaces,
  surface: HeaderSurface
): boolean {
  if (surface === 'note') return true
  if (surface === 'hover') return surfaces !== 'note'
  return surfaces === 'everywhere'
}

// A link to a heading or block (`note#Heading`, `note#^id`) shows part of the
// note, which is no place for the note's header.
const linksToPartOfNote = (embed: Element): boolean =>
  (embed.getAttribute('src') ?? '').includes('#')

// Names the surface a markdown render container belongs to, from the DOM
// Obsidian builds around it: a page preview is a `.markdown-embed` directly
// inside the hover popover, any other `.markdown-embed` is an embed (an
// `![[note]]`, a canvas card), and PDF export renders into `.print`. Returns
// null for everything else — the note's own tab, which is handled through its
// view, and fragments other plugins render with a note's path.
export function classifyRenderedSurface(
  container: HTMLElement
): RenderedHeaderSurface | null {
  const embed = container.closest('.markdown-embed')
  if (embed !== null) {
    if (embed.parentElement?.classList.contains('hover-popover')) return 'hover'
    return linksToPartOfNote(embed) ? null : 'embed'
  }
  if (container.parentElement?.classList.contains('print')) return 'print'
  return null
}

export interface HeaderSlot {
  parent: HTMLElement
  before: ChildNode | null
}

const childWithClass = (parent: Element, name: string): HTMLElement | null =>
  (Array.from(parent.children).find((child) =>
    child.classList.contains(name)
  ) as HTMLElement | undefined) ?? null

// Where the automatic header goes inside a render container. Reading views,
// embeds and page previews keep the inline title and the properties in a
// `.mod-header` that outlives every re-render of the note's sections — the
// header joins them there, below the properties. PDF export has no such
// element: the header leads the printed note, after the file-name title when
// that is included (the only bare `<h1>` child; the note's own blocks are
// each wrapped in a `<div>`).
export function automaticHeaderSlot(
  container: HTMLElement,
  surface: HeaderSurface
): HeaderSlot | null {
  if (surface === 'print') {
    const first = container.firstElementChild
    return {
      parent: container,
      before: first?.tagName === 'H1' ? first.nextSibling : container.firstChild,
    }
  }
  const modHeader = childWithClass(container, 'mod-header')
  return modHeader ? { parent: modHeader, before: null } : null
}

// What a surface currently shows.
export interface SurfaceContent {
  kind: HeaderSurface
  path: string
  text: string
}

interface MountedHeader {
  key: string
  host: HTMLElement
  parent: HTMLElement
  teardown: () => void
}

interface TrackedSurface extends SurfaceContent {
  mounted: MountedHeader | null
  // Watches the container while the header it should show has no slot yet.
  slotWatch: MutationObserver | null
}

export interface AutomaticHeaderRegistryDeps {
  // Identifies the header a surface should show — a different key means a
  // different header — or null when it should show none.
  headerKey: (content: SurfaceContent) => string | null
  // Mounts the header for the note at `path` into `host`; the returned
  // function tears it down.
  mount: (host: HTMLElement, path: string) => () => void
}

// Keeps one automatic header per render container in step with what that
// container shows. A container is tracked from the moment it is first
// reported until it leaves the DOM; its header is mounted, replaced or removed
// whenever `headerKey` gives a different answer.
//
// The slot is not always there: Obsidian treats `.mod-header` as one more
// section of the note and takes it out of the DOM while it is scrolled far
// out of view. A mounted header simply travels with it. A header that is due
// while the slot is away waits for it to come back.
export class AutomaticHeaderRegistry {
  readonly #surfaces = new Map<HTMLElement, TrackedSurface>()

  constructor(private readonly deps: AutomaticHeaderRegistryDeps) {}

  show(container: HTMLElement, content: SurfaceContent): void {
    this.#dropDisconnected()
    const tracked = this.#surfaces.get(container)
    const surface: TrackedSurface = tracked
      ? Object.assign(tracked, content)
      : { ...content, mounted: null, slotWatch: null }
    this.#surfaces.set(container, surface)
    this.#reconcile(container, surface)
  }

  // The note at `path` now reads `text`.
  updateText(path: string, text: string): void {
    this.#dropDisconnected()
    for (const [container, surface] of this.#surfaces) {
      if (surface.path !== path) continue
      surface.text = text
      this.#reconcile(container, surface)
    }
  }

  // Something `headerKey` depends on changed.
  refresh(): void {
    this.#dropDisconnected()
    for (const [container, surface] of this.#surfaces) {
      this.#reconcile(container, surface)
    }
  }

  forget(container: HTMLElement): void {
    const surface = this.#surfaces.get(container)
    if (!surface) return
    this.#unmount(surface)
    this.#stopWatching(surface)
    this.#surfaces.delete(container)
  }

  forgetPath(path: string): void {
    for (const [container, surface] of Array.from(this.#surfaces)) {
      if (surface.path === path) this.forget(container)
    }
  }

  clear(): void {
    for (const container of Array.from(this.#surfaces.keys())) {
      this.forget(container)
    }
  }

  #dropDisconnected(): void {
    for (const container of Array.from(this.#surfaces.keys())) {
      if (!container.isConnected) this.forget(container)
    }
  }

  #reconcile(container: HTMLElement, surface: TrackedSurface): void {
    const key = this.deps.headerKey(surface)
    const slot =
      key === null ? null : automaticHeaderSlot(container, surface.kind)
    const mounted = surface.mounted
    const mountedInPlace =
      mounted !== null &&
      mounted.key === key &&
      mounted.host.parentElement === mounted.parent &&
      (slot === null || slot.parent === mounted.parent)
    if (!mountedInPlace) this.#unmount(surface)
    if (mountedInPlace || key === null) {
      this.#stopWatching(surface)
      return
    }
    if (slot === null) {
      this.#watchForSlot(container, surface)
      return
    }
    this.#stopWatching(surface)
    const host = slot.parent.createDiv()
    host.className = AUTOMATIC_HEADER_HOST_CLASS
    slot.parent.insertBefore(host, slot.before)
    surface.mounted = {
      key,
      host,
      parent: slot.parent,
      teardown: this.deps.mount(host, surface.path),
    }
  }

  #watchForSlot(container: HTMLElement, surface: TrackedSurface): void {
    const view = container.ownerDocument.defaultView
    if (surface.slotWatch !== null || view === null) return
    surface.slotWatch = new view.MutationObserver(() => {
      const current = this.#surfaces.get(container)
      if (current) this.#reconcile(container, current)
    })
    surface.slotWatch.observe(container, { childList: true })
  }

  #stopWatching(surface: TrackedSurface): void {
    surface.slotWatch?.disconnect()
    surface.slotWatch = null
  }

  #unmount(surface: TrackedSurface): void {
    const mounted = surface.mounted
    if (!mounted) return
    surface.mounted = null
    mounted.teardown()
    mounted.host.remove()
  }
}
