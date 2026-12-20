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

import { mount, unmount } from 'svelte'
import type { EditorView } from '@codemirror/view'
import {
  buildTemplatePreviewNote,
  findJournalFolderPaths,
  isJournalFileBasename,
  type JournalFolderSettings,
  JournalNote,
  journalNoteFactoryWithSettings,
  PluginFeature,
  readingViewRenderAffected,
  templateFileTier,
} from 'src/data-access'
import { isTruthySetting } from '../journal-auto-template/auto-template-content'
import { ErrorMessage } from 'src/ui'
import JournalHeader from './JournalHeader.svelte'
import {
  buildJournalHeaderInfo,
  type JournalHeaderInfo,
} from './journal-header-info'
import { confirmCreateNote } from './confirm-create-modal'
import {
  headerTokenLivePreviewExtension,
  refreshHeaderTokens,
} from './header-token-live-preview'
import { findInternalLinkHref } from './internal-link-target'
import { replaceHeaderTokens } from './process-header-tokens'
import { resolveDefaultCalendarVisible } from './resolve-default-calendar-visible'
import {
  Keymap,
  MarkdownRenderChild,
  MarkdownView,
  Platform,
  TFile,
  TFolder,
  type Plugin,
} from 'obsidian'

type Teardown = () => void

const NOTHING_MOUNTED: Teardown = () => {}

// Obsidian's editor wraps a CodeMirror 6 view, exposed as `editor.cm` (not
// part of the public typings).
type EditorWithCm = { cm?: EditorView }

export class JournalHeaderFeature extends PluginFeature {
  constructor(plugin: Plugin) {
    super(plugin)
  }

  async load() {
    // The original form: a `journal-header` code block, whose body may carry
    // embedded `key: value` config. Kept for backwards compatibility and for
    // the rare header that needs that config.
    this.plugin.registerMarkdownCodeBlockProcessor(
      'journal-header',
      (source, el, ctx) => {
        ctx.addChild(
          new TeardownRenderChild(
            el,
            this.mountHeader(el, ctx.sourcePath, source)
          )
        )
      }
    )

    // The default form: a `{journal-header}` token alone on a line. Reading
    // view swaps the token's paragraph line for a header host here; Live
    // Preview renders it through the editor extension below.
    this.plugin.registerMarkdownPostProcessor((el, ctx) => {
      for (const host of replaceHeaderTokens(el)) {
        ctx.addChild(
          new TeardownRenderChild(
            host,
            this.mountHeader(host, ctx.sourcePath)
          )
        )
      }
    })

    this.plugin.registerEditorExtension(
      headerTokenLivePreviewExtension({
        render: (host, file) => this.mountLivePreviewHeader(host, file),
        rendersIn: (file) =>
          this.resolveHeaderNote(file, this.getSettings(file)) !== null,
      })
    )

    // A renamed note is another period's entry; the editor hears nothing of
    // the rename by itself.
    this.plugin.registerEvent(
      this.plugin.app.vault.on('rename', () => this.refreshLivePreviewHeaders())
    )
  }

  useSettings(settings: JournalFolderSettings): void {
    const previous = this.globalSettings
    super.useSettings(settings)
    // Reading views are re-rendered by the signifiers feature's sweep; the
    // token headers drawn by the editor extension need their own nudge.
    if (readingViewRenderAffected(previous, settings)) {
      this.refreshLivePreviewHeaders()
    }
  }

