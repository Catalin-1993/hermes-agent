/**
 * Brain: the small button beside "Context" in the composer's model menu. It says where this profile's chats compact
 * by themselves ("Auto", "600k"), and opens the sizes to choose from.
 *
 * The choice is the profile's `compression.trigger_tokens` (null = Auto, the engine's own moment). Chats that are
 * already open follow it at their next message (agent/compaction_trigger.py).
 */

import { compactNumber } from '@hermes/shared'

import { hermesConfigCacheWriter, useHermesConfigRecord } from '@/app/hooks/use-config-record'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { saveHermesConfig } from '@/hermes'
import { useI18n } from '@/i18n'
import { notifyError } from '@/store/notifications'

export const CONTEXT_LIMITS = [200_000, 400_000, 600_000, 800_000, 1_000_000] as const

/** The engine keeps this share of the model's window for its answer (`_MIN_CTX_TRIGGER_RATIO`). */
const USABLE_WINDOW = 0.85

const AUTO = 'auto'
const OFF = 'off'

/** Where a chosen size really compacts on a model with this window (0 = not known yet). */
export const compactsAt = (tokens: number, windowTokens: number) =>
  windowTokens > 0 ? Math.min(tokens, Math.floor(windowTokens * USABLE_WINDOW)) : tokens

export interface ContextLimit {
  choose: (tokens: null | number) => void
  /** False when the profile turned automatic compacting off. */
  enabled: boolean
  ready: boolean
  /** The chosen size; null = Auto. */
  tokens: null | number
}

/** The active profile's limit, read from and saved to its config. */
export function useContextLimit(): ContextLimit {
  const failed = useI18n().t.composer.modelUsage.limit.failed
  const { data, writeScope } = useHermesConfigRecord()
  const compression = (data?.compression ?? {}) as Record<string, unknown>
  const tokens = Number(compression.trigger_tokens)

  const choose = (next: null | number) => {
    const writeCache = hermesConfigCacheWriter()
    const patch = { enabled: true, trigger_tokens: next }

    const paint = (values: Record<string, unknown>) =>
      writeCache(record =>
        record
          ? { ...record, compression: { ...((record.compression ?? {}) as Record<string, unknown>), ...values } }
          : record
      )

    paint(patch)
    saveHermesConfig({ compression: patch }, writeScope).catch(error => {
      paint({ enabled: compression.enabled, trigger_tokens: compression.trigger_tokens ?? null })
      notifyError(error, failed)
    })
  }

  return {
    choose,
    enabled: compression.enabled !== false,
    ready: data !== undefined,
    tokens: Number.isFinite(tokens) && tokens > 0 ? tokens : null
  }
}

/** Where the chosen size compacts on the context meter, in percent; nothing on Auto or before the window is known. */
export const limitMark = ({ tokens }: ContextLimit, windowTokens: number): number | undefined =>
  tokens && windowTokens ? (compactsAt(tokens, windowTokens) / windowTokens) * 100 : undefined

export function ContextLimitMenu({ limit, windowTokens }: { limit: ContextLimit; windowTokens: number }) {
  const { t } = useI18n()
  const copy = t.composer.modelUsage.limit

  if (!limit.ready) {
    return null
  }

  const { tokens } = limit
  const sizes = [...new Set([...CONTEXT_LIMITS, ...(tokens ? [tokens] : [])])].sort((a, b) => a - b)
  const label = !limit.enabled ? copy.off : tokens ? compactNumber(tokens) : copy.auto

  const note = !limit.enabled
    ? copy.offHint
    : tokens
      ? copy.note(compactNumber(compactsAt(tokens, windowTokens)))
      : copy.autoNote

  return (
    <DropdownMenu modal={false}>
      <Tip label={note}>
        <DropdownMenuTrigger asChild>
          <button
            aria-label={`${copy.title}: ${label}`}
            className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[0.6875rem] text-(--ui-text-tertiary) tabular-nums transition-colors hover:bg-(--chrome-action-hover) hover:text-foreground focus-visible:ring-1 focus-visible:ring-(--ui-text-tertiary) focus-visible:outline-none data-[state=open]:bg-(--chrome-action-hover) data-[state=open]:text-foreground"
            data-testid="context-limit"
            type="button"
          >
            {label}
            <Codicon name="chevron-down" size="0.625rem" />
          </button>
        </DropdownMenuTrigger>
      </Tip>
      <DropdownMenuContent align="start" className="w-56" data-testid="context-limit-menu">
        <DropdownMenuLabel>{copy.title}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          onValueChange={value => limit.choose(value === AUTO ? null : Number(value))}
          value={!limit.enabled ? OFF : tokens ? String(tokens) : AUTO}
        >
          <DropdownMenuRadioItem value={AUTO}>
            {copy.auto}
            <Hint>{copy.autoHint}</Hint>
          </DropdownMenuRadioItem>
          {sizes.map(size => (
            <LimitRow key={size} size={size} windowTokens={windowTokens} />
          ))}
        </DropdownMenuRadioGroup>
        <p className="px-2 pt-1.5 pb-1 text-[0.6875rem] leading-snug text-(--ui-text-tertiary)">{note}</p>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** One size: unavailable when the model's window is smaller, with the real figure when it compacts a little earlier. */
function LimitRow({ size, windowTokens }: { size: number; windowTokens: number }) {
  const copy = useI18n().t.composer.modelUsage.limit
  const tooBig = windowTokens > 0 && size > windowTokens
  const real = compactsAt(size, windowTokens)

  return (
    <DropdownMenuRadioItem disabled={tooBig} value={String(size)}>
      <span className="tabular-nums">{compactNumber(size)}</span>
      {tooBig ? (
        <Hint>{copy.exceedsModel(compactNumber(windowTokens))}</Hint>
      ) : real < size ? (
        <Hint>~{compactNumber(real)}</Hint>
      ) : null}
    </DropdownMenuRadioItem>
  )
}

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="text-[0.6875rem] text-(--ui-text-tertiary) tabular-nums">{children}</span>
}
