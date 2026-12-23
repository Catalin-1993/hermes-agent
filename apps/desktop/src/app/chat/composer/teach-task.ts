/**
 * Brain: "Teach a task", the same two ways wherever it is offered (the composer's + menu, the Automations page):
 * `describe` leads the draft with `/learn` and you say how it is done; `show` opens the in-app browser with the task
 * recorder armed (right-rail/task-recorder.ts). Either way the agent keeps it as a skill.
 */

import { armTaskRecorder } from '@/app/chat/right-rail/task-recorder'

import { type ComposerTarget, requestComposerFocus, requestComposerInsert } from './focus'

export type TeachTaskWay = 'describe' | 'show'

export function teachTask(way: TeachTaskWay, target: ComposerTarget): void {
  if (way === 'show') {
    armTaskRecorder(target)

    return
  }

  requestComposerInsert('/learn', { mode: 'prefix', target })
  requestComposerFocus(target)
}
