/**
 * Brain: the browser a page shows a task in ("Teach a task → Show me in the browser" on the Automations page): the
 * app's own Browser with its address and Record alone, on a page of its own. It signs in where the app's Browser does,
 * and it is never one of a chat's tabs. Record is offered as long as it stands here; what was recorded goes to
 * `onRecorded` as a `/learn` request.
 */

import { useStore } from '@nanostores/react'
import { useEffect, useRef, useState } from 'react'

import { $browserPages } from '@/store/preview'

import { PreviewPane } from './preview-pane'
import { $taskRecorder, armTaskRecorder, cancelTaskRecording } from './task-recorder'

const TAB = 'browser:teach'
const BLANK = 'about:blank'

export interface TaskRecorderBrowserProps {
  onRecorded: (request: string) => void
}

export function TaskRecorderBrowser({ onRecorded }: TaskRecorderBrowserProps) {
  const { phase } = useStore($taskRecorder)
  const recorded = useRef(onRecorded)
  recorded.current = onRecorded

  // The page it was left on, so closing it by mistake loses nothing.
  const [target] = useState(() => {
    const url = $browserPages.get()[TAB]?.url || BLANK

    return { kind: 'url' as const, label: 'Browser', source: url, url }
  })

  // Also after a recording was dropped: it is what this browser is here for.
  useEffect(() => {
    if (phase === 'idle') {
      armTaskRecorder(request => recorded.current(request), TAB)
    }
  }, [phase])

  useEffect(() => () => cancelTaskRecording(), [])

  return <PreviewPane embedded plain tabId={TAB} target={target} />
}
