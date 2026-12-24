import './memory-card.css'

import type * as React from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'

import type { AtlasMode } from '@/app/library/home/atlas-data'
import { useI18n } from '@/i18n'

/* The memory's shared look: a line glyph per kind of memory and the glass card that names a record
   under the pointer. The empty chat's orbits and the Library's graph both draw with it, so a kind
   reads the same wherever it shows. */

/** Each kind's glyph as one path, in a −5…5 box: a person, a globe, a clock, an eye. Drawn as SVG and on canvas. */
export const MEMORY_GLYPHS: Record<AtlasMode, string> = {
  entities: 'M 1.7 -1.7 A 1.7 1.7 0 1 1 -1.7 -1.7 A 1.7 1.7 0 1 1 1.7 -1.7 Z M -3.1 3.4 A 3.1 2.9 0 0 1 3.1 3.4',
  experience: 'M 3.6 0 A 3.6 3.6 0 1 1 -3.6 0 A 3.6 3.6 0 1 1 3.6 0 Z M 0 -2 V 0 L 1.6 1.1',
  observation: 'M -4 0 Q 0 -3.6 4 0 Q 0 3.6 -4 0 Z M 1.2 0 A 1.2 1.2 0 1 1 -1.2 0 A 1.2 1.2 0 1 1 1.2 0 Z',
  world:
    'M 3.6 0 A 3.6 3.6 0 1 1 -3.6 0 A 3.6 3.6 0 1 1 3.6 0 Z M 1.5 0 A 1.5 3.6 0 1 1 -1.5 0 A 1.5 3.6 0 1 1 1.5 0 Z M -3.6 0 H 3.6'
}

/** The glyph inside an SVG already in place (its own −5…5 units). */
export function GlyphPath({ mode }: { mode: AtlasMode }) {
  return <path className="memory-glyph" d={MEMORY_GLYPHS[mode]} />
}

/** The glyph as a small inline icon, in the current text colour. */
export function MemoryGlyph({ mode, size = '0.75rem' }: { mode: AtlasMode; size?: string }) {
  return (
    <svg aria-hidden height={size} viewBox="-5.5 -5.5 11 11" width={size}>
      <GlyphPath mode={mode} />
    </svg>
  )
}

const CARD_WIDTH = 288
const CARD_GAP = 14

interface MemoryCardProps {
  /** What the card stands beside, in viewport pixels. */
  anchor: { bottom: number; left: number; right: number; top: number }
  children: React.ReactNode
  kind: AtlasMode
  /** Another colour than the kind's: the graph's records wear their theme's. */
  tint?: string
}

/** The glass card beside a hovered memory: the kind in its colour, then whatever the body says. */
export function MemoryCard({ anchor, children, kind, tint }: MemoryCardProps) {
  const copy = useI18n().t.library.home
  const right = anchor.right + CARD_GAP
  const left = right + CARD_WIDTH > window.innerWidth - 12 ? anchor.left - CARD_GAP - CARD_WIDTH : right
  const middle = (anchor.top + anchor.bottom) / 2
  const top = Math.max(12, Math.min(middle - 40, window.innerHeight - 220))

  return createPortal(
    <div
      className="memory-card"
      data-memory-kind={kind}
      style={{ '--memory-tint': tint, left: Math.max(12, left), top, width: CARD_WIDTH } as CSSProperties}
    >
      <div className="memory-card-eyebrow">
        <MemoryGlyph mode={kind} />
        {copy.modes[kind]}
      </div>
      {children}
    </div>,
    document.body
  )
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) {
    return ''
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
}

interface MemoryRecordProps {
  date?: string | null
  kind: AtlasMode
  label: string
  /** How strong it is among the ones drawn with it, 0–1. */
  strength: number
  text?: string
  weight: number
}

/** One record: its name, its words, when it was remembered and how connected it is. */
export function MemoryRecord({ date, kind, label, strength, text, weight }: MemoryRecordProps) {
  const { locale, t } = useI18n()
  const copy = t.library.home
  const remembered = formatDate(date, locale)
  // Fact texts carry " | When: … | Involving: …" tails; the card keeps to the fact itself.
  const body = text?.split(' | ')[0].trim()

  return (
    <>
      <div className="memory-card-title">{label}</div>
      {body && body !== label && <p className="memory-card-text">{body}</p>}
      <div className="memory-card-rows">
        {remembered && (
          <div>
            <span>{copy.detail.remembered}</span>
            <span>{remembered}</span>
          </div>
        )}
        <div>
          <span>{kind === 'entities' ? copy.mentions(weight) : copy.links(weight)}</span>
          <span
            className="memory-card-meter"
            style={{ '--memory-card-meter': Math.max(0.06, Math.min(1, strength)) } as CSSProperties}
          />
        </div>
      </div>
    </>
  )
}

/** A kind as a whole: how many, and its strongest few. */
export function MemorySummary({ chips, kind, total }: { chips: string[]; kind: AtlasMode; total: number }) {
  const { locale, t } = useI18n()
  const copy = t.library.home

  return (
    <>
      <div className="memory-card-figure">
        <span>{total.toLocaleString(locale)}</span>
        <span>{kind === 'entities' ? copy.counts.entities : copy.counts.memories}</span>
      </div>
      <div className="memory-card-chips">
        {chips.map(chip => (
          <span key={chip}>{chip}</span>
        ))}
      </div>
    </>
  )
}
