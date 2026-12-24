/**
 * Brain (Pro Mode): the bell page's one row. A mark, a title with its time, a sentence, then what can be done. The
 * whole row leads where it leads; its buttons and its × stand over it.
 */

import type { ReactNode } from 'react'

import { Codicon } from '@/components/ui/codicon'
import { PortalStatusGlyph } from '@/components/ui/portal-status-glyph'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'

import { PaneAct, PaneLink } from './pane-page'

export type NoticeMark = 'asks' | 'done' | 'failed' | 'new' | 'read'

export interface NoticeAction {
  label: string
  run: () => void
}

interface NoticeRowProps {
  /** The first is the one to press; the rest are words. */
  actions?: readonly NoticeAction[]
  clear?: NoticeAction
  /** The technical text, folded until it is asked for. */
  detail?: string
  mark: NoticeMark
  onOpen?: (event: React.MouseEvent) => void
  remark?: ReactNode
  time?: string
  title: string
}

const MARK: Record<NoticeMark, ReactNode> = {
  asks: <PortalStatusGlyph state="needs-input" />,
  done: <Codicon name="check" />,
  failed: <Codicon data-failed name="error" />,
  new: <span className="notice-new" />,
  read: null
}

export function NoticeRow({ actions = [], clear, detail, mark, onOpen, remark, time, title }: NoticeRowProps) {
  const { t } = useI18n()
  const [lead, ...rest] = actions
  const strong = mark === 'asks' || mark === 'new' || mark === 'failed'

  return (
    <li className="notice" data-opens={onOpen ? '' : undefined} data-strong={strong || undefined}>
      <span aria-hidden className="pane-line-mark">
        {MARK[mark]}
      </span>
      <div className="notice-text">
        <div className="notice-head">
          {onOpen ? (
            <button className="notice-title" onClick={onOpen} type="button">
              {title}
            </button>
          ) : (
            <span className="notice-title">{title}</span>
          )}
          {time && <time className="notice-time">{time}</time>}
        </div>
        {remark && <p className="notice-remark">{remark}</p>}
        {actions.length > 0 && (
          <div className="notice-actions">
            {mark === 'asks' ? (
              <PaneAct onClick={lead.run}>{lead.label}</PaneAct>
            ) : (
              <PaneLink onClick={lead.run}>{lead.label}</PaneLink>
            )}
            {rest.map(({ label, run }) => (
              <PaneLink key={label} onClick={run}>
                {label}
              </PaneLink>
            ))}
          </div>
        )}
        {detail && (
          <details className="notice-detail">
            <summary>{t.notifications.details}</summary>
            <p>{detail}</p>
          </details>
        )}
      </div>
      {clear && (
        <Tip label={clear.label}>
          <button aria-label={clear.label} className="notice-clear" onClick={clear.run} type="button">
            <Codicon name="close" />
          </button>
        </Tip>
      )}
    </li>
  )
}
