/**
 * Brain (Pro Mode): which sections of the side panel's Activity tab are folded to their title. Kept on this machine
 * across launches; one button at the top folds or opens them all.
 */

import { useStore } from '@nanostores/react'
import type { ReactNode } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { useI18n } from '@/i18n'
import { persistentAtom } from '@/lib/persisted'
import { cn } from '@/lib/utils'
import { useProMode } from '@/store/pro-mode'

/** Every foldable section of the Activity tab, top to bottom. */
export const ACTIVITY_FOLDS = [
  'screen',
  'where',
  'steps',
  'outputs',
  'environment',
  'browser',
  'doing',
  'using',
  'routines'
] as const

export type ActivityFoldId = (typeof ACTIVITY_FOLDS)[number]

const $folds = persistentAtom<Partial<Record<ActivityFoldId, boolean>>>('hermes.desktop.activity-folds.v1', {})

export function useActivityFold(id: ActivityFoldId): [boolean, () => void] {
  const folded = Boolean(useStore($folds)[id])

  return [folded, () => $folds.set({ ...$folds.get(), [id]: !folded })]
}

/** The chevron that folds a section: pointing down while open, right while folded. */
export function FoldChevron({ folded }: { folded: boolean }) {
  return (
    <Codicon
      className={cn('shrink-0 transition-transform duration-200', folded && '-rotate-90')}
      name="chevron-down"
      size="0.75rem"
    />
  )
}

/** A section's title as the button that folds it. */
export function FoldTitle({ folded, label, onToggle }: { folded: boolean; label: ReactNode; onToggle: () => void }) {
  return (
    <button
      aria-expanded={!folded}
      className="-mx-1 flex min-w-0 cursor-pointer items-center gap-1 rounded-md px-1 py-0.5 tracking-[inherit] uppercase transition-colors hover:text-foreground"
      onClick={onToggle}
      type="button"
    >
      <FoldChevron folded={folded} />
      <span className="truncate">{label}</span>
    </button>
  )
}

/** The section's body, sliding shut instead of vanishing. */
export function FoldBody({
  children,
  className,
  folded
}: {
  children: ReactNode
  className?: string
  folded: boolean
}) {
  return (
    <div
      aria-hidden={folded || undefined}
      className="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
      inert={folded || undefined}
      style={{ gridTemplateRows: folded ? '0fr' : '1fr', opacity: folded ? 0 : 1 }}
    >
      <div className="min-h-0 overflow-hidden">
        <div className={className}>{children}</div>
      </div>
    </div>
  )
}

/** Fold every section to its title, or open them all again. */
export function FoldAllButton() {
  const { t } = useI18n()
  const folds = useStore($folds)
  const allFolded = ACTIVITY_FOLDS.every(id => folds[id])
  const label = allFolded ? t.pro.folds.openAll : t.pro.folds.foldAll

  const toggle = () => $folds.set(Object.fromEntries(ACTIVITY_FOLDS.map(id => [id, !allFolded])))

  return (
    <div className="flex justify-end">
      <button
        className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[0.6875rem] text-(--ui-text-tertiary) transition-colors hover:bg-(--chrome-action-hover) hover:text-foreground"
        onClick={toggle}
        type="button"
      >
        <Codicon name={allFolded ? 'unfold' : 'fold'} size="0.75rem" />
        {label}
      </button>
    </div>
  )
}

/** For a section the community draws (Outputs, Routines): the chevron that folds it, in Pro Mode only. */
export function ProFoldToggle({ id }: { id: ActivityFoldId }) {
  const { t } = useI18n()
  const [folded, toggle] = useActivityFold(id)

  if (!useProMode()) {
    return null
  }

  return (
    <button
      aria-expanded={!folded}
      aria-label={folded ? t.pro.folds.open : t.pro.folds.fold}
      className="-ml-1 grid size-5 shrink-0 cursor-pointer place-items-center rounded-md text-(--ui-text-tertiary) transition-colors hover:text-foreground"
      onClick={toggle}
      type="button"
    >
      <FoldChevron folded={folded} />
    </button>
  )
}

/** For a section the community draws: its body, folding in Pro Mode and as it ships otherwise. */
export function ProFoldBody({ children, id }: { children: ReactNode; id: ActivityFoldId }) {
  const [folded] = useActivityFold(id)

  return useProMode() ? (
    <FoldBody className="flex flex-col gap-2" folded={folded}>
      {children}
    </FoldBody>
  ) : (
    <>{children}</>
  )
}
