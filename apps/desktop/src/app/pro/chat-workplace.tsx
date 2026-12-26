/**
 * Brain (Pro Mode): the folder the chat works in, in one quiet line under its bar. Each chat on screen says its own,
 * so two side by side never leave a doubt. The line is part of the bar's own column: the bar stands higher for it, and
 * the conversation clears both (chat-workplace.css). The project is said in the chat's tab (project-tab-name.tsx).
 *
 * It opens the projects to work in instead, then what to do with the folder.
 */

import './chat-workplace.css'

import { WorkspaceMenuItems } from '@/app/chat/composer/workspace-chip'
import { Codicon } from '@/components/ui/codicon'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { displayPath, pathLeaf } from '@/lib/display-path'
import { useProMode } from '@/store/pro-mode'
import { usePortalShell } from '@/store/shell-variant'

/** `cwd` is empty for a chat with no folder yet, and missing for a bar a page embeds, which works in none. */
export function ChatWorkplace({ cwd }: { cwd?: null | string }) {
  const { t } = useI18n()
  const pro = useProMode()
  const portal = usePortalShell()
  const folder = cwd?.trim() ?? ''

  if (!pro || !portal || cwd == null) {
    return null
  }

  const label = folder ? pathLeaf(folder) : t.rightSidebar.openFolder

  return (
    <div className="chat-workplace" data-slot="chat-workplace">
      <DropdownMenu>
        <Tip label={folder ? displayPath(folder) : t.composer.workingFolderNone} side="top">
          <DropdownMenuTrigger asChild>
            <button aria-label={`${t.composer.workingFolder}: ${label}`} className="chat-place" type="button">
              <Codicon name={folder ? 'folder' : 'folder-opened'} size="0.875rem" />
              <span>{label}</span>
              <Codicon name="chevron-down" size="0.625rem" />
            </button>
          </DropdownMenuTrigger>
        </Tip>
        <DropdownMenuContent align="start" className="min-w-60" side="top" sideOffset={6}>
          <WorkspaceMenuItems cwd={folder} />
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
