/** Brain (Pro Mode): what a chat's row in the left menu says around its name. Its agent's face leads, two of them for
 *  a team, and what the chat is doing now closes the row: a ring while it works, a warm dot when it waits for you, a
 *  blue one when it has news. How old it is, the day it stands under says; who and when, exactly, the tip. */

import './brain-row.css'

import type { CSSProperties } from 'react'

import { AgentOrb } from '@/components/ui/agent-orb'
import { type PortalGlyphState, PortalStatusGlyph } from '@/components/ui/portal-status-glyph'
import type { SessionInfo } from '@/hermes'
import { useStoreSelector } from '@/lib/use-session-slice'
import { sessionPinId } from '@/store/session'
import { $sessionColorOverrides } from '@/store/session-color'

/** `face`: the agent's face leads. `name`: the agent already stands over the row, which only keeps the faces' column. */
export type BrainRowLook = 'face' | 'name'

interface BrainRowFaceProps {
  look: BrainRowLook
  row: SessionInfo
}

export function BrainRowFace({ look, row }: BrainRowFaceProps) {
  const color = useStoreSelector($sessionColorOverrides, colors => colors[sessionPinId(row)])

  return (
    <span
      aria-hidden
      className="brain-row-face"
      // The colour someone gave this chat by hand: a ring round the face, or a dot in its column.
      data-colored={color ? '' : undefined}
      style={color ? ({ '--brain-row-color': color } as CSSProperties) : undefined}
    >
      {look === 'face' && <AgentOrb connectionId={row.connection_id} profile={row.profile || 'default'} />}
    </span>
  )
}

/** A chat not sent yet bears no mark: it is still called "New chat", or by the words waiting in its box. */
export function BrainRowState({ state }: { state: PortalGlyphState }) {
  return state === 'draft' ? null : (
    <span aria-hidden className="brain-row-state" data-state={state}>
      <PortalStatusGlyph state={state} />
    </span>
  )
}

interface BrainRowTipProps {
  /** Who and when, in one line. */
  detail: string
  title: string
}

export function BrainRowTip({ detail, title }: BrainRowTipProps) {
  return (
    <span className="brain-row-tip">
      <span>{title}</span>
      <span>{detail}</span>
    </span>
  )
}
