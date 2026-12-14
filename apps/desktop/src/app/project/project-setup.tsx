/**
 * A project's panel, the same whether the project runs on Kanban or not: two tabs, Overview (what is going on) and
 * Setup (what the agents know and can use there). Setup is three cards — Files & memory, Abilities, How it runs — built
 * from the project's blocks (`project-cards.tsx`). A plain project fills them from its folder; the Kanban project
 * panel passes its own brief, task files and pages through the slots (plugins/kanban/panel-setup.tsx).
 */

import type { ReactNode } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { cn } from '@/lib/utils'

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

/** The panel's two tabs, flat like the Library's: the open one in full ink over a hairline. */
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
      className="flex h-9 shrink-0 items-center gap-2 border-b border-(--ui-stroke-tertiary) px-3"
      data-project-panel-tabs=""
    >
      <div aria-label={S.tabsLabel} className="flex h-full items-stretch gap-4" role="tablist">
        {TABS.map(tab => (
          <button
            aria-selected={value === tab}
            className={cn(
              'relative cursor-pointer text-xs font-medium transition-colors',
              value === tab ? 'text-foreground' : 'text-(--ui-text-tertiary) hover:text-(--ui-text-secondary)'
            )}
            key={tab}
            onClick={() => onChange(tab)}
            role="tab"
            type="button"
          >
            {S.tabs[tab]}
            {value === tab && <span aria-hidden className="absolute inset-x-0 -bottom-px h-px bg-foreground" />}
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
      className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-(--chrome-action-hover)"
      onClick={onClick}
      type="button"
    >
      <Codicon className="shrink-0 text-(--ui-text-tertiary)" name={icon} size="0.875rem" />
      <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-foreground">{label}</span>
      {value !== undefined && <span className="shrink-0 text-xs text-(--ui-text-tertiary)">{value}</span>}
      <Codicon className="shrink-0 text-(--ui-text-quaternary)" name="chevron-right" size="0.75rem" />
    </button>
  )
}

const SectionTitle = ({ children }: { children: string }) => (
  <h3 className="mt-2 flex h-5 items-center px-0.5 text-[0.6875rem] font-semibold tracking-[0.06em] text-(--ui-text-tertiary) uppercase first:mt-0">
    {children}
  </h3>
)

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
      <SectionTitle>{S.files}</SectionTitle>
      <div className={CARD}>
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
      </div>
      <SectionTitle>{S.abilities}</SectionTitle>
      <div className={CARD}>
        <SkillsBlock onDraft={onDraft} />
        <ConnectorsRow />
        {automations ?? (folder && <TriggerBlock folder={folder} />)}
      </div>
      <SectionTitle>{S.runs}</SectionTitle>
      <div className={CARD}>{runs ?? <TeamBlock folder={folder} />}</div>
    </div>
  )
}
