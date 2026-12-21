/**
 * Brain (Pro Mode): what the Brain tab held, as sections of the side panel's one Activity tab (the community's
 * Overview, renamed). The order on the page is set in pro-surfaces.css: the agent's screen, what needs you, the
 * progress board and its steps, the outputs, the environment, then what the agent is doing.
 */

import { useStore } from '@nanostores/react'
import { useEffect } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { useI18n } from '@/i18n'
import { pathLeaf } from '@/lib/display-path'
import { registerRepoStatusCwd, repoStatusForCwd } from '@/store/coding-status'
import { useProMode } from '@/store/pro-mode'
import { openReview } from '@/store/review'
import { $currentBranch, $currentCwd } from '@/store/session'

import { FoldAllButton } from './activity-folds'
import { ActivityTab } from './activity-tab'
import { $brainPanelView } from './brain-panel'
import { Card } from './pro-ui'
import { ProgressTab } from './progress-tab'
import { ScreenCard } from './screen-card'

function Row({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="flex min-h-7 min-w-0 items-center gap-2.5 text-[0.8125rem]">
      <Codicon className="shrink-0 text-(--ui-text-tertiary)" name={icon} size="1.125rem" />
      <span className="shrink-0 text-(--ui-text-secondary)">{label}</span>
      <span className="ml-auto min-w-0 truncate text-foreground">{value}</span>
    </div>
  )
}

/** Where the agent works in this chat: the folder, its branch, and how much is changed, which opens the review. */
function Environment() {
  const { t } = useI18n()
  const copy = t.pro.environment
  const cwd = useStore($currentCwd) ?? ''
  const branch = useStore($currentBranch)
  const status = useStore(repoStatusForCwd(cwd))

  useEffect(() => registerRepoStatusCwd(cwd), [cwd])

  return (
    <Card fold="environment" label={copy.title}>
      {cwd ? (
        <div className="flex flex-col">
          <Row icon="folder" label={copy.folder} value={pathLeaf(cwd)} />
          {(status?.branch || branch) && <Row icon="git-branch" label={copy.branch} value={status?.branch || branch} />}
          {status && (
            <button
              className="flex min-h-7 cursor-pointer items-center gap-2.5 text-left text-[0.8125rem] text-(--ui-text-secondary) hover:text-foreground"
              onClick={() => openReview(cwd)}
              type="button"
            >
              <Codicon className="shrink-0 text-(--ui-text-tertiary)" name="git-compare" size="1.125rem" />
              {status.changed ? copy.changes(status.changed) : copy.clean}
              <Codicon className="ml-auto shrink-0 text-(--ui-text-tertiary)" name="arrow-right" size="0.75rem" />
            </button>
          )}
        </div>
      ) : (
        <p className="text-xs text-(--ui-text-tertiary)">{copy.noFolder}</p>
      )}
    </Card>
  )
}

export function ProActivitySections() {
  if (!useProMode()) {
    return null
  }

  return (
    <>
      <section className="portal-overview-section" data-section="activity-tools">
        <FoldAllButton />
      </section>
      <section className="portal-overview-section" data-section="brain-screen">
        <ScreenCard />
      </section>
      <section className="portal-overview-section" data-section="brain-progress">
        <ProgressTab />
      </section>
      <section className="portal-overview-section" data-section="environment">
        <Environment />
      </section>
      <section className="portal-overview-section" data-section="brain-activity">
        <ActivityTab screen={false} />
      </section>
    </>
  )
}

/** The side panel's first tab: Overview, or Activity once Brain's tab is folded into it. */
export function OverviewTabTitle() {
  const { t } = useI18n()
  const view = useStore($brainPanelView)

  return useProMode() ? (view === 'tools' ? t.pro.menu : t.pro.tabs.activity) : 'Overview'
}
