/** The colour each state is drawn in. A theme that needs another shade for its ground sets the variable (kanban.css). */
export const TONE = {
  amber: 'var(--kanban-amber, #fbbf24)',
  blue: 'var(--kanban-blue, #60a5fa)',
  green: 'var(--kanban-green, #34d399)',
  orange: 'var(--kanban-orange, #fb923c)',
  red: 'var(--kanban-red, #f87171)',
  violet: 'var(--kanban-violet, #a78bfa)'
} as const

/** The soft ground a word or a glyph in that colour stands on. */
export const tint = (tone: string) => `color-mix(in srgb, ${tone} var(--kanban-tint, 14%), transparent)`
