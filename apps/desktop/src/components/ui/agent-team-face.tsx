import './agent-team-face.css'

import { Children, type ReactNode } from 'react'

/** A team's first two faces (`AgentOrb`s), one over the other in the room of one: a group chat among chats that each
 *  wear their agent's face. */
export function AgentTeamFace({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden className="agent-team-face">
      {Children.toArray(children)
        .slice(0, 2)
        .map((face, index) => (
          <span key={index}>{face}</span>
        ))}
    </span>
  )
}
