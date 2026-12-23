import { Codicon } from '@/components/ui/codicon'
import { BRAIN_SOLID } from '@/lib/brain-icons'

interface SolidGlyphProps {
  className?: string
  /** A codicon's name: what every destination, core or a plugin's, says its icon is. */
  name: string
}

/** Brain (Pro Mode): a destination's icon in the left menu, solid where the set has it so (lib/brain-icons.ts). */
export function SolidGlyph({ className, name }: SolidGlyphProps) {
  const Solid = BRAIN_SOLID[name]

  return Solid ? (
    <Solid aria-hidden className={className} data-icon-set="brain-solid" focusable="false" height="1em" width="1em" />
  ) : (
    <Codicon className={className} name={name} />
  )
}
