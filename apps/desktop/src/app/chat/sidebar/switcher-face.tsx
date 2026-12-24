import { SolidGlyph } from '@/app/pro/solid-glyph'
import { Codicon } from '@/components/ui/codicon'
import { ProfileAvatar } from '@/components/ui/profile-avatar'
import { Loader2 } from '@/lib/icons'
import { useProMode } from '@/store/pro-mode'

interface SwitcherFaceProps {
  /** Whether one profile is shown; with all of them there is no one face. */
  active: boolean
  color: null | string
  label: string
  photo: null | string
  switching: boolean
}

/** The face on the profile switcher's button. */
export function SwitcherFace({ active, color, label, photo, switching }: SwitcherFaceProps) {
  const pro = useProMode()

  if (switching) {
    return (
      <span className="grid size-7 shrink-0 place-items-center">
        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      </span>
    )
  }

  return active ? (
    <ProfileAvatar aria-hidden="true" color={color} image={photo} label={label} />
  ) : (
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-(--ui-control-hover-background) text-(--ui-text-tertiary)">
      {pro ? <SolidGlyph name="layers" /> : <Codicon aria-hidden="true" name="layers" size="0.875rem" />}
    </span>
  )
}
