import { isLearnRequest, learnTask } from '@/app/chat/composer/learn-task'
import { teachTask } from '@/app/chat/composer/teach-task'

/** Brain: "Teach a task" on a page with a chat bar of its own. `describe` leads the bar's draft with `/learn`
 *  (`barId` is its `EmbeddedChatBar` id); a send that `isRequest` goes to `learn`, which has the agent keep the task
 *  as a skill in a chat of its own. To show the task instead, `TaskRecorderBrowser`. */
export const teachHost = {
  describe: (barId: string): void => teachTask('describe', `embedded:${barId}`),
  isRequest: isLearnRequest,
  learn: learnTask
}
