/**
 * Studio's Home tab: what Studio is for in one line, the one action that starts a project, and the
 * four steps from an idea to a result — each a row that opens its tab, or, while its plugin is off,
 * says so and leads to the switch.
 */

import { Badge, Button, cn, Codicon, RowButton, useRoutePageAvailable } from '@hermes/plugin-sdk'

import { type StudioCopy, useStudioCopy } from './copy'
import { openPluginSettings, openTab } from './navigation'
import { STEPS, type StudioTab } from './tabs'

// The display face plugin pages set their page title in (Workflows, Portfolio).
const DISPLAY = 'font-[family-name:var(--dt-font-display)] font-normal'

type StepId = keyof StudioCopy['steps']

function StepRow({ copy, index, tab }: { copy: StudioCopy; index: number; tab: StudioTab }) {
  const available = useRoutePageAvailable(tab.route ?? '')
  const id = tab.id as StepId
  const open = () => (available ? openTab(tab.id) : openPluginSettings(tab.plugin ?? ''))

  return (
    <li>
      <RowButton
        className="group -mx-3 grid w-[calc(100%+1.5rem)] cursor-pointer grid-cols-[1.25rem_2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors duration-100 hover:bg-(--chrome-action-hover) focus-visible:outline-hidden focus-visible:ring-[0.1875rem] focus-visible:ring-ring/50"
        data-studio-step={tab.id}
        onClick={open}
      >
        <span className="text-[0.75rem] text-(--ui-text-tertiary) tabular-nums">{index + 1}</span>
        <span
          className={cn(
            'grid size-9 place-items-center rounded-lg bg-(--ui-bg-quaternary)',
            available ? 'text-(--ui-text-primary)' : 'text-(--ui-text-tertiary)'
          )}
        >
          <Codicon name={tab.icon} size="1rem" />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-2 text-[0.875rem] font-medium text-(--ui-text-primary)">
            <span className="truncate">{copy.steps[id].title}</span>
            {!available && <Badge variant="muted">{copy.off.badge}</Badge>}
          </span>
          <span className="truncate text-[0.75rem] text-(--ui-text-tertiary)">
            {available ? copy.steps[id].help : copy.off.title(copy.tools[id])}
          </span>
        </span>
        <span className="flex items-center gap-1 text-[0.75rem] text-(--ui-text-tertiary) transition-colors group-hover:text-(--ui-text-secondary)">
          {available ? copy.tabs[tab.id] : copy.off.turnOn}
          <Codicon name="chevron-right" size="0.75rem" />
        </span>
      </RowButton>
    </li>
  )
}

export function StudioHome() {
  const copy = useStudioCopy()

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-8 pt-16 pb-14">
        <header className="flex flex-col items-start gap-3">
          <h1 className={cn(DISPLAY, 'm-0 text-[2.125rem] leading-[1.05] text-(--ui-text-primary)')}>
            {copy.home.title}
          </h1>
          <p className="m-0 max-w-md text-[0.875rem] leading-relaxed text-(--ui-text-secondary)">{copy.home.lead}</p>
          <Button className="mt-2" onClick={() => openTab('idea')} size="lg">
            <Codicon name="lightbulb-sparkle" size="0.875rem" />
            {copy.home.start}
          </Button>
        </header>

        <ol aria-label={copy.home.stepsLabel} className="m-0 flex list-none flex-col gap-0.5 p-0">
          {STEPS.map((tab, index) => (
            <StepRow copy={copy} index={index} key={tab.id} tab={tab} />
          ))}
        </ol>

        <p className="m-0 flex items-center gap-2 text-[0.75rem] text-(--ui-text-tertiary)">
          <Codicon className="shrink-0" name="library" size="0.75rem" />
          {copy.home.libraryHint}
          <Button onClick={() => openTab('library')} size="inline" variant="link">
            {copy.home.openLibrary}
          </Button>
        </p>
      </div>
    </div>
  )
}
