/**
 * "Make a report" and "Save to Library" as the places that offer them use them (the Results bar, the dashboard):
 * the same action, the same words when it lands or fails, wherever it is pressed.
 */

import { host, useMutation, useQueryClient, useRoutePageAvailable } from '@hermes/plugin-sdk'

import { projectsKey, type StudioProject } from './api'
import { useStudioCopy } from './copy'
import { openTool } from './navigation'
import { makeReport, saveToLibrary } from './save'
import { toolOf } from './tabs'

/** The project's Library folder as the dashboard lists it. */
export const libraryKey = (folder: string) => ['studio', 'library', folder] as const

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback

/** Whether the Data plugin is on, so a report can be made. */
export const useReportAvailable = () => useRoutePageAvailable(toolOf('data').route)

export function useMakeReport(project: StudioProject) {
  const copy = useStudioCopy()

  return useMutation({
    mutationFn: () => makeReport(project, copy),
    onError: error => host.notify({ kind: 'error', message: errorText(error, copy.results.reportFailed) }),
    onSuccess: asked => {
      if (!asked) {
        host.notify({ kind: 'info', message: copy.results.needTwo })
      }
    }
  })
}

export function useSaveToLibrary(project: StudioProject) {
  const copy = useStudioCopy()
  const queryClient = useQueryClient()
  const report = useReportAvailable()
  const board = useRoutePageAvailable(toolOf('whiteboard').route)

  return useMutation({
    mutationFn: () => saveToLibrary(project, copy, { board, report }),
    onError: error => host.notify({ kind: 'error', message: errorText(error, copy.results.saveFailed) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectsKey })
      void queryClient.invalidateQueries({ queryKey: ['studio', 'library'] })
      host.notify({
        action: { label: copy.results.openLibrary, onClick: () => openTool('library') },
        kind: 'success',
        message: copy.results.saved(project.name)
      })
    }
  })
}
