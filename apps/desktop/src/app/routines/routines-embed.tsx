import { createContext, type ReactNode, Suspense, useContext } from 'react'

import type { CronJob } from '@/hermes'
import { lazyView } from '@/lib/lazy-view'

import type { RoutineStatus } from './routine-model'

// Routines inside a page that gathers more than routines (the Automations page): the same data, sheet,
// detail and Delete with Undo as the Routines page, handed over as a list the page draws its own way.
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
  rename: (name: string) => void
  status: RoutineStatus
  statusLabel: string
}

export interface RoutinesWorkspaceValue {
  /** Start a new routine: the create sheet, with its templates. */
  create: () => void
  /** The routines have not been read yet. */
  loading: boolean
  /** The routine on the page's stage; null when the page shows something of its own. */
  shown: null | RoutineEntry
  /** Every routine, problems first. */
  routines: RoutineEntry[]
  /** Take the open routine off the stage. */
  close: () => void
  /** A routine across the page: its controls, what it does and when, and its run history. */
  stage: (routine: RoutineEntry) => ReactNode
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

/** Holds the routines for the page inside it, and the one create/edit sheet. */
export function RoutinesWorkspace(props: RoutinesWorkspaceProps) {
  return (
    <Suspense fallback={null}>
      <Workspace {...props} />
    </Suspense>
  )
}
