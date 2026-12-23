/** The slice of the kanban REST contract the board renders. The backend
 *  (`plugins/kanban/dashboard/plugin_api.py`) returns much more per task; we
 *  type only what the UI reads so a schema addition never breaks the build. */

import { TONE } from './tones'

/** One card. `status` is the column id (see COLUMN_META). */
export interface KanbanTask {
  id: string
  title: string
  body?: null | string
  status: string
  assignee?: null | string
  priority?: number
  tenant?: null | string
  created_at?: number
  latest_summary?: null | string
  comment_count?: number
  link_counts?: { parents: number; children: number }
  /** N-of-M child completion, or null when the task has no children. */
  progress?: null | { done: number; total: number }
  /** Compact diagnostics rollup — present only when a card has warnings. */
  warnings?: null | { count: number; highest_severity?: null | string }
  /** Worker liveness (present on running cards) — drives the arc + run clock. */
  started_at?: null | number
  /** Start of the CURRENT run row; null/absent when the task has no active
   *  run (or the backend predates it) — the clock falls back to started_at. */
  current_run_started_at?: null | number
  worker_pid?: null | number
  last_heartbeat_at?: null | number
  /** Typed block reason set by the backend on kanban_block (one of
   *  VALID_BLOCK_KINDS — `dependency`, `needs_input`, `capability`,
   *  `transient`; null for legacy/un-typed blocks). Kept across unblock, so
   *  render it as CURRENT only while status is `blocked`. */
  block_kind?: null | string
  /** Unblock-loop counter — how many times this task re-blocked for the same
   *  reason after a human unblock. 0/absent on legacy payloads. */
  block_recurrences?: number
}

export interface KanbanColumn {
  name: string
  tasks: KanbanTask[]
}

export interface KanbanBoard {
  columns: KanbanColumn[]
  tenants: string[]
  assignees: string[]
  latest_event_id: number
  now: number
}

/** One day of finished runs, by how they ended (GET /activity). */
export interface ActivityDay {
  date: string
  completed: number
  failed: number
  blocked: number
  other: number
}

/** One moment in the activity feed: who did what to which task. */
export interface ActivityEvent {
  id: number
  task_id: string
  task_title: string
  kind: string
  /** The agent or person behind it; empty when the backend cannot tell. */
  actor: string
  created_at: number
}

/** GET /activity — the overview's runs per day, success rate and feed. */
export interface KanbanActivity {
  days: ActivityDay[]
  /** Each agent's finished runs per day, aligned with `days` (absent on older backends). */
  by_profile?: Record<string, number[]>
  totals: { completed: number; failed: number; blocked: number; other: number }
  /** Completed over finished runs in the window, in %; null when none finished. */
  success_rate: null | number
  events: ActivityEvent[]
  now: number
}

/** One agent's controls (GET /controls): pause, monthly budget and this month's spend. */
export interface AgentControl {
  profile: string
  paused: boolean
  /** `manual` (the owner) or `budget` (it reached its monthly limit). */
  pause_reason: null | string
  paused_at: null | number
  monthly_budget_usd: null | number
  /** USD this calendar month across all its conversations; null when it has no store yet. */
  month_spend_usd: null | number
  /** Conversations this month whose model reported no price. */
  unpriced_sessions: number
}

export interface KanbanControls {
  /** Everyone on this board is paused: nobody picks up new cards. */
  all_paused: boolean
  all_paused_at: null | number
  month_start: number
  agents: AgentControl[]
}

/** A structured recovery action attached to a diagnostic. */
export interface DiagnosticAction {
  kind: string
  label: string
  payload?: Record<string, unknown>
  suggested?: boolean
}

/** One active distress signal on a task (kanban_diagnostics.Diagnostic). */
export interface Diagnostic {
  kind: string
  severity: 'critical' | 'error' | 'warning'
  title: string
  detail: string
  actions: DiagnosticAction[]
  count: number
  last_seen_at: number
  data: Record<string, unknown>
}

export interface KanbanRun {
  id: number | string
  profile?: null | string
  status: string
  outcome?: null | string
  summary?: null | string
  error?: null | string
  metadata?: null | Record<string, unknown> | string
  worker_pid?: null | number
  started_at?: null | number
  ended_at?: null | number
}

export interface KanbanComment {
  id: number | string
  author: string
  body: string
  created_at: number
}

export interface KanbanEvent {
  id: number
  kind: string
  payload: unknown
  created_at: number
}

/** GET /attachments — a board file with the task it belongs to. */
export interface BoardAttachment {
  id: number
  task_id: string
  task_title?: null | string
  filename: string
  content_type?: null | string
  size?: null | number
  uploaded_by?: null | string
  created_at: number
}

export interface KanbanAttachment {
  id: number | string
  filename: string
  stored_path?: null | string
  size?: null | number
}

/** GET /tasks/:id `link_tasks` — one resolved row per linked task, so the UI
 *  renders titles instead of raw ids. Additive: older backends omit it and
 *  the drawer falls back to shortId chips. */
