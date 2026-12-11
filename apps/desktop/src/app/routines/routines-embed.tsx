import { createContext, type ReactNode, Suspense, useContext } from 'react'

import type { CronJob } from '@/hermes'
import { lazyView } from '@/lib/lazy-view'

import type { RoutineStatus } from './routine-model'

// Routines inside a page that gathers more than routines (the Automations page): the same data, fields,
// run controls and Delete with Undo as the Routines page, handed over as a list and the parts of an
// editor, which the page lays out its own way: nothing here covers it.
// This module is what such a page imports; the routines themselves are a chunk of their own.

/** One thing a routine's menu offers, in the app's language. */
export interface RoutineEntryAction {
  danger?: boolean
  disabled?: boolean
  icon: string
  id: 'delete' | 'edit' | 'run' | 'stop' | 'toggle'
  label: string
  run: () => void
}

/** A routine as a list row needs it. */
export interface RoutineEntry {
  actions: RoutineEntryAction[]
  /** How often it runs, in words. */
  frequency: string
  key: string
  /** Its last run, in ms; null before the first. */
  lastRunAt: null | number
  name: string
  open: () => void
  status: RoutineStatus
  statusLabel: string
}

/** One of the three things a routine is: when it runs, what the agent does, where the results go. */
export interface RoutineStep {
  /** A line or two under the title: the next run, the instruction, the places results are sent to. */
  detail: string
  id: 'results' | 'task' | 'when'
  /** It still has to be filled in before the routine can run. */
  missing: boolean
  title: string
}

/** A routine as it is asked for in words (a chat bar): the whole of it, whether it is new or a change. */
export interface RoutineRequest {
  /** The agent's profile; '' = the page's own choice. An open routine keeps its agent. */
  agent: string
  conversation: 'new' | 'same'
  /** Where results are sent: ids of `places()`. */
  deliver: string[]
  name: string
  /** A five-field cron line, "every 2h", or a local "YYYY-MM-DDTHH:MM" for once. */
  schedule: string
  task: string
}

/** A routine being set up or changed, in parts. The sections are fields only, sized for a side panel; the
 *  page gives them their titles and their place. */
export interface RoutineEditorView {
  /** Make what is asked for: a new routine is created, an open one changed and saved. Its name, once done. */
  apply: (request: RoutineRequest) => Promise<string>
  /** Not made yet: it is created from `footer`, and has no runs. */
  creating: boolean
  /** Save what is still waiting (an open routine saves itself shortly after each change); false when it could not. */
  flush: () => Promise<boolean>
  /** Create and Cancel for a new routine; null for an open one. */
  footer: ReactNode
  name: string
  /** What went wrong with its last run, with Retry; renders nothing when all is well. */
  problem: ReactNode
  rename: (name: string) => void
  /** The form as it stands, for something that changes it in words. */
  request: RoutineRequest
  /** Its run history; null for a new one. */
  runs: ReactNode
  saveState: 'failed' | 'idle' | 'saved' | 'saving'
  sections: Record<'about' | 'advanced' | RoutineStep['id'], ReactNode>
  /** Other ways to start a new routine than filling in the fields: a template, or a chat. */
  starters: { active: boolean; icon: string; id: string; label: string; run: () => void }[]
  status: ReactNode
  steps: RoutineStep[]
  /** The template list while one is being picked: it takes the sections' place. */
  templates: ReactNode
}

export interface RoutinesWorkspaceValue {
  /** Create a routine that was asked for and open it. Its name, once it is made. */
  add: (request: RoutineRequest) => Promise<string>
  /** Start a new routine: `creating` turns on and `editor` shows it, blank. */
  create: () => void
  /** A new routine is being set up. */
  creating: boolean
  /** The routines have not been read yet. */
  loading: boolean
  /** Where the routines of an agent ('' = the page's own) can send their results. */
  places: (agent: string) => Promise<{ id: string; name: string }[]>
  /** The open routine; null when the page shows something of its own. */
  shown: null | RoutineEntry
  /** Every routine, problems first. */
  routines: RoutineEntry[]
  /** Take the open (or new) routine off the page. */
  close: () => void
  /** Edit `routine`, or a new one for null: the page draws the view it is given. */
  editor: (routine: null | RoutineEntry, render: (view: RoutineEditorView) => ReactNode) => ReactNode
  /** "<name> deleted." with Undo, for wherever the page has room; nothing while no delete is held. */
  deletedNotice: ReactNode
}

export const RoutinesWorkspaceContext = createContext<null | RoutinesWorkspaceValue>(null)

export function useRoutinesWorkspace(): RoutinesWorkspaceValue {
  const value = useContext(RoutinesWorkspaceContext)

  if (!value) {
    throw new Error('useRoutinesWorkspace: rendered outside <RoutinesWorkspace>')
  }

  return value
}

export interface RoutinesWorkspaceProps {
  children: ReactNode
  /** Scheduled jobs the page shows as something else (a workflow's own schedule): not listed as routines. */
  hides?: (job: CronJob) => boolean
}

const Workspace = lazyView(async () => (await import('./routines-workspace')).RoutinesWorkspace)

/** Holds the routines for the page inside it. */
export function RoutinesWorkspace(props: RoutinesWorkspaceProps) {
  return (
    <Suspense fallback={null}>
      <Workspace {...props} />
    </Suspense>
  )
}
