/**
 * The blocks a project's Setup is made of (`project-setup.tsx` lays them out): Instructions, Files & sources, Website,
 * Skills, Connectors, Automations and Team. Each says in a line what it is for and has one way to add to it; the title
 * opens what it already holds.
 */

import { useStore } from '@nanostores/react'
import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useState } from 'react'
import { useNavigate } from 'react-router'

import { listMcpServers } from '@/api/mcp'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DisclosureCaret } from '@/components/ui/disclosure-caret'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { persistBoolean, storedBoolean } from '@/lib/storage'
import { useProMode } from '@/store/pro-mode'
import { $profiles } from '@/store/profile'

import { CAPABILITIES_ROUTE, CRON_ROUTE } from '../routes'

import { PROJECT } from './copy'
import { Instructions, Knowledge, KnowledgeRow, useKnowledge, useProjectNotes } from './project-editors'
import { INSTRUCTIONS_FILE } from './project-notes-model'
import { TriggerDialog, useProjectTriggers } from './project-triggers'
import { TeamSection } from './team-section'

const C = PROJECT.cards
const P = PROJECT.panel

export const CARD =
  'flex flex-col divide-y divide-(--ui-stroke-tertiary) overflow-hidden rounded-xl border border-(--ui-stroke-tertiary) bg-(--ui-bg-elevated) shadow-[inset_0_1px_0_var(--portal-raw-highlight-5,transparent),0_14px_34px_-22px_var(--portal-raw-shadow-50,transparent)]'

export const Block = ({ children }: { children: ReactNode }) => (
  <section className="relative flex flex-col items-start gap-1.5 overflow-hidden px-4 py-3.5">{children}</section>
)

function BlockTitle({ children, onClick }: { children: string; onClick?: () => void }) {
  return onClick ? (
    <button
      className="-mx-1 flex cursor-pointer items-center gap-1 rounded px-1 text-[0.875rem] font-medium text-foreground hover:bg-(--chrome-action-hover)"
      onClick={onClick}
      type="button"
    >
      {children}
      <Codicon className="text-(--ui-text-tertiary)" name="chevron-right" size="0.75rem" />
    </button>
  ) : (
    <h3 className="text-[0.875rem] font-medium text-foreground">{children}</h3>
  )
}

/** Whether a card's list is open: open until closed, and remembered for each kind of list. */
function useFold(id: string): [boolean, () => void] {
  const key = `hermes.desktop.project.fold.${id}`
  const [open, setOpen] = useState(() => storedBoolean(key, true))

  return [
    open,
    () => {
      persistBoolean(key, !open)
      setOpen(!open)
    }
  ]
}

/** The small arrow in a card's corner that closes or opens the list it holds. */
function FoldCaret({ onToggle, open, title }: { onToggle: () => void; open: boolean; title: string }) {
  const label = C.fold(title, open)

  return (
    <Tip label={label}>
      <button
        aria-expanded={open}
        aria-label={label}
        className="absolute top-3 right-3 grid size-6 cursor-pointer place-items-center rounded-md text-(--ui-text-tertiary) transition-colors hover:bg-(--chrome-action-hover) hover:text-foreground"
        onClick={onToggle}
        type="button"
      >
        <DisclosureCaret open={open} />
      </button>
    </Tip>
  )
}

export const Hint = ({ children }: { children: ReactNode }) => (
  <p className="max-w-[15.5rem] text-[0.75rem] leading-snug text-(--ui-text-tertiary)">{children}</p>
)

function AddButton({ label = C.add, onClick }: { label?: string; onClick: () => void }) {
  return (
    <Button className="mt-1" onClick={onClick} size="sm" variant="outline">
      <Codicon name="add" size="0.8rem" />
      {label}
    </Button>
  )
}

/** The small stacked tiles beside a card that has room for them: they only say what kind of thing it holds. */
function Art({ icon }: { icon: string }) {
  if (useProMode()) {
    return null
  }

  return (
    <span aria-hidden className="pointer-events-none absolute right-3 bottom-3 size-12">
      <span className="absolute top-0 left-0 size-9 -rotate-6 rounded-lg border border-(--ui-stroke-tertiary) bg-(--chrome-action-hover)" />
      <span className="absolute right-0 bottom-0 grid size-9 rotate-6 place-items-center rounded-lg border border-(--ui-stroke-tertiary) bg-(--ui-chat-surface-background) text-(--ui-text-quaternary)">
        <Codicon name={icon} size="1rem" />
      </span>
    </span>
  )
}

/** Where a project's instructions are kept, and how to save them: the folder's `.hermes.md`, or a Kanban project's
 *  brief. `text` is undefined while it loads; `missing` says why there is nowhere to keep them. */
