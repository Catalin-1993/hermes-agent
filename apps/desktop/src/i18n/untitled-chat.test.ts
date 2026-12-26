import { expect, it } from 'vitest'

import { BUNDLED_LOCALES } from './catalog'
import { resolveTranslations } from './registry'

it('calls an untitled chat "New chat" in Brain, in English alone: other languages keep the redesign’s word', () => {
  expect(resolveTranslations('en', 'brain').sidebar.row.untitledPlaceholder).toBe('New chat')

  for (const locale of BUNDLED_LOCALES.filter(id => id !== 'en')) {
    expect(resolveTranslations(locale, 'brain').sidebar.row.untitledPlaceholder, locale).toBe(
      resolveTranslations(locale, 'redesign').sidebar.row.untitledPlaceholder
    )
  }
})
