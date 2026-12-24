// What Brain's own pages are made of, and the app's surfaces a plugin page can embed. The SDK barrel re-exports it.

import { createElement, lazy, Suspense } from 'react'

import type { EmbeddedChatBarProps } from '@/app/chat/composer/embedded-chat-bar'
import type { TaskRecorderBrowserProps } from '@/app/chat/right-rail/task-recorder-browser'

/** Brain (Pro Mode): what a page of the side panel is made of, so a plugin's page there reads as the app's own. */
export {
  PaneAct,
  PaneBlock,
  PaneLine,
  PaneLines,
  PaneLink,
  PaneMeter,
  type PaneOpen,
  PanePage,
  PaneRow,
  PaneRows
} from '@/app/pro/pane-page'
export { AgentTeamFace } from '@/components/ui/agent-team-face'
export { type PortalGlyphState, PortalStatusGlyph } from '@/components/ui/portal-status-glyph'
/** Every agent by the name its person knows it by: `useAgentLabel()('writer')`. */
export { useAgentLabel } from '@/store/agent-label'
/** Whether Brain's Pro Mode is on: the window's own menu then lists a project panel's doors. */
export { useProMode } from '@/store/pro-mode'

// The app's chat bar loads on first mount: a static import would pull the composer (and, through its voice
// strip, Bot Mode's plugin modules) into this barrel while it is still loading — an import cycle that hands
// those modules a half-built SDK.
const LazyEmbeddedChatBar = lazy(() =>
  import('@/app/chat/composer/embedded-chat-bar').then(module => ({ default: module.EmbeddedChatBar }))
)

/** The app's own chat bar, for a page that embeds one (Kanban's For you chat, the workflow assist bar). */
export function EmbeddedChatBar(props: EmbeddedChatBarProps) {
  return createElement(Suspense, { fallback: null }, createElement(LazyEmbeddedChatBar, props))
}

// Loaded when a task is first shown: the Browser is a heavy page of its own.
const LazyTaskRecorderBrowser = lazy(() =>
  import('@/app/chat/right-rail/task-recorder-browser').then(module => ({ default: module.TaskRecorderBrowser }))
)

/** Brain: the app's Browser with Record, for a page to be shown a task in. */
export function TaskRecorderBrowser(props: TaskRecorderBrowserProps) {
  return createElement(Suspense, { fallback: null }, createElement(LazyTaskRecorderBrowser, props))
}
