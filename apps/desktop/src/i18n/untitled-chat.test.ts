import { describe, expect, it } from 'vitest'

import { BUNDLED_LOCALES } from './catalog'
import { resolveTranslations } from './registry'

describe('the localized untitled-chat label (HADESK-587)', () => {
  it('exists in the redesign wording for all nine bundled locales', () => {
    for (const locale of BUNDLED_LOCALES) {
      const label = resolveTranslations(locale, 'redesign').sidebar.row.untitledPlaceholder

      expect(typeof label, locale).toBe('string')
      expect(label, locale).not.toBe('')
      expect(label, locale).not.toBe('sidebar.row.untitledPlaceholder')
    }
  })

  it('names the English redesign draft "Untitled chat", not the classic session wording', () => {
    expect(resolveTranslations('en', 'redesign').sidebar.row.untitledPlaceholder).toBe('Untitled chat')
    expect(resolveTranslations('en', 'classic').sidebar.row.untitledPlaceholder).toBe('Untitled session')
  })

  it('calls it "New chat" in Brain, in English alone: other languages keep the redesign’s word', () => {
    expect(resolveTranslations('en', 'brain').sidebar.row.untitledPlaceholder).toBe('New chat')

    for (const locale of BUNDLED_LOCALES.filter(id => id !== 'en')) {
      expect(resolveTranslations(locale, 'brain').sidebar.row.untitledPlaceholder, locale).toBe(
        resolveTranslations(locale, 'redesign').sidebar.row.untitledPlaceholder
      )
    }
  })
})
