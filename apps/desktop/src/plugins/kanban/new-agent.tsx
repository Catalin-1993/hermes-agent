/** New agent from the team's own buttons: the app's New agent dialog (name, Clone from, SOUL.md); the new agent's page
 *  opens once it is made, where the Team card places it on the team. */

import { Button, useNewAgentDialog } from '@hermes/plugin-sdk'
import type { ComponentProps } from 'react'

export function NewAgentButton(props: Omit<ComponentProps<typeof Button>, 'onClick'>) {
  const { dialogs, open } = useNewAgentDialog()

  return (
    <>
      <Button {...props} onClick={open} />
      {dialogs}
    </>
  )
}