export interface InstructionsSource {
  hint: string
  missing?: string
  note?: string
  save: (text: string) => Promise<void>
  text: string | undefined
}

/** The instructions kept in a project's folder, beside its knowledge (the same `.hermes.md`). */
export function useFolderInstructions(folder: null | string): InstructionsSource {
  const { notes, save } = useProjectNotes(folder)

  return {
    hint: P.instructionsHint,
    missing: folder ? undefined : PROJECT.noFolder,
    note: P.savedAs(INSTRUCTIONS_FILE),
    save: text => (notes ? save({ ...notes, instructions: text }) : Promise.resolve()),
    text: notes?.instructions
  }
}

export function InstructionsBlock({ source }: { source: InstructionsSource }) {
  const [open, setOpen] = useState(false)
  const text = source.text?.trim()

  return (
    <Block>
      <BlockTitle onClick={() => setOpen(true)}>{P.instructions}</BlockTitle>
      {text ? (
        <p className="line-clamp-2 text-[0.75rem] leading-snug text-(--ui-text-secondary)">{text}</p>
      ) : (
        <Hint>{C.instructionsHint}</Hint>
      )}
      {text ? (
        <Button className="mt-1" onClick={() => setOpen(true)} size="sm" variant="outline">
          {C.edit}
        </Button>
      ) : (
        <AddButton onClick={() => setOpen(true)} />
      )}
      <Dialog onOpenChange={setOpen} open={open}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{P.instructions}</DialogTitle>
          </DialogHeader>
          {source.missing ? (
            <p className="text-[0.8125rem] text-(--ui-text-tertiary)">{source.missing}</p>
          ) : source.text !== undefined ? (
            <>
              <p className="text-[0.75rem] leading-snug text-(--ui-text-tertiary)">{source.hint}</p>
              <Instructions onSave={source.save} value={source.text} />
              {source.note && <p className="text-[0.6875rem] text-(--ui-text-quaternary)">{source.note}</p>}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </Block>
  )
}

export function ConnectorsRow() {
  const navigate = useNavigate()
  const { data } = useQuery({ queryFn: listMcpServers, queryKey: ['project-page', 'connectors'], staleTime: 30_000 })
  const on = (data?.servers ?? []).filter(server => server.enabled).length
  const manage = () => navigate(`${CAPABILITIES_ROUTE}?tab=connectors`)

  return (
    <div className="px-2 py-2" data-connectors-row="">
      <div className="flex items-center gap-2 rounded-lg bg-(--chrome-action-hover) py-1 pr-1 pl-2.5">
        <Codicon className="text-(--ui-text-secondary)" name="plug" size="0.875rem" />
        <button
          className="min-w-0 flex-1 cursor-pointer truncate text-left text-[0.8125rem] font-medium text-foreground"
          onClick={manage}
          type="button"
        >
          {P.connectors}
          {on > 0 && <span className="ml-1.5 font-normal text-(--ui-text-tertiary)">{on}</span>}
        </button>
        <Button onClick={manage} size="sm" variant="ghost">
          <Codicon name="add" size="0.8rem" />
          {C.add}
        </Button>
      </div>
    </div>
  )
}

export function FilesBlock({ folder, onDraft }: { folder: string; onDraft: (draft: string) => void }) {
  const { notes, save } = useProjectNotes(folder)
  const { addFiles, progress, removeFile, write } = useKnowledge(folder, notes, save)
  const [listing, setListing] = useState<null | { adding: boolean }>(null)
  const [listOpen, toggleList] = useFold('files')
  const held = notes ? C.filesCount(notes.files.length, notes.knowledge.length) : ''

  return (
    <Block>
      <BlockTitle onClick={() => setListing({ adding: false })}>{C.filesTitle}</BlockTitle>
      <Hint>{C.filesHint}</Hint>
      {held && (
        <>
          <p className="text-[0.75rem] text-(--ui-text-secondary)">{held}</p>
          <FoldCaret onToggle={toggleList} open={listOpen} title={C.filesTitle} />
        </>
      )}
      {held && listOpen && notes && (
        <ul className="mt-1 flex max-h-64 w-full flex-col gap-1.5 overflow-y-auto">
          {notes.files.map(name => (
            <KnowledgeRow icon="file" key={`file:${name}`} label={name} onRemove={() => void removeFile(name)} />
          ))}
          {notes.knowledge.map((note, index) => (
            <KnowledgeRow
              icon="book"
              key={`${note.title}:${index}`}
              label={note.title}
              onRemove={() => void write({ knowledge: notes.knowledge.filter((_, at) => at !== index) })}
            />
          ))}
        </ul>
      )}
      {progress && (
        <p aria-live="polite" className="text-[0.75rem] text-(--ui-text-tertiary)">
          {P.adding(Math.min(progress.done + 1, progress.total), progress.total)}
        </p>
      )}
      <div className="mt-1 grid w-full grid-cols-2 gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button disabled={Boolean(progress)} size="sm" variant="outline">
              <Codicon name="cloud-upload" size="0.8rem" />
              {C.upload}
              <Codicon className="text-(--ui-text-tertiary)" name="chevron-down" size="0.7rem" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-36">
            <DropdownMenuItem onSelect={() => void addFiles()}>
              <Codicon name="file" size="0.875rem" />
              {C.uploadFiles}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setListing({ adding: true })}>
              <Codicon name="book" size="0.875rem" />
              {C.uploadNote}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button onClick={() => onDraft(C.searchWebDraft)} size="sm" variant="outline">
          <Codicon name="search" size="0.8rem" />
          {C.searchWeb}
        </Button>
      </div>
      <Dialog onOpenChange={open => !open && setListing(null)} open={listing !== null}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{C.filesTitle}</DialogTitle>
          </DialogHeader>
          <p className="text-[0.75rem] leading-snug text-(--ui-text-tertiary)">{P.knowledgeHint}</p>
          {notes && <Knowledge folder={folder} notes={notes} onSave={save} startAdding={listing?.adding} />}
        </DialogContent>
      </Dialog>
    </Block>
  )
}

export function SkillsBlock({ onDraft }: { onDraft: (draft: string) => void }) {
  const navigate = useNavigate()
  const browse = () => navigate(`${CAPABILITIES_ROUTE}?tab=skills`)

  return (
    <Block>
      <BlockTitle onClick={browse}>{C.skillsTitle}</BlockTitle>
      <Hint>{C.skillsHint}</Hint>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button className="mt-1" size="sm" variant="outline">
            <Codicon name="add" size="0.8rem" />
            {C.add}
            <Codicon className="text-(--ui-text-tertiary)" name="chevron-down" size="0.7rem" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-44">
          <DropdownMenuItem onSelect={browse}>
            <Codicon name="extensions" size="0.875rem" />
            {C.browseSkills}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onDraft(C.createSkillDraft)}>
            <Codicon name="edit" size="0.875rem" />
            {C.createSkill}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Art icon="extensions" />
    </Block>
  )
}

