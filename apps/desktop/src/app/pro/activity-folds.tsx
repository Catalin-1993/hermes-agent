/**
 * Brain (Pro Mode): which sections of the classic shell's Brain panel (pro-panel.tsx) are folded to their title. Kept on
 * this machine across launches.
 */

import { useStore } from '@nanostores/react'
import type { ReactNode } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { persistentAtom } from '@/lib/persisted'
import { cn } from '@/lib/utils'

/** Every section that folds. */
export type ActivityFoldId = 'browser' | 'doing' | 'screen' | 'steps' | 'using' | 'where'

const $folds = persistentAtom<Partial<Record<ActivityFoldId, boolean>>>('hermes.desktop.activity-folds.v1', {})

export function useActivityFold(id: ActivityFoldId): [boolean, () => void] {
  const folded = Boolean(useStore($folds)[id])

  return [folded, () => $folds.set({ ...$folds.get(), [id]: !folded })]
}

/** The chevron that folds a section: pointing down while open, right while folded. */
export function FoldChevron({ folded }: { folded: boolean }) {
  return (
    <Codicon
      className={cn('shrink-0 text-(--ui-text-tertiary) transition-transform duration-200', folded && '-rotate-90')}
      name="chevron-down"
      size="1.125rem"
    />
  )
}

/** A section's title as the button that folds it. */
export function FoldTitle({ folded, label, onToggle }: { folded: boolean; label: ReactNode; onToggle: () => void }) {
  return (
    <button
      aria-expanded={!folded}
      className="flex max-w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-md py-0.5 text-foreground"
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
