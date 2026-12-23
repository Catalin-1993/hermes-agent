/**
 * The Workflows page's words, in the language the owner chose for the app (Settings ▸ Appearance ▸
 * Language, `display.language`). One bundle per language (`copy-<lang>.ts`, all of the `WorkflowsCopy`
 * shape); a language without its own bundle reads English.
 *
 * `COPY` is one object the whole page reads (`COPY.toolbar.run`); choosing a language refills it in
 * place. The page root calls `useWorkflowsLanguage()` and keys its tree on the result, so a language
 * switch redraws every part of the page at once; code outside React (the run announcer) calls
 * `selectLanguage` with the app's language before it writes.
 */

import { useI18n } from '@hermes/plugin-sdk'

import type { Problem } from './api'
import { ar } from './copy-ar'
import { de } from './copy-de'
import { en } from './copy-en'
import { es } from './copy-es'
import { fr } from './copy-fr'
import { ja } from './copy-ja'
import { ro, type WorkflowsCopy } from './copy-ro'
import { ru } from './copy-ru'
import { zh } from './copy-zh'
import { zhHant } from './copy-zh-hant'

export type { WorkflowsCopy } from './copy-ro'

/** Every language the app ships, plus Romanian for a Romanian language pack. */
export const BUNDLES: Record<string, WorkflowsCopy> = { ar, de, en, es, fr, ja, ro, ru, zh, 'zh-hant': zhHant }

/** What a workflow is called until it is named, in whatever language it was made. */
export const NEW_WORKFLOW_NAMES = new Set(Object.values(BUNDLES).map(bundle => bundle.newWorkflow))

/** Registered with `ctx.i18n`: asking the plugin translator for `language` names the bundle the app's
 *  language resolves to, for code that has no React hook to ask. */
export const LANGUAGE_KEYS = Object.fromEntries(Object.keys(BUNDLES).map(id => [id, { language: id }]))

export const COPY: WorkflowsCopy = structuredCopy(en)

function isSection(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** A copy whose sections are COPY's own objects, so filling them in place never touches a bundle. */
function structuredCopy<T>(bundle: T): T {
  return isSection(bundle)
    ? (Object.fromEntries(Object.entries(bundle).map(([key, value]) => [key, structuredCopy(value)])) as T)
    : bundle
}

/** Write ``bundle`` into ``target`` section by section: a part of the page that kept a section
 *  (`const texts = COPY.connect`) still reads the new language. */
function fill(target: Record<string, unknown>, bundle: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(bundle)) {
    const current = target[key]

    if (isSection(current) && isSection(value)) {
      fill(current, value)
    } else {
      target[key] = structuredCopy(value)
    }
  }
}

let current = 'en'

/** The bundle for a language id (`zh-hant` falls back to `zh`, then English). */
export function bundleFor(language: string): [string, WorkflowsCopy] {
  const id = language.toLowerCase()
  const base = id.split(/[-_]/)[0] ?? id

  if (BUNDLES[id]) {
    return [id, BUNDLES[id]]
  }

  return BUNDLES[base] ? [base, BUNDLES[base]] : ['en', en]
}

/** Make `COPY` speak ``language``; returns the bundle's id. */
export function selectLanguage(language: string): string {
  const [id, bundle] = bundleFor(language)

  if (id !== current) {
    fill(COPY as unknown as Record<string, unknown>, bundle as unknown as Record<string, unknown>)
    current = id
  }

  return id
}

/** A problem the server found, in the owner's language (its own words when the page has no text for it). */
export function problemText(problem: Problem): string {
  const say = problem.code ? COPY.problems[problem.code] : undefined

  return say ? say(problem.arg ?? '') : problem.message
}

/** The app's language, applied to `COPY` before the caller's children render. */
export function useWorkflowsLanguage(): string {
  const { locale } = useI18n()

  return selectLanguage(locale)
}
