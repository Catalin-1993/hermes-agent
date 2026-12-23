/**
 * A project's panel, the same whether the project runs on Kanban or not: two tabs, Overview (what is going on) and
 * Setup (what the agents know and can use there). Setup is three cards — Files & memory, Abilities, How it runs — built
 * from the project's blocks (`project-cards.tsx`). A plain project fills them from its folder; the Kanban project
 * panel passes its own brief, task files and pages through the slots (plugins/kanban/panel-setup.tsx).
 */

import { useStore } from '@nanostores/react'
import type { ReactNode } from 'react'

import { FoldBody, FoldChevron } from '@/app/pro/activity-folds'
import { PaneBlock } from '@/app/pro/pane-page'
import { Codicon } from '@/components/ui/codicon'
import { persistentAtom } from '@/lib/persisted'
import { cn } from '@/lib/utils'
import { useProMode } from '@/store/pro-mode'

import { PROJECT } from './copy'
import {
  Block,
  CARD,
  ConnectorsRow,
  FilesBlock,
  Hint,
  InstructionsBlock,
  type InstructionsSource,
  SkillsBlock,
  TeamBlock,
  TriggerBlock,
  useFolderInstructions,
  WebsiteBlock
} from './project-cards'

export type { InstructionsSource } from './project-cards'

const S = PROJECT.setup

export type ProjectPanelTab = 'overview' | 'setup'

const TABS: ProjectPanelTab[] = ['overview', 'setup']

const TAB_ICON: Record<ProjectPanelTab, string> = { overview: 'dashboard', setup: 'settings' }

/** The panel's two tabs as one segmented switch, each with its icon: the open one raised on the track. */
export function ProjectPanelTabs({
  onChange,
  trailing,
  value
}: {
  onChange: (tab: ProjectPanelTab) => void
  /** A compact action at the row's end (Kanban's Board). */
  trailing?: ReactNode
  value: ProjectPanelTab
}) {
  return (
    <div
      className="flex h-11 shrink-0 items-center gap-2 border-b border-(--ui-stroke-tertiary) px-3"
      data-project-panel-tabs=""
    >
      <div
        aria-label={S.tabsLabel}
        className="inline-flex items-center gap-0.5 rounded-lg bg-(--ui-bg-tertiary) p-0.5"
        data-dot-tabs=""
        role="tablist"
      >
        {TABS.map(tab => (
          <button
            aria-selected={value === tab}
            className={cn(
              'flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors',
              value === tab
                ? 'bg-(--ui-bg-elevated) text-foreground shadow-sm'
                : 'text-(--ui-text-tertiary) hover:text-(--ui-text-secondary)'
            )}
            key={tab}
            onClick={() => onChange(tab)}
            role="tab"
            type="button"
          >
            <Codicon name={TAB_ICON[tab]} size="0.8rem" />
            {S.tabs[tab]}
          </button>
        ))}
      </div>
      {trailing && <div className="ml-auto flex items-center">{trailing}</div>}
    </div>
  )
}

/** One line in a Setup card that opens a page: what it is, how much it holds, an arrow. */
export function ProjectSetupRow({
  icon,
  label,
  onClick,
  value
}: {
  icon: string
  label: string
  onClick: () => void
  value?: ReactNode
}) {
  return (
    <button
      className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-(--chrome-action-hover)"
      onClick={onClick}
      type="button"
    >
      <span
        className="grid size-6 shrink-0 place-items-center rounded-md bg-(--ui-bg-quaternary) text-(--ui-text-secondary)"
        data-row-icon=""
      >
        <Codicon name={icon} size="0.8rem" />
      </span>
      <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-foreground">{label}</span>
      {value !== undefined && (
        <span
          className="shrink-0 rounded-md bg-(--ui-bg-quaternary) px-1.5 py-0.5 text-[0.6875rem] text-(--ui-text-secondary) tabular-nums"
          data-row-value=""
        >
          {value}
        </span>
      )}
      <Codicon className="shrink-0 text-(--ui-text-quaternary)" name="chevron-right" size="0.75rem" />
    </button>
  )
}

/** Which Setup sections are folded to their title, kept on this machine across launches. */
const $setupFolds = persistentAtom<Partial<Record<SectionId, boolean>>>('hermes.desktop.project-setup-folds.v1', {})

type SectionId = 'abilities' | 'files' | 'runs'

/** One of Setup's cards under its title, which folds it away as Activity's sections do. */
function Section({ children, id }: { children: ReactNode; id: SectionId }) {
  const folded = Boolean(useStore($setupFolds)[id])
  const toggle = () => $setupFolds.set({ ...$setupFolds.get(), [id]: !folded })

  const card = (
    <div className={CARD} data-project-card="">
      {children}
    </div>
  )

  if (useProMode()) {
    return (
      <PaneBlock fold={{ open: !folded, toggle }} title={S[id]}>
        {card}
      </PaneBlock>
    )
  }

  return (
    <section className="mt-2 flex flex-col first:mt-0">
      {/* The same measures as the Overview tab's titles, so the two tabs' names stand in one column. */}
      <h3 className="brain-section-title flex h-6 items-center px-0.5 text-[0.625rem] font-semibold tracking-[0.12em] text-(--ui-text-tertiary) uppercase">
        <button
          aria-expanded={!folded}
          className="-ml-1 flex min-w-0 cursor-pointer items-center gap-1.5 rounded tracking-[inherit] uppercase transition-colors hover:text-foreground"
          onClick={toggle}
          type="button"
        >
          <span className="grid size-5 shrink-0 place-items-center">
            <FoldChevron folded={folded} />
          </span>
          <span className="truncate">{S[id]}</span>
        </button>
      </h3>
      <FoldBody className="pt-1.5" folded={folded}>
        {card}
      </FoldBody>
    </section>
  )
}

export interface ProjectSetupProps {
  /** Replaces the folder's Automations block (Kanban: its own Automations page). */
  automations?: ReactNode
  /** More lines under Files & sources (Kanban: the files on its tasks, the Lead's memory). */
  filesExtra?: ReactNode
  /** The folder the project keeps its files in; without one, only what the slots bring. */
  folder: null | string
  /** Where the instructions are kept, when not in the folder's `.hermes.md` (Kanban: the project brief). */
  instructions?: InstructionsSource
  /** Puts a started request in the chat's composer, for the "with Brain" actions. */
  onDraft: (draft: string) => void
  /** How it runs; the folder's Team when left out (Kanban: Team, Rules, Goals, Settings). */
  runs?: ReactNode
}

export function ProjectSetup({ automations, filesExtra, folder, instructions, onDraft, runs }: ProjectSetupProps) {
  const own = useFolderInstructions(instructions ? null : folder)

  return (
    <div className="flex flex-col gap-1.5" data-project-setup="">
      <Section id="files">
        <InstructionsBlock source={instructions ?? own} />
        {folder ? (
          <FilesBlock folder={folder} onDraft={onDraft} />
        ) : (
          !filesExtra && (
            <Block>
              <Hint>{PROJECT.noFolder}</Hint>
            </Block>
          )
        )}
        {filesExtra}
        <WebsiteBlock onDraft={onDraft} />
      </Section>
      <Section id="abilities">
        <SkillsBlock onDraft={onDraft} />
        <ConnectorsRow />
        {automations ?? (folder && <TriggerBlock folder={folder} />)}
      </Section>
      <Section id="runs">{runs ?? <TeamBlock folder={folder} />}</Section>
    </div>
  )
}
