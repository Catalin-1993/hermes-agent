// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'

import { bundleFor, BUNDLES, COPY, problemText, selectLanguage } from './copy'
import { en } from './copy-en'
import { ro } from './copy-ro'

/** The languages Settings ▸ Appearance ▸ Language offers out of the box. */
const APP_LANGUAGES = ['ar', 'de', 'en', 'es', 'fr', 'ja', 'ru', 'zh', 'zh-hant']

afterEach(() => {
  selectLanguage('en')
})

describe('the Workflows page speaks the app’s language', () => {
  it('switches every word when the app’s language changes', () => {
    expect(selectLanguage('ro')).toBe('ro')
    expect(COPY.toolbar.run).toBe('Rulează')
    expect(COPY.summary.daily('09:00')).toBe('Zilnic la 09:00')

    expect(selectLanguage('en')).toBe('en')
    expect(COPY.toolbar.run).toBe('Run')
    expect(COPY.weekdays[0]).toBe('Monday')
  })

  it('updates a section a part of the page kept from before the switch', () => {
    const toolbar = COPY.toolbar

    selectLanguage('de')
    expect(toolbar.run).toBe('Ausführen')
    expect(en.toolbar.run).toBe('Run')
  })

  it('reads English for a language without its own words, and a regional variant as its base', () => {
    expect(selectLanguage('pt')).toBe('en')
    expect(COPY.page.loadFailed).toBe(en.page.loadFailed)
    expect(selectLanguage('ro-RO')).toBe('ro')
    expect(selectLanguage('zh-hant')).toBe('zh-hant')
    expect(selectLanguage('zh-CN')).toBe('zh')
  })

  it('has its own words for every language the app ships', () => {
    for (const locale of APP_LANGUAGES) {
      expect(bundleFor(locale)[0]).toBe(locale)
    }
  })

  it('gives every language the same texts as English, with no gaps', () => {
    const shape = (value: unknown): unknown =>
      Array.isArray(value)
        ? value.length
        : value && typeof value === 'object'
          ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)]))
          : typeof value

    for (const [id, bundle] of Object.entries(BUNDLES)) {
      expect([id, shape(bundle)]).toEqual([id, shape(en)])
    }
  })

  it('says a problem the server found in the chosen language, keeping its detail', () => {
    const problem = { arg: '0 99 * * *', code: 'cron_invalid', message: '„0 99 * * *” nu e o expresie cron validă.' }

    expect(problemText(problem)).toBe('“0 99 * * *” is not a valid cron expression.')
    selectLanguage('ro')
    expect(problemText(problem)).toBe(problem.message)
    expect(problemText({ code: 'something_new', message: 'mesaj' })).toBe('mesaj')
  })

  it('has a text for every problem the server can name, in every bundle', () => {
    expect(Object.keys(en.problems).sort()).toEqual(Object.keys(ro.problems).sort())
  })
})
