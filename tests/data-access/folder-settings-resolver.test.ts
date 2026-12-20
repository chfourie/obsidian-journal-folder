import { describe, expect, it } from 'vitest'
import { App, Plugin, TFile, TFolder } from 'obsidian'
import {
  coerceEmbeddedSettingValue,
  FolderSettingsResolver,
} from '../../src/data-access/folder-settings-resolver'
import { DEFAULT_SETTINGS } from '../../src/data-access/journal-folder-settings.type'
import { buildApp } from '../helpers/fixtures'

function makePlugin(app: App): Plugin {
  return new Plugin(app, {
    id: 'test',
    name: 'Test',
    version: '0.0.0',
    minAppVersion: '0.0.0',
    description: '',
    author: '',
  })
}

describe('FolderSettingsResolver', () => {
  describe('resolve()', () => {
    it('returns the global settings when no file or embedded config is given', () => {
      const app = new App()
      const resolver = new FolderSettingsResolver(makePlugin(app))

      expect(resolver.resolve(DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS)
    })

    it('overlays folder front-matter onto global settings', () => {
      const { app, files } = buildApp('Journal', [
        '2026-05-03',
        {
          name: 'journal-folder.md',
          frontmatter: { 'journal-folder-title': 'My Journal' },
        },
      ])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(DEFAULT_SETTINGS, files['2026-05-03'])

      expect(resolved.journalFolderTitle).toBe('My Journal')
    })

    it('converts front-matter keys to camelCase', () => {
      const { app, files } = buildApp('Journal', [
        '2026-05-03',
        {
          name: 'journal-folder.md',
          frontmatter: {
            'daily-note-title-pattern': 'DD MMM',
            JOURNAL_FOLDER_TITLE: 'Loud Title',
          },
        },
      ])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(DEFAULT_SETTINGS, files['2026-05-03'])

      expect(resolved.dailyNoteTitlePattern).toBe('DD MMM')
      expect(resolved.journalFolderTitle).toBe('Loud Title')
    })

    it('overlays embedded config on top of folder + global settings', () => {
      const { app, files } = buildApp('Journal', [
        '2026-05-03',
        {
          name: 'journal-folder.md',
          frontmatter: { 'journal-folder-title': 'Folder Title' },
        },
      ])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(
        DEFAULT_SETTINGS,
        files['2026-05-03'],
        'journal-folder-title: Embedded Title'
      )

      expect(resolved.journalFolderTitle).toBe('Embedded Title')
    })

    it('parses multi-line embedded config', () => {
      const app = new App()
      const { files } = buildApp('Journal', ['2026-05-03'])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(
        DEFAULT_SETTINGS,
        files['2026-05-03'],
        `
        journal-folder-title: Two
        DAILY_NOTE_TITLE_PATTERN: dddd
        `
      )

      expect(resolved.journalFolderTitle).toBe('Two')
      expect(resolved.dailyNoteTitlePattern).toBe('dddd')
    })

    it('ignores blank lines and lines without a colon in embedded config', () => {
      const { app, files } = buildApp('Journal', ['2026-05-03'])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(
        DEFAULT_SETTINGS,
        files['2026-05-03'],
        `
        # this is a comment without a colon
        journal-folder-title: Valid

        garbage line
        `
      )

      expect(resolved.journalFolderTitle).toBe('Valid')
    })

    it('preserves values containing colons after the first separator', () => {
      const { app, files } = buildApp('Journal', ['2026-05-03'])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(
        DEFAULT_SETTINGS,
        files['2026-05-03'],
        'daily-note-title-pattern: HH:mm:ss'
      )

      expect(resolved.dailyNoteTitlePattern).toBe('HH:mm:ss')
    })

    it('returns global settings when journal-folder.md is missing from the folder', () => {
      const { app, files } = buildApp('Journal', ['2026-05-03'])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      expect(resolver.resolve(DEFAULT_SETTINGS, files['2026-05-03'])).toEqual(
        DEFAULT_SETTINGS
      )
    })

    it('strips global-only keys from folder front matter', () => {
      // `start-of-week`, `default-journal-folder`, `hide-journal-folder-notes`,
      // and `sidebar-mode` are documented as global-only — folder-level
      // overrides for them must not bleed through into the resolved settings.
      const { app, files } = buildApp('Journal', [
        '2026-05-03',
        {
          name: 'journal-folder.md',
          frontmatter: {
            'start-of-week': 'monday',
            'default-journal-folder': 'OtherFolder',
            'hide-journal-folder-notes': false,
            'edit-mode-indicator': true,
            'sidebar-mode': 'static',
            'automatic-header': false,
            'automatic-header-surfaces': 'everywhere',
            // Signifiers / categories are global-only too — a folder must
            // not be able to redefine them.
            signifiers: [],
            'task-categories': [],
            'signifier-hide-tag-in-reading-view': false,
            'task-category-show-under-note': true,
            // Sanity check: a non-global-only key on the same file still applies.
            'journal-folder-title': 'My Journal',
          },
        },
      ])
      const resolver = new FolderSettingsResolver(makePlugin(app))
      const resolved = resolver.resolve(DEFAULT_SETTINGS, files['2026-05-03'])

      expect(resolved.startOfWeek).toBe(DEFAULT_SETTINGS.startOfWeek)
      expect(resolved.defaultJournalFolder).toBe(
        DEFAULT_SETTINGS.defaultJournalFolder
      )
      expect(resolved.hideJournalFolderNotes).toBe(
        DEFAULT_SETTINGS.hideJournalFolderNotes
      )
      expect(resolved.editModeIndicator).toBe(
        DEFAULT_SETTINGS.editModeIndicator
      )
      expect(resolved.sidebarMode).toBe(DEFAULT_SETTINGS.sidebarMode)
      expect(resolved.automaticHeader).toBe(DEFAULT_SETTINGS.automaticHeader)
      expect(resolved.automaticHeaderSurfaces).toBe(
        DEFAULT_SETTINGS.automaticHeaderSurfaces
      )
      expect(resolved.signifiers).toBe(DEFAULT_SETTINGS.signifiers)
      expect(resolved.taskCategories).toBe(DEFAULT_SETTINGS.taskCategories)
      expect(resolved.signifierHideTagInReadingView).toBe(
        DEFAULT_SETTINGS.signifierHideTagInReadingView
      )
      expect(resolved.taskCategoryShowUnderNote).toBe(
        DEFAULT_SETTINGS.taskCategoryShowUnderNote
      )
      expect(resolved.journalFolderTitle).toBe('My Journal')
    })

    it('strips global-only keys from embedded code-block config', () => {
      const { app, files } = buildApp('Journal', ['2026-05-03'])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(
        DEFAULT_SETTINGS,
        files['2026-05-03'],
        `
        start-of-week: monday
        sidebar-mode: static
        journal-folder-title: Embedded
        `
      )

      expect(resolved.startOfWeek).toBe(DEFAULT_SETTINGS.startOfWeek)
      expect(resolved.sidebarMode).toBe(DEFAULT_SETTINGS.sidebarMode)
      expect(resolved.journalFolderTitle).toBe('Embedded')
    })

    it('coerces embedded values to the field type (booleans + numbers)', () => {
      const { app, files } = buildApp('Journal', ['2026-05-03'])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(
        DEFAULT_SETTINGS,
        files['2026-05-03'],
        `
        quarters-enabled: true
        use-folder-name-as-default-title: false
        task-migration-reference-opacity: 55
        `
      )

      expect(resolved.quartersEnabled).toBe(true)
      expect(resolved.useFolderNameAsDefaultTitle).toBe(false)
      expect(resolved.taskMigrationReferenceOpacity).toBe(55)
    })

    it('skips an embedded numeric field whose value is not a number', () => {
      const { app, files } = buildApp('Journal', ['2026-05-03'])
      const resolver = new FolderSettingsResolver(makePlugin(app))

      const resolved = resolver.resolve(
        DEFAULT_SETTINGS,
        files['2026-05-03'],
        'task-migration-reference-opacity: lots'
      )

      expect(resolved.taskMigrationReferenceOpacity).toBe(
        DEFAULT_SETTINGS.taskMigrationReferenceOpacity
      )
    })

    it('does not bleed settings between sibling folders with the same name', () => {
      const app = new App()

      // /Outer/Journal/journal-folder.md → "Outer Journal"
      const outerJournal = new TFolder()
      outerJournal.name = 'Journal'
      outerJournal.path = 'Outer/Journal'
      const outerConfig = new TFile()
      outerConfig.basename = 'journal-folder'
      outerConfig.name = 'journal-folder.md'
      outerConfig.path = 'Outer/Journal/journal-folder.md'
      outerConfig.parent = outerJournal
      app.vault.addFile(outerConfig)
      app.metadataCache.setFrontmatter(outerConfig, {
        'journal-folder-title': 'Outer Journal',
      })

      // /Inner/Journal/2026-05-03.md (no journal-folder.md present)
      const innerJournal = new TFolder()
      innerJournal.name = 'Journal'
      innerJournal.path = 'Inner/Journal'
      const innerNote = new TFile()
      innerNote.basename = '2026-05-03'
      innerNote.name = '2026-05-03.md'
      innerNote.path = 'Inner/Journal/2026-05-03.md'
      innerNote.parent = innerJournal
      app.vault.addFile(innerNote)

      const resolver = new FolderSettingsResolver(makePlugin(app))
      const resolved = resolver.resolve(DEFAULT_SETTINGS, innerNote)

      // Outer/Journal's title must NOT bleed into the unrelated Inner/Journal note.
      expect(resolved.journalFolderTitle).toBe(DEFAULT_SETTINGS.journalFolderTitle)
    })
  })
})

describe('coerceEmbeddedSettingValue', () => {
  // Keys arrive already camelCased (the resolver converts before coercing).

  it('passes string fields through verbatim', () => {
    expect(coerceEmbeddedSettingValue('dailyNoteTitlePattern', 'HH:mm')).toBe(
      'HH:mm'
    )
    expect(coerceEmbeddedSettingValue('journalFolderTitle', '')).toBe('')
  })

  it('passes unknown keys through verbatim', () => {
    expect(coerceEmbeddedSettingValue('someFutureKey', 'true')).toBe('true')
  })

  it('coerces boolean fields with only the literal "false" falsy', () => {
    expect(coerceEmbeddedSettingValue('quartersEnabled', 'true')).toBe(true)
    expect(coerceEmbeddedSettingValue('quartersEnabled', 'false')).toBe(false)
    expect(coerceEmbeddedSettingValue('quartersEnabled', 'FALSE')).toBe(false)
    expect(coerceEmbeddedSettingValue('quartersEnabled', ' False ')).toBe(false)
    // Convention: any other string — even '0' / 'no' — is truthy.
    expect(coerceEmbeddedSettingValue('quartersEnabled', '0')).toBe(true)
    expect(coerceEmbeddedSettingValue('quartersEnabled', 'no')).toBe(true)
  })

  it('coerces numeric fields via Number()', () => {
    expect(
      coerceEmbeddedSettingValue('taskMigrationReferenceOpacity', '55')
    ).toBe(55)
    expect(
      coerceEmbeddedSettingValue('taskMigrationReferenceOpacity', '2.5')
    ).toBe(2.5)
  })

  it('returns undefined (skip) for garbage or blank numeric values', () => {
    expect(
      coerceEmbeddedSettingValue('taskMigrationReferenceOpacity', 'lots')
    ).toBeUndefined()
    // `Number('')` is 0 — a blank value must skip, not become zero.
    expect(
      coerceEmbeddedSettingValue('taskMigrationReferenceOpacity', '')
    ).toBeUndefined()
    expect(
      coerceEmbeddedSettingValue('taskMigrationReferenceOpacity', '55px')
    ).toBeUndefined()
  })
})