export interface KanbanLinkTask {
  id: string
  title: string
  status: string
}

/** Fields present only on the detail endpoint (beyond the card's KanbanTask).
 *  `started_at`/`worker_pid`/`last_heartbeat_at` are inherited — they live on
 *  KanbanTask now that the board's liveness arc reads them. */
export interface KanbanTaskFull extends KanbanTask {
  result?: null | string
  created_by?: null | string
  /** Per-task worker overrides. Null/absent = the assigned profile's own
   *  model, provider, and reasoning effort decide. */
  model_override?: null | string
  provider_override?: null | string
  reasoning_effort?: null | string
  completed_at?: null | number
  last_failure_error?: null | string
  workspace_kind?: null | string
  workspace_path?: null | string
  branch_name?: null | string
  consecutive_failures?: number
  diagnostics?: Diagnostic[]
}

/** GET /tasks/:id — the task plus its related collections, which are SIBLINGS
 *  of `task`, not nested inside it. */
export interface KanbanTaskDetail {
  task: KanbanTaskFull
  comments: KanbanComment[]
  events: KanbanEvent[]
  /** Kanban backends before attachments landed (#35395, May 2026) omit this
   *  key and have no /tasks/{id}/attachments endpoints; absent/null hides the
   *  section instead of offering uploads the backend would 404 on. */
  attachments?: KanbanAttachment[] | null
  links: { parents: string[]; children: string[] }
  link_tasks?: KanbanLinkTask[] | null
  runs: KanbanRun[]
}

/** GET /boards — every board on disk + which one is the server's current. */
export interface BoardMeta {
  slug: string
  name?: null | string
  description?: null | string
  color?: null | string
  is_current?: boolean
  total?: number
  /** Board-level project directory new tasks inherit (empty = none). */
  default_workdir?: null | string
  /** Recommended workspace kind derived from default_workdir by the backend
   *  (`scratch` when unset, `worktree` in a git repo, else `dir`). */
  default_workspace_kind?: null | string
  /** First-class Project the board is scoped to (id) + resolved name. */
  project_id?: null | string
  project_name?: null | string
  /** Agent (profile) whose projects hold project_id; absent on boards made before it was recorded. */
  project_profile?: null | string
  /** The recorded owner agent no longer has the project (renamed away, deleted, archived). */
  project_owner_missing?: boolean
}

/** POST /boards/{slug}/export — the archive the backend wrote. */
export interface BoardExportResult {
  board: string
  archive: string
  size: number
}

/** POST /boards/import — the NEW board the archive landed as. */
export interface BoardImportResult {
  board: string
  name: string
  /** True when the archive's slug was taken and the import got a suffix. */
  renamed: boolean
  requested_board: string
  counts: Record<string, number>
  /** Human-readable notes (parked tasks, dropped attachments). */
  warnings: string[]
}

/** GET /projects — first-class Hermes projects available to scope a board. */
export interface KanbanProject {
  id: string
  slug: string
  name: string
  primary_path?: null | string
  icon?: null | string
  color?: null | string
}

/** A project in some agent's store (`GET /projects?all_agents=1`): boards are shared by every agent. */
export interface KanbanAgentProject {
  id: string
  name: string
  /** Owning agent (canonical profile name). */
  profile: string
}

/** POST /tasks/:id/estimate — rough auxiliary-model estimate (never dollars). */
export interface TaskEstimate {
  ok: boolean
  reason?: null | string
  est_tokens?: number
  complexity?: 'L' | 'M' | 'S' | null
  rationale?: null | string
  model?: null | string
}
export interface BoardsResponse {
  boards: BoardMeta[]
  current: string
}

/** GET /tasks/:id/log — the worker's stdout/stderr tail. */
export interface WorkerLog {
  exists: boolean
  size_bytes: number
  content: string
  truncated: boolean
}

/** GET /orchestration — dispatcher knobs from config.yaml + resolved values. */
export interface OrchestrationSettings {
  orchestrator_profile: string
  default_assignee: string
  auto_decompose: boolean
  resolved_orchestrator_profile: string
  resolved_default_assignee: string
}

/** GET /profiles — the roster the decomposer routes across. */
export interface KanbanProfile {
  name: string
  is_default: boolean
  description: string
  description_auto: boolean
  display_name?: string
  model?: string
  provider?: string
  skill_count?: number
  /** Org chart (`profile.yaml` `org`); missing from older backends. */
  title?: string
  reports_to?: string
  reports?: string[]
}

export interface AgentRun {
  id: number
  task_id: string
  task_title: string
  outcome: string
  started_at: number
  ended_at: null | number
  note: string
}

export interface AgentJob {
  id: string
  name: string
  schedule: string
  enabled: boolean
  next_run_at: null | string
  last_run_at: null | string
  last_status: null | string
}

/** One agent's page (`GET /agents/{profile}`): its work on this board, schedule, tools and instructions. */
export interface AgentFile {
  profile: string
  window_days: number
  stats: {
    completed: number
    failed: number
    blocked: number
    other: number
    success_rate: null | number
    median_seconds: null | number
  }
  open_cards: Record<string, number>
  runs: AgentRun[]
  schedule: AgentJob[]
  toolsets: null | string[]
  instructions: string
  has_instructions: boolean
  now: number
}

