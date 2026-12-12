/** A project's square mark: its initials in the identity hue the app gives the same name elsewhere. */

import { profileColor, profileColorSoft } from '@hermes/plugin-sdk'

const initials = (name: string) =>
  name
    .trim()
    .split(/[\s_\-./]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase() || '?'

export function ProjectMark({ name, size = '1.25rem' }: { name: string; size?: string }) {
  const color = profileColor(name)

  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-[0.3125rem] text-[0.5625rem] font-bold tracking-tight"
      style={{
        backgroundColor: color ? profileColorSoft(color, 24) : 'var(--ui-bg-quaternary)',
        color: color ?? 'var(--ui-text-secondary)',
        height: size,
        width: size
      }}
    >
      {initials(name)}
    </span>
  )
}
