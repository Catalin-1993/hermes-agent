/**
 * Brain (Pro Mode): Details, where Activity ends — what the chat on screen uses, a row each: the screens, its folder, the
 * browser's page, the agent's routines, the project's map, its notes, the latest steps and the tools behind them. A row
 * says how the thing stands; opened, it holds the thing itself, which is built only then.
 */

import { useStore } from '@nanostores/react'
import { useEffect } from 'react'

import { browserTabLabel } from '@/app/chat/preview-tile'
import { AgentScreenStill, hasAgentScreen, useAgentScreen } from '@/app/chat/sidebar/portal/portal-agent-screen'
import { useBotModeLoaded } from '@/app/chat/sidebar/simplified-bot-chat-row'
import type { ChatOwner } from '@/app/chat/use-chat-owner'
import { type OverviewRoutines, useOverviewRoutines } from '@/app/redesign/overview-pane'
import { routinePaused, routineTitle } from '@/app/routines/routine-model'
import { Codicon } from '@/components/ui/codicon'
import { PortalStatusGlyph } from '@/components/ui/portal-status-glyph'
import { Switch } from '@/components/ui/switch'
import { useI18n } from '@/i18n'
import { displayPath, pathLeaf } from '@/lib/display-path'
import { capitalize } from '@/lib/text'
import { brainScreenAvailable } from '@/store/brain-screen'
import { registerRepoStatusCwd, repoStatusForCwd } from '@/store/coding-status'
import { $browserPages, $visiblePreviewTabs, openBrowserTab } from '@/store/preview'
import { openReview } from '@/store/review'

import { type ToolAction, useRecentActions } from './activity-model'
import { useActivityDetails, useActivityPart } from './activity-open'
import { useNotes, useProjectMap } from './board-live'
import { $chatBranch, $chatCwd } from './chat-on-screen'
import { PaneBlock, PaneLine, PaneLines, PaneLink, PaneRow, PaneRows } from './pane-page'
import { ProjectMapView } from './project-map-view'
import { ScreenFrame, ScreenSwitch, useScreenOn, useScreenShare } from './screen-card'

export function ActivityDetails({ owner, profile }: { owner: ChatOwner; profile: string }) {
  const { t } = useI18n()
  const { open, toggle } = useActivityDetails()
  const botMode = useBotModeLoaded()

  return (
    <PaneBlock
      aside={
        <PaneLink className={open ? undefined : 'pane-quiet'} onClick={toggle}>
          {open ? t.pro.folds.foldAll : t.pro.folds.openAll}
        </PaneLink>
      }
      data-section="details"
      title={t.pro.activity.details}
    >
      <PaneRows>
        {brainScreenAvailable() && <ScreenRow />}
        {botMode && <AgentScreenRow connectionId={owner.connectionId ?? null} profile={profile} />}
        <FolderRow />
        <BrowserRow />
        <RoutinesRow owner={owner} profile={profile} />
        <MapRow />
        <NotesRow />
        <WorkRows />
      </PaneRows>
    </PaneBlock>
  )
}

/** The person's own screen, as the agent would see it when it is shared. */
function ScreenRow() {
  const { t } = useI18n()
  const copy = t.pro.screen
  const on = useScreenOn()

  return (
    <PaneRow
      fold={useActivityPart('screen')}
      label={copy.row}
      value={on ? <span data-live="">{copy.live}</span> : copy.off}
    >
      <ScreenControls on={on} />
    </PaneRow>
  )
}

function ScreenControls({ on }: { on: boolean }) {
  const { t } = useI18n()
  const copy = t.pro.screen
  const { said, share, sharing } = useScreenShare()

  return (
    <>
      <PaneLines>
        <PaneLine control={<ScreenSwitch />}>{copy.toggle}</PaneLine>
      </PaneLines>
      {on && <ScreenFrame className="pane-screen" />}
      <PaneLink disabled={sharing} onClick={share}>
        <Codicon name="device-camera" />
        {copy.share}
      </PaneLink>
      <p className="pane-remark">{said}</p>
    </>
  )
}

/** The desktop an agent works on by itself, where it has one. */
function AgentScreenRow({ connectionId, profile }: { connectionId: null | string; profile: string }) {
  const { t } = useI18n()
  const fold = useActivityPart('desktop')
  const screen = useAgentScreen(connectionId, profile)

  return hasAgentScreen(screen) ? (
    <PaneRow fold={fold} label={t.pro.screen.agent} value={screen.says}>
      <AgentScreenStill screen={screen} />
    </PaneRow>
  ) : null
}

/** Where the agent works: the folder, its branch, and how much is changed, which opens the review. */
function FolderRow() {
  const { t } = useI18n()
  const copy = t.pro.environment
  const fold = useActivityPart('folder')
  const cwd = useStore($chatCwd)
  const status = useStore(repoStatusForCwd(cwd))
  const branch = useStore($chatBranch) || status?.branch

  useEffect(() => registerRepoStatusCwd(cwd), [cwd])

  if (!cwd) {
    return <PaneRow label={copy.folder} value={t.pro.activity.none} />
  }

  return (
    <PaneRow fold={fold} label={copy.folder} value={[pathLeaf(cwd), branch].filter(Boolean).join(' · ')}>
      <PaneLines>
        <PaneLine mark={<Codicon name="folder" />}>{displayPath(cwd)}</PaneLine>
        {branch && <PaneLine mark={<Codicon name="git-branch" />}>{branch}</PaneLine>}
        {status && (
          <PaneLine
            mark={<Codicon name="git-compare" />}
            meta={<Codicon name="chevron-right" />}
            onClick={() => openReview(cwd)}
          >
            {status.changed ? copy.changes(status.changed) : copy.clean}
          </PaneLine>
        )}
      </PaneLines>
    </PaneRow>
  )
}

