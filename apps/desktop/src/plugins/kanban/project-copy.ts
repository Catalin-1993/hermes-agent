/** The project's words: its menu, state, progress and objective (English, like the rest of the Kanban views). */
export const PROJECT = {
  switch: 'Switch, create, rename, export or import projects',
  newProject: 'New project…',
  projects: 'Projects',
  untitled: 'Untitled project',
  state: {
    done: 'Done',
    empty: 'No tasks yet',
    idle: 'Waiting',
    needs: 'Needs you',
    running: 'In progress'
  },
  tasksDone: (done: number, total: number) => `${done} of ${total} tasks done`,
  noObjective: 'No objective yet',
  noObjectiveHint: 'Say what this project is for, and every task will be measured against it.',
  setObjective: 'Set the objective',
  tasksOfGoal: (done: number, total: number) => (total ? `${done} of ${total} tasks toward it` : 'No tasks linked yet')
}
