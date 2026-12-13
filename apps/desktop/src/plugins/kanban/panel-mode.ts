/** Whether a page is drawn in the project panel beside the Lead chat (narrow, under the panel's own title and back
 *  button) rather than as a page of the full project view. Pages read it to drop their own heading and lay out in
 *  one column. */

import { createContext, useContext } from 'react'

export const PanelMode = createContext(false)

export const usePanelMode = () => useContext(PanelMode)
