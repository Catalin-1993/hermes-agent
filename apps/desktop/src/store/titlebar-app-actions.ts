import { type Codec, persistentAtom } from '@/lib/persisted'
import { DEFAULT_INTERFACE_MODE, type InterfaceMode, shownInMode, type Tiered } from '@/store/interface-mode'

export type TitlebarAppActionsSide = 'left' | 'right'

const STORAGE_KEY = 'hermes.desktop.titlebarAppActions'

/** Right is the original titlebar: Layout / HUD stay off the tab strip. */
export const TITLEBAR_APP_ACTIONS_DEFAULT: TitlebarAppActionsSide = 'right'

const codec: Codec<TitlebarAppActionsSide> = {
  decode: raw => (raw === 'left' || raw === 'right' ? raw : TITLEBAR_APP_ACTIONS_DEFAULT),
  encode: value => value
}

export const $titlebarAppActionsSide = persistentAtom<TitlebarAppActionsSide>(
  STORAGE_KEY,
  TITLEBAR_APP_ACTIONS_DEFAULT,
  codec
)

export function setTitlebarAppActionsSide(side: TitlebarAppActionsSide) {
  $titlebarAppActionsSide.set(side)
}

/**
 * The fixed titlebar tools and which of them are instrumentation. ONE table:
 * the buttons spread their entry to render, the width reservation counts the
 * same entries, so a tool Simple hides also releases the space it held.
 * Layout never carries a tier — it is the way back. (Settings is not a titlebar tool: its door is
 * the sidebar's footer, and Swap sidebar sides is also a row in Settings → Appearance.)
 */
export const TITLEBAR_FIXED_TOOLS = {
  'flip-panes': { tier: 'advanced' },
  hud: { tier: 'advanced' },
  layout: {},
  notifications: {},
  'right-sidebar': { tier: 'advanced' },
  sidebar: {}
} satisfies Record<string, Tiered>

export type TitlebarFixedToolId = keyof typeof TITLEBAR_FIXED_TOOLS

/** The app actions that follow `side`; the sidebar toggle and back / forward are always left. */
const APP_ACTION_IDS: readonly TitlebarFixedToolId[] = ['layout', 'hud']
const RIGHT_EDGE_IDS: readonly TitlebarFixedToolId[] = ['layout', 'hud', 'flip-panes', 'notifications', 'right-sidebar']
/** What the portal band keeps on its right: flip and the right-sidebar toggle. */
const RIGHT_FIXED_IDS: readonly TitlebarFixedToolId[] = ['flip-panes', 'right-sidebar']

/**
 * Whether a tool stands on the titlebar's right edge right now. Only the right-sidebar toggle is always there;
 * everything else on that edge — the notifications bell, the layout and HUD buttons, the sidebar swap — belongs to
 * the open sidebar, so a closed one leaves just the button that opens it. App actions on the left (`side`) are not
 * the right edge's business.
 */
export function showsOnRightEdge(id: TitlebarFixedToolId, side: TitlebarAppActionsSide, rightSideOpen: boolean) {
  if (id === 'right-sidebar') {
    return true
  }

  if (id === 'flip-panes' || id === 'notifications') {
    return rightSideOpen
  }

  return APP_ACTION_IDS.includes(id) && side === 'right' && rightSideOpen
}

/** Every fixed control a redesigned band can draw: the fixed tools plus Back, Forward and the
 *  chat's Agent settings at the trailing end. */
export type BandToolId = TitlebarFixedToolId | 'agent-settings' | 'history-back' | 'history-forward'

const BAND_TOOL_TIERS: Record<BandToolId, Tiered> = {
  ...TITLEBAR_FIXED_TOOLS,
  'agent-settings': {},
  'history-back': {},
  'history-forward': {}
}

const BAND_LEADING_IDS: readonly BandToolId[] = ['history-back', 'history-forward', 'sidebar']
const BAND_TRAILING_IDS: readonly BandToolId[] = [...RIGHT_FIXED_IDS, 'agent-settings']

/** Button counts for the two titlebar clusters, for the mode that is rendering them. The redesign
 *  passes the tools its band hides right now (app/shell/band-tools.ts, the set TitlebarControls
 *  renders from), so a hidden tool never reserves a slot; classic counts its fixed table. */
export function titlebarAppActionsClusterCounts(
  side: TitlebarAppActionsSide,
  leftExtras = 0,
  rightExtras = 0,
  mode: InterfaceMode = DEFAULT_INTERFACE_MODE,
  rightSideOpen = true,
  bandHidden?: ReadonlySet<BandToolId>
): { left: number; right: number } {
  const shown = shownInMode(mode)

  if (bandHidden) {
    const count = (ids: readonly BandToolId[]) =>
      ids.filter(id => !bandHidden.has(id) && shown(BAND_TOOL_TIERS[id])).length

    // The portal band never draws the app-action row (Layout/HUD) or Brain's bell, so a stored
    // 'left' preference reserves no phantom slots there.
    return { left: count(BAND_LEADING_IDS) + leftExtras, right: count(BAND_TRAILING_IDS) + rightExtras }
  }

  const edge = 3 // sidebar toggle + back + forward
  const appActions = side === 'left' ? APP_ACTION_IDS.filter(id => shown(TITLEBAR_FIXED_TOOLS[id])).length : 0

  const rightEdge = RIGHT_EDGE_IDS.filter(
    id => shown(TITLEBAR_FIXED_TOOLS[id]) && showsOnRightEdge(id, side, rightSideOpen)
  ).length

  return { left: edge + appActions + leftExtras, right: rightEdge + rightExtras }
}
