/**
 * The project menu at the head of Studio's header: which project is open, the others to switch to, New project,
 * and what is done to the open project as a whole — rename it, make a report of its finished work, save it to the
 * Library, delete it. Choosing one opens its Kanban board in the Work tab. The pages Studio gathers (the board,
 * the report) follow the open project, so this is the one picker in Studio.
 */

import {
  Button,
  Codicon,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  host,
  Input,
  isSubmitEnter,
  useMutation,
  useQueryClient
} from '@hermes/plugin-sdk'
import { useState } from 'react'

import { deleteProject, projectsKey, type StudioProject, updateProject } from './api'
import { type StudioCopy, useStudioCopy } from './copy'
import { $newProjectOpen, $projectId, selectProject, useProjects } from './project'
import { ProjectDot } from './project-actions'
import { useMakeReport, useReportAvailable, useSaveToLibrary } from './save-hooks'

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error))

function RenameDialog({ copy, onClose, project }: { copy: StudioCopy; onClose: () => void; project: StudioProject }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(project.name)

  const rename = useMutation({
    mutationFn: () => updateProject(project.id, { name: name.trim() }),
    onError: error => host.notify({ kind: 'error', message: errorText(error) }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: projectsKey })
      onClose()
    }
  })

  const ready = Boolean(name.trim()) && name.trim() !== project.name && !rename.isPending
  const submit = () => ready && rename.mutate()

  return (
    <Dialog onOpenChange={open => !open && onClose()} open>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{copy.switcher.renameTitle}</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          maxLength={80}
          onChange={event => setName(event.target.value)}
          onKeyDown={event => isSubmitEnter(event) && submit()}
          value={name}
        />
        <DialogFooter>
          <Button onClick={onClose} variant="text">
            {copy.switcher.cancel}
          </Button>
          <Button disabled={!ready} onClick={submit}>
            {copy.switcher.renameSave}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** What is done to the open project as a whole, under the project list. */
function ThisProject({
  copy,
  onDelete,
  onRename,
  project
}: {
  copy: StudioCopy
  onDelete: () => void
  onRename: () => void
  project: StudioProject
}) {
  const report = useReportAvailable()
  const ask = useMakeReport(project)
  const save = useSaveToLibrary(project)

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onRename}>
        <Codicon name="edit" size="0.75rem" />
        {copy.switcher.rename}
      </DropdownMenuItem>
      {report && (
        <DropdownMenuItem disabled={ask.isPending} onSelect={() => ask.mutate()}>
          <Codicon name="graph" size="0.75rem" />
          {copy.results.makeReport}
        </DropdownMenuItem>
      )}
      <DropdownMenuItem disabled={save.isPending} onSelect={() => save.mutate()}>
        <Codicon name="library" size="0.75rem" />
        {save.isPending ? copy.results.saving : copy.results.save}
      </DropdownMenuItem>
      <DropdownMenuItem className="text-(--ui-red)" onSelect={onDelete}>
        <Codicon name="trash" size="0.75rem" />
        {copy.switcher.delete}
      </DropdownMenuItem>
    </>
  )
}

export function ProjectSwitcher() {
  const copy = useStudioCopy()
  const queryClient = useQueryClient()
  const { current, projects } = useProjects()
  const [renaming, setRenaming] = useState(false)
  const [deleting, setDeleting] = useState<null | StudioProject>(null)

  const remove = async (project: StudioProject) => {
    try {
      await deleteProject(project.id)
    } catch (error) {
      host.notify({ kind: 'error', message: errorText(error) })

      return
    }

    if ($projectId.get() === project.id) {
      $projectId.set(null)
    }

    void queryClient.invalidateQueries({ queryKey: projectsKey })
    host.notify({ kind: 'success', message: copy.switcher.deleted(project.name) })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label={copy.switcher.label}
            className="max-w-48 shrink-0 group-data-[tight-project]/fit:max-w-24 [-webkit-app-region:no-drag]"
            size="sm"
            title={current?.name}
            variant="ghost"
          >
            {current && <ProjectDot color={current.color} />}
            <span className="truncate group-data-[tight-dot]/fit:hidden">
              {current ? current.name : copy.switcher.none}
            </span>
            <Codicon className="shrink-0" name="chevron-down" size="0.75rem" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-56">
          {projects.map(project => (
            <DropdownMenuItem key={project.id} onSelect={() => selectProject(project)}>
              <ProjectDot color={project.color} />
              <span className="min-w-0 flex-1 truncate">{project.name}</span>
              <span className="text-[0.6875rem] text-(--ui-text-tertiary)">{copy.tabs[project.step]}</span>
              {project.id === current?.id && <Codicon className="shrink-0" name="check" size="0.75rem" />}
            </DropdownMenuItem>
          ))}
          {projects.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem onSelect={() => $newProjectOpen.set(true)}>
            <Codicon name="add" size="0.75rem" />
            {copy.switcher.newProject}
          </DropdownMenuItem>
          {current && (
            <ThisProject
              copy={copy}
              onDelete={() => setDeleting(current)}
              onRename={() => setRenaming(true)}
              project={current}
            />
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {renaming && current && <RenameDialog copy={copy} onClose={() => setRenaming(false)} project={current} />}
      <ConfirmDialog
        busyLabel={copy.switcher.deleting}
        cancelLabel={copy.switcher.cancel}
        confirmLabel={copy.switcher.deleteConfirm}
        description={deleting ? copy.switcher.deleteBody(deleting.name) : undefined}
        destructive
        onClose={() => setDeleting(null)}
        onConfirm={() => (deleting ? remove(deleting) : undefined)}
        open={Boolean(deleting)}
        title={deleting?.name ?? ''}
      />
    </>
  )
}
