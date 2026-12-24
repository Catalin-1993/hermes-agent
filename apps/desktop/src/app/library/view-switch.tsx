import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'

import { type LibraryViewPrefs, setLibraryViewPrefs } from './library-prefs'

const VIEWS = [
  { icon: 'list-flat', id: 'list' },
  { icon: 'layout', id: 'grid' },
  { icon: 'graph-scatter', id: 'graph' }
] as const

interface ViewSwitchProps {
  /** Show the agent's memory as its graph. */
  onGraph?: () => void
  /** Show the items again, in the view just picked. */
  onItems?: () => void
  view: 'graph' | LibraryViewPrefs['view']
}

/** How the Library looks, always in sight and one press away: its items as a list or a grid, or the agent's
 *  memory as a graph. */
export function ViewSwitch({ onGraph, onItems, view }: ViewSwitchProps) {
  const copy = useI18n().t.library

  const pick = (next: ViewSwitchProps['view']) => {
    if (next === 'graph') {
      onGraph?.()

      return
    }

    setLibraryViewPrefs({ view: next })
    onItems?.()
  }

  return (
    <div
      aria-label={copy.workspace.viewOptions}
      className="flex items-center gap-0.5 rounded-lg bg-(--ui-bg-tertiary) p-0.5"
      role="group"
    >
      {VIEWS.map(({ icon, id }) => (
        <Tip key={id} label={copy.view[id]}>
          <Button
            aria-label={copy.view[id]}
            aria-pressed={view === id}
            className="aria-pressed:bg-(--ui-bg-editor) aria-pressed:text-(--ui-text-primary) aria-pressed:shadow-sm"
            onClick={() => pick(id)}
            size="icon-xs"
            variant="ghost"
          >
            <Codicon name={icon} size="0.875rem" />
          </Button>
        </Tip>
      ))}
    </div>
  )
}
