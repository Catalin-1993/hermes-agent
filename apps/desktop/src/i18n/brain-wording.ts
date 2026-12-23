/**
 * Brain's own words (Pro Mode), laid over the redesign's (`./redesign`): only what Brain calls something else. English
 * only, as every `pro.*` string is; another language keeps the redesign's.
 */

import type { TranslationOverride } from '@hermes/shared/i18n'

import type { Locale, Translations } from './types'

const BRAIN: TranslationOverride<Translations> = {
  sidebar: {
    row: {
      // A chat nobody has written in yet: what it is, not that it lacks a name.
      untitledPlaceholder: 'New chat'
    }
  }
}

export function brainWording(locale: Locale): TranslationOverride<Translations> | undefined {
  return locale === 'en' ? BRAIN : undefined
}