export function TriggerBlock({ folder }: { folder: string }) {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const jobs = useProjectTriggers(folder)
  const [listOpen, toggleList] = useFold('triggers')

  return (
    <Block>
      <BlockTitle onClick={() => navigate(CRON_ROUTE)}>{C.triggerTitle}</BlockTitle>
      <Hint>{C.triggerHint}</Hint>
      {jobs.length > 0 && <FoldCaret onToggle={toggleList} open={listOpen} title={C.triggerTitle} />}
      {jobs.length > 0 && listOpen && (
        <ul className="mt-1 flex max-h-64 w-full flex-col gap-1 overflow-y-auto">
          {jobs.map(job => (
            <li className="flex items-center gap-2 text-[0.75rem]" key={job.id}>
              <Codicon className="shrink-0 text-(--ui-text-tertiary)" name="clock" size="0.75rem" />
              <span className="min-w-0 flex-1 truncate text-foreground">{job.name || job.prompt}</span>
              <span className="shrink-0 text-(--ui-text-tertiary)">{job.schedule_display}</span>
            </li>
          ))}
        </ul>
      )}
      <AddButton onClick={() => setCreating(true)} />
      <TriggerDialog folder={folder} onClose={() => setCreating(false)} open={creating} />
    </Block>
  )
}

export function TeamBlock({ folder }: { folder: null | string }) {
  const hasAgents = useStore($profiles).some(profile => !profile.is_default)
  const [listOpen, toggleList] = useFold('team')

  return (
    <Block>
      <BlockTitle>{C.teamTitle}</BlockTitle>
      <Hint>{C.teamHint}</Hint>
      {hasAgents && <FoldCaret onToggle={toggleList} open={listOpen} title={C.teamTitle} />}
      <div className="mt-1 w-full">
        <TeamSection folder={folder} listOpen={listOpen} />
      </div>
    </Block>
  )
}

export function WebsiteBlock({ onDraft }: { onDraft: (draft: string) => void }) {
  return (
    <Block>
      <BlockTitle>{C.websiteTitle}</BlockTitle>
      <Hint>{C.websiteHint}</Hint>
      <AddButton onClick={() => onDraft(C.websiteDraft)} />
      <Art icon="browser" />
    </Block>
  )
}
