// Contribution-area constants the SDK barrel re-exports whole: host-owned
// areas with no feature module of their own, plus area contracts whose module
// lives in core but has no other public door.

export const PANES_AREA = 'panes'
export const STATUSBAR_AREAS = { left: 'statusBar.left', right: 'statusBar.right' } as const
/** Titlebar slots are PERMANENT mount points: a component registered here
 *  stays mounted across chat ↔ page navigation, so `useEffect` setup/cleanup
 *  runs once per registration, not once per route. Page-owned controls that
 *  should exist only while a page is up go to `WORKSPACE_PAGE_HEADER_AREA`. */
export const TITLEBAR_AREAS = { center: 'titleBar.center', left: 'titleBar.left', right: 'titleBar.right' } as const
/** Which session a composer belongs to, read from inside a `composer.top` contribution: the
 *  main composer and every tile's answer for their own session, so a banner can tell whose
 *  chat it sits above. */
export { type ComposerSessionInfo, useComposerSession } from '@/app/chat/composer/scope'
/** Brain: a card of your own on an agent's page (its Overview), after the page's cards: register a UI contribution
 *  with `title` and `render()` on `AGENT_PAGE_SECTIONS_AREA`; inside, `useAgentPageAgent()` names the agent. */
export { AGENT_PAGE_SECTIONS_AREA, type AgentPageAgent, useAgentPageAgent } from '@/contrib/agent-page'
/** Entries in a Kanban card's "…" menu: register a `KANBAN_CARD_AREAS.actions` data contribution
 *  `{ label, icon?, when?(card), run(card) }`. The card it runs on carries its title, description and board.
 *  Core draws the entries after its own and closes the card once one runs; `useKanbanCardActions(card)` lists
 *  them for a surface of your own (one that shows its menu only when it has entries). */
export {
  type KanbanCardActionContribution,
  KanbanCardActionItems,
  type KanbanCardActionTarget,
  useKanbanCardActions
} from '@/contrib/kanban-card-actions'
/** Per-card labels on Kanban tiles: register a `KANBAN_CARD_AREAS.badges`
 *  data contribution whose `decorate({ id, status, tenant, assignee },
 *  { tenants })` returns `{ label, tone?, tooltip? }` (or a few, or `null`). Core paints
 *  them as text chips in the card's badge row, ordered by plugin id, capped
 *  per plugin, removed with the plugin. Never touch the board's markup.
 *  `KanbanCardBadges` is the row the board itself renders. */
export {
  KANBAN_CARD_AREAS,
  KANBAN_CARD_BADGE_HUES,
  KANBAN_CARD_BADGE_LIMITS,
  type KanbanCard,
  type KanbanCardBadge,
  type KanbanCardBadgeContribution,
  type KanbanCardBadgeHue,
  KanbanCardBadges,
  type KanbanCardBadgeTone,
  type KanbanCardBoard
} from '@/contrib/kanban-card-badges'
/** Brain: rows in the profile menu's Identity section — a phone, email, address, wallet or social account a
 *  plugin gives the agent. Only those kinds are listed; see `ProfileIdentityContribution`. */
export {
  PROFILE_IDENTITY_AREA,
  PROFILE_IDENTITY_KINDS,
  type ProfileIdentityContribution,
  type ProfileIdentityKind
} from '@/contrib/profile-identity'
export {
  $askedProject,
  $focusedProject,
  $namedProjects,
  type NamedProject,
  PROJECT_PANEL_AREA,
  type ProjectPanelMenu,
  projectsApi
} from '@/contrib/project-panel'
export {
  CHAT_OVERLAY_AREA,
  type ChatOverlay,
  type ChatOverlayActivity,
  type ChatTextEffect,
  useChatOverlay
} from '@/lib/chat-overlay'
/** Draw the `MEDIA:` files your package's OWN tools produced, in place of the
 *  built-in player (ownership is checked against the backend's tool registry). */
export {
  TOOL_MEDIA_RENDERER_AREA,
  type ToolMediaFile,
  type ToolMediaRendererContribution,
  type ToolMediaRendererProps
} from '@/lib/tool-media-renderers'
/** Brain: lend your page the titlebar's back / forward arrows while it is on screen (the Whiteboard turns them into
 *  Undo / Redo). Claim on mount, call again to update `canBack` / `canForward`, release on unmount. */
export { claimHistoryArrows, type HistoryArrows } from '@/store/history-arrows'