  private refreshLivePreviewHeaders(): void {
    this.plugin.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof MarkdownView)) return
      const view = (leaf.view.editor as EditorWithCm | undefined)?.cm
      if (view) refreshHeaderTokens(view)
    })
  }

  // The editor's widget sits outside Obsidian's rendered-markdown containers,
  // so nothing there intercepts a click on the header's internal links; left
  // alone, the anchor would try to navigate the app window itself.
  private mountLivePreviewHeader(host: HTMLElement, file: TFile): Teardown {
    const teardown = this.mountHeader(host, file.path)
    host.addEventListener('click', (event) => {
      // `NoteLink` has already taken a click that needs a create confirmation.
      if (event.defaultPrevented) return
      const href = findInternalLinkHref(event.target)
      if (href === null) return
      event.preventDefault()
      void this.plugin.app.workspace.openLinkText(
        href,
        file.path,
        Keymap.isModEvent(event)
      )
    })
    return teardown
  }

  // Mounts the header for the note at `sourcePath` into `el` and returns its
  // teardown. Renders nothing in a note that is neither a journal note nor a
  // template note, so a template body stays portable.
  private mountHeader(
    el: HTMLElement,
    sourcePath: string,
    embeddedConfig = ''
  ): Teardown {
    try {
      const currentFile = this.plugin.app.vault.getAbstractFileByPath(sourcePath)
      if (!(currentFile instanceof TFile)) {
        return this.mountError(el, `No current file present (${sourcePath})`)
      }
      const settings: JournalFolderSettings = this.getSettings(
        currentFile,
        embeddedConfig
      )
      // Resolve the note this header renders for. In a real journal
      // note it's the file itself. In a standardized *template note*
      // (e.g. `monthly.md` in the template folder) it's a synthetic
      // note for the *current* period of that tier, so editing the
      // template previews exactly what a fresh entry would look like.
      // Anywhere else the header is meaningless (e.g. pasted into
      // `journal-folder.md` or a non-journal note) — render nothing so
      // the template body stays portable.
      const resolved = this.resolveHeaderNote(currentFile, settings)
      if (!resolved) return NOTHING_MOUNTED
      const { note, isTemplate } = resolved
      const info: JournalHeaderInfo = buildJournalHeaderInfo(settings, note)
      const app = this.plugin.app
      // In a template preview the header is **display only**: every link
      // is pointed at the template file itself (so clicking navigates to
      // the note you're already on — a visual no-op) and the create
      // prompt is suppressed, since the synthetic note's siblings don't
      // really exist. `navOverrideUrl` is the link text Obsidian (and our
      // own handlers) resolve against `sourcePath` — the template's own
      // basename round-trips to itself.
      const navOverrideUrl = isTemplate ? currentFile.basename : undefined
      const confirmCreate = isTemplate
        ? async () => false
        : (basename: string) => confirmCreateNote(app, basename)
      const navigate = (linktext: string) => {
        void app.workspace.openLinkText(linktext, sourcePath, false)
      }
      const isMobile = Platform.isMobile
      const defaultCalendarVisible = resolveDefaultCalendarVisible(
        settings,
        isMobile
      )
      // @ts-ignore
      const component = mount(JournalHeader, {
        target: el,
        props: {
          info,
          note,
          confirmCreate,
          navigate,
          navOverrideUrl,
          isTemplate,
          defaultCalendarVisible,
          isMobile,
        },
      })
      return teardownOf(component)
    } catch (error) {
      return this.mountError(el, String(error))
    }
  }

  // Resolves the note this header renders for. A real journal note renders
  // for itself (`isTemplate: false`); a standardized template note renders
  // for a synthetic current-period note of its tier (`isTemplate: true`, which
  // makes the header display-only). Returns null when the block sits in a note
  // that's neither — render nothing so the block stays portable.
  private resolveHeaderNote(
    file: TFile,
    settings: JournalFolderSettings
  ): { note: JournalNote; isTemplate: boolean } | null {
    const quartersEnabled = isTruthySetting(settings.quartersEnabled)
    if (isJournalFileBasename(file.basename, quartersEnabled)) {
      return {
        note: journalNoteFactoryWithSettings(settings)(file),
        isTemplate: false,
      }
    }
    const tier = templateFileTier({
      filePath: file.path,
      globalTemplateFolder: settings.templateFolder,
      overrideName: settings.templateOverrideFolderName,
      journalFolderPaths: findJournalFolderPaths(this.plugin.app),
    })
    if (tier === null) return null
    const folder = file.parent
    if (!(folder instanceof TFolder)) return null
    const note = buildTemplatePreviewNote(
      this.plugin.app,
      settings,
      tier,
      folder
    )
    return note ? { note, isTemplate: true } : null
  }

  private mountError(el: HTMLElement, error: string): Teardown {
    return teardownOf(
      mount(ErrorMessage, {
        target: el,
        props: { error: `${error}` },
      })
    )
  }
}

function teardownOf(component: ReturnType<typeof mount>): Teardown {
  return () => {
    try {
      void unmount(component)
    } catch {
      // Defensive: if the component is already torn down, swallow.
    }
  }
}

// Pairs a mounted header with the markdown render lifecycle so every
// re-render tears down its Svelte instance and the listeners/effects it
// registered. Without this, switching between edit/preview or scrolling the
// header in/out of view leaks one instance per fire of the processor.
class TeardownRenderChild extends MarkdownRenderChild {
  constructor(
    containerEl: HTMLElement,
    private teardown: Teardown
  ) {
    super(containerEl)
  }

  onunload(): void {
    this.teardown()
  }
}