/** Column presentation — codicon + tone only. Labels + help live in i18n
 *  (plugin bundles); see `columnLabel`/`columnHelp` in i18n.ts. Order follows
 *  the backend's BOARD_COLUMNS; anything the backend adds renders via the
 *  fallback. */
export const COLUMN_META: Record<string, { codicon: string; tone: string }> = {
  triage: { codicon: 'inbox', tone: 'var(--ui-text-tertiary)' },
  todo: { codicon: 'circle-outline', tone: 'var(--ui-text-secondary)' },
  scheduled: { codicon: 'watch', tone: TONE.violet },
  ready: { codicon: 'play-circle', tone: TONE.blue },
  running: { codicon: 'sync', tone: TONE.green },
  blocked: { codicon: 'error', tone: TONE.red },
  review: { codicon: 'eye', tone: TONE.amber },
  done: { codicon: 'pass', tone: 'var(--ui-text-tertiary)' },
  archived: { codicon: 'archive', tone: 'var(--ui-text-quaternary)' }
}

export const columnMeta = (name: string) =>
  COLUMN_META[name] ?? { codicon: 'circle-outline', tone: 'var(--ui-text-secondary)' }

export const SEVERITY_TONE: Record<Diagnostic['severity'], string> = {
  critical: 'var(--destructive, #f87171)',
  error: 'var(--destructive, #f87171)',
  warning: TONE.amber
}

/** One file of a project's journal (GET /journal): what its header says, newest first. */
export interface JournalEntry {
  agent: string
  /** ISO date and time. */
  date: string
  outcome: string
  /** Relative to the journal folder. */
  path: string
  task: string
  title: string
  type: 'conversation' | 'decision' | 'report' | string
}

export interface JournalList {
  entries: JournalEntry[]
  /** The journal folder on this computer. */
  root: string
}

/** A board approval rule (`kanban_db_rules`): which finished cards are checked, and by whom. */
export interface BoardRule {
  id: number
  name: string
  enabled: boolean
  /** Finished by one of these agents; empty = anyone. */
  agents: string[]
  /** Card or handoff mentions one of these words; empty = any card. */
  keywords: string[]
  min_priority: null | number
  /** `owner`: waits for you in the Inbox; `verifier`: an agent checks it first. */
  action: 'owner' | 'verifier'
  verifier: null | string
}

export type RuleDraft = Omit<BoardRule, 'id'>

export interface RulesState {
  rules: BoardRule[]
  /** Cards a rule holds for the owner now, by task id. */
  holds: Record<string, { rule_id: null | number; rule_name: string; created_at: number }>
}

export type WatchKind = 'budget_pace' | 'failing' | 'slow' | 'stalled' | 'unclaimed' | 'waiting'

/** Something the watchdog thinks is stuck (`kanban_db_watchdog`). */
export interface WatchFinding {
  id: string
  kind: WatchKind
  task_id: string
  task_title: string
  profile: string
  /** When it started (epoch seconds); 0 for a spending pace, which has no moment. */
  since: number
  /** Minutes (stalled), times the usual run (slow), failures (failing), hours (waiting,
   *  unclaimed), projected month spend in USD (budget_pace). */
  value: number
}

export interface TeamMember {
  name: string
  title: string
  reports_to: string
  description: string
  budget_usd: null | number
  exists: boolean
}

export interface TeamTemplate {
  id: string
  icon: string
  members: TeamMember[]
  rules: Partial<RuleDraft>[]
}

export interface TeamInstallResult {
  template: string
  created: string[]
  kept: string[]
  rules: string[]
  budgets: Record<string, number>
}

export interface GoalCard {
  id: string
  title: string
  status: string
  assignee: null | string
  /** `goals` for the planning card a goal handed to its owner. */
  created_by: null | string
  completed_at: null | number
}

/** A board goal (`kanban_db_objectives`): what the work is for, with the cards serving it. */
export interface BoardGoal {
  id: number
  title: string
  why: string
  owner: null | string
  /** YYYY-MM-DD, or null for no date. */
  target_date: null | string
  status: 'achieved' | 'active' | 'dropped'
  created_at: number
  /** Cards linked directly; `cards` also holds everything created from them. */
  linked: string[]
  done: number
  running: number
  blocked: number
  open: number
  total: number
  percent: number
  cards: GoalCard[]
}

export type GoalDraft = Pick<BoardGoal, 'owner' | 'status' | 'target_date' | 'title' | 'why'>

/** An agent's check-in rhythm on this board (`kanban_db_rhythm`). */
export interface AgentRhythm {
  profile: string
  enabled: boolean
  every_minutes: number
  start_hour: number
  end_hour: number
  weekdays_only: boolean
  last_fired_at: null | number
  last_task_id: null | string
  /** Epoch seconds of the next check-in, or null while off. */
  next_at: null | number
}
