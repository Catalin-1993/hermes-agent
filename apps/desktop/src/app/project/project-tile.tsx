import './project-tile.css'

import type { CSSProperties } from 'react'

import { drawableProjectIcon } from '@/app/chat/sidebar/projects/project-appearance'
import { Codicon } from '@/components/ui/codicon'
import { profileColor } from '@/lib/profile-color'
import { cn } from '@/lib/utils'

interface ProjectTileProps {
  className?: string
  project: { color?: null | string; icon?: null | string; id: string; label: string }
}

/** A project's face, wherever Brain names it: its glyph, or its first letter, on the colour picked for it, else on one
 *  of its own that never changes. */
export function ProjectTile({ className, project }: ProjectTileProps) {
  const icon = drawableProjectIcon(project.icon)

  return (
    <span
      aria-hidden
      className={cn('project-tile', className)}
      data-slot="project-tile"
      style={{ '--project-tile': project.color || profileColor(project.id) } as CSSProperties}
    >
      {icon ? <Codicon name={icon} size="0.8125rem" /> : project.label.trim().charAt(0).toUpperCase()}
    </span>
  )
}
