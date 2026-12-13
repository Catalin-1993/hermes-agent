/** "Saving… / Saved / Not saved" beside the open automation's name. */

import { cn, Codicon } from '@hermes/plugin-sdk'

import { COPY } from './copy'
import type { SaveState } from './editor-state'

export function SaveBadge({ state }: { state: SaveState }) {
  if (state === 'idle') {
    return null
  }

  const view = {
    failed: { icon: 'warning', text: COPY.toolbar.saveFailed, tone: 'text-(--ui-red)' },
    saved: { icon: 'check', text: COPY.toolbar.saved, tone: 'text-(--ui-text-tertiary)' },
    saving: { icon: 'sync', text: COPY.toolbar.saving, tone: 'text-(--ui-text-tertiary)' }
  }[state]

  return (
    <span
      className={cn('flex shrink-0 items-center gap-1 text-[0.71875rem]', view.tone, state === 'saved' && 'wf-saved')}
      title={view.text}
    >
      <Codicon name={view.icon} size="0.75rem" spinning={state === 'saving'} />
      <span className="wf-compact-hide">{view.text}</span>
    </span>
  )
}
