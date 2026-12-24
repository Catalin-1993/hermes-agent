import { BrainProjectsSection } from './brain-projects-section'
import { SidebarProjectsSection } from './projects-section'

interface EmbeddedRail<View> {
  embedded: boolean
  focusedSessionIsTile: boolean
  gutter: string
  routeView: View
}

/** What the sessions column leaves to the rail around it when Brain (Pro Mode) draws it inside its own menu. */
export function embeddedRail<View>({ embedded, focusedSessionIsTile, gutter, routeView }: EmbeddedRail<View>) {
  return embedded
    ? {
        // The view arrives resolved (pro-nav-sections.tsx): over a page, no chat is the selected row.
        currentView: routeView,
        // Brain's menu scrolls as a whole: a gutter here would only pull the Projects buttons off the Chats ones.
        gutter: undefined,
        ProjectsSection: BrainProjectsSection,
        // The chats are the community's sections beside it, except those of a project that was entered.
        showsChats: (inProject: boolean) => inProject
      }
    : {
        currentView: focusedSessionIsTile ? ('chat' as const) : routeView,
        gutter,
        ProjectsSection: SidebarProjectsSection,
        showsChats: () => true
      }
}