/** The page open beside the chat, by its title or its host. */
function BrowserRow() {
  const { t } = useI18n()
  const pages = useStore($browserPages)
  const tab = useStore($visiblePreviewTabs).find(({ target }) => target.kind === 'url')
  const page = tab && pages[tab.id]
  const open = tab && !/^about:/.test(page?.url || tab.target.url)

  return (
    <PaneRow
      label={t.pro.activity.browser}
      leads="out"
      onClick={openBrowserTab}
      value={open ? browserTabLabel(tab.target, page) : t.pro.activity.noPage}
    />
  )
}

/** What the agent does by itself, at its hours. */
function RoutinesRow({ owner, profile }: { owner: ChatOwner; profile: string }) {
  const { t } = useI18n()
  const copy = t.pro.activity
  const routines = useOverviewRoutines(owner, profile)
  const on = routines.jobs.filter(job => !routinePaused(job)).length

  return (
    <PaneRow
      fold={useActivityPart('routines')}
      label={t.cron.title}
      value={routines.failed ? copy.notLoaded : routines.jobs.length === 0 ? copy.none : copy.on(on)}
    >
      {routines.failed ? <RoutinesFailed routines={routines} /> : <RoutineLines routines={routines} />}
    </PaneRow>
  )
}

function RoutinesFailed({ routines }: { routines: OverviewRoutines }) {
  const { t } = useI18n()

  return (
    <>
      <p className="pane-text" role="alert">
        {routines.authFailed ? t.boot.failure.remoteTitle : t.cron.failedLoad}
      </p>
      <div className="pane-links">
        <PaneLink disabled={routines.retrying} onClick={routines.retry}>
          {routines.authFailed ? t.prompts.reconnect : t.common.retry}
        </PaneLink>
      </div>
    </>
  )
}

function RoutineLines({ routines }: { routines: OverviewRoutines }) {
  const { t } = useI18n()

  return (
    <>
      {routines.jobs.length === 0 ? (
        <p className="pane-text">{t.cron.emptyTitleNew}</p>
      ) : (
        <PaneLines>
          {routines.jobs.map(job => (
            <PaneLine
              control={
                <Switch
                  aria-label={routineTitle(job)}
                  checked={!routinePaused(job)}
                  disabled={routines.isPending(job)}
                  onCheckedChange={() => routines.toggle(job)}
                  size="xs"
                />
              }
              key={`${job.profile ?? ''}\u0000${job.id}`}
              onClick={() => routines.open(job)}
            >
              {routineTitle(job)}
            </PaneLine>
          ))}
        </PaneLines>
      )}
      <div className="pane-links">
        {routines.canCreate && <PaneLink onClick={routines.create}>{t.cron.newCron}</PaneLink>}
        <PaneLink onClick={routines.openPage}>{t.pro.activity.seeAll}</PaneLink>
      </div>
    </>
  )
}

/** The project's map, for a chat that works in one. */
function MapRow() {
  const { t } = useI18n()
  const fold = useActivityPart('map')
  const map = useProjectMap()

  return map.path ? (
    <PaneRow
      fold={fold}
      label={t.pro.activity.map}
      value={map.total > 0 ? t.pro.board.ofTotal(map.done, map.total) : undefined}
    >
      <ProjectMapView live={map} />
    </PaneRow>
  ) : null
}

/** What this chat settled, tried or only talked about. */
function NotesRow() {
  const { t } = useI18n()
  const fold = useActivityPart('notes')
  const notes = useNotes()

  return notes.length > 0 ? (
    <PaneRow
      fold={fold}
      label={t.pro.activity.notes}
      value={notes.reduce((count, group) => count + group.lines.length, 0)}
    >
      {notes.map(({ lines, status }) => (
        <section className="pane-part" key={status}>
          <h4>{t.pro.board.status[status]}</h4>
          <PaneLines>
            {lines.map(line => (
              <PaneLine key={line}>{line}</PaneLine>
            ))}
          </PaneLines>
        </section>
      ))}
    </PaneRow>
  ) : null
}

const STEPS_IN_SIGHT = 8
const STEPS_READ = 40

function ActionMark({ action }: { action: ToolAction }) {
  if (action.failed) {
    return <Codicon data-failed="" name="error" />
  }

  return action.done ? <Codicon data-done="" name="pass" /> : <PortalStatusGlyph state="working" />
}

/** What the agent did last, and with what: read from the chat itself. */
function WorkRows() {
  const { t } = useI18n()
  const copy = t.pro.activity
  const steps = useActivityPart('steps')
  const tools = useActivityPart('tools')
  const actions = useRecentActions(STEPS_READ)
  const latest = actions.slice(0, STEPS_IN_SIGHT)
  const using = [...new Set(actions.map(action => action.using))]

  return (
    <>
      <PaneRow
        fold={latest.length > 0 ? steps : undefined}
        label={copy.latestSteps}
        value={latest.length || copy.noneYet}
      >
        <PaneLines>
          {latest.map(action => (
            <PaneLine key={action.id} mark={<ActionMark action={action} />}>
              {action.label}
            </PaneLine>
          ))}
        </PaneLines>
      </PaneRow>
      <PaneRow fold={using.length > 0 ? tools : undefined} label={copy.toolsInUse} value={using.length || copy.noneYet}>
        <p className="pane-text">{using.map(capitalize).join(' · ')}</p>
      </PaneRow>
    </>
  )
}
