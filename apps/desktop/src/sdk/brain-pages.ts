// Whole pieces of Brain's own pages, for a plugin page that shows a project or its routines. The SDK barrel re-exports it
// after the app's shared parts: these pages pull in much of the app.

/** A project's panel tabs (Overview | Setup) and its Setup cards (Files & memory, Abilities, How it runs): the same
 *  in a plain project and the Kanban project panel, which fills the slots with its own brief, files and pages. */
export {
  type InstructionsSource,
  type ProjectPanelTab,
  ProjectPanelTabs,
  ProjectSetup,
  type ProjectSetupProps,
  ProjectSetupRow
} from '@/app/project/project-setup'
/** Routines (scheduled agent jobs) inside a page that gathers more than routines: wrap the page in
 *  `RoutinesWorkspace` (it reads the routines), then draw `useRoutinesWorkspace().routines` as rows of your
 *  own, lay out `editor(routine)` (or `editor(null)` while `creating`) where the open one shows, and
 *  `deletedNotice` (Undo) where there is room. Never re-implement the fields, the saving or the run
 *  controls: the Routines page and this share them. */
export {
  type RoutineEditorView,
  type RoutineEntry,
  type RoutineEntryAction,
  type RoutineRequest,
  type RoutineStep,
  RoutinesWorkspace,
  useRoutinesWorkspace
} from '@/app/routines/routines-embed'
