/**
 * The New project dialog: a name, what the owner wants to reach, a colour. Creating it makes the project's
 * Kanban board, opens the project and lands on its first step, the Idea tab — so a beginner is never left
 * on an empty page wondering what comes next.
 */

import {
  Button,
  ColorSwatches,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  isSubmitEnter,
  PROFILE_SWATCHES,
  Textarea,
  useMutation,
  useQueryClient
} from '@hermes/plugin-sdk'
import { useState } from 'react'

import { createProject, projectsKey } from './api'
import { useStudioCopy } from './copy'
import { openTab } from './navigation'
import { selectProject } from './project'

const FIELD_LABEL = 'text-[0.75rem] font-medium text-(--ui-text-secondary)'

/** The dialog's fields; it mounts fresh each time it opens, so a reopened dialog starts empty. */
function NewProjectForm({ onClose }: { onClose: () => void }) {
  const copy = useStudioCopy().newProject
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [color, setColor] = useState<null | string>(null)

  const create = useMutation({
    mutationFn: () => createProject({ color: color ?? '', goal: goal.trim(), name: name.trim() }),
    onSuccess: project => {
      void queryClient.invalidateQueries({ queryKey: projectsKey })
      selectProject(project)
      openTab('idea')
      onClose()
    }
  })

  const ready = Boolean(name.trim()) && !create.isPending
  const submit = () => ready && create.mutate()

  return (
    <>
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.lead}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>{copy.name}</span>
          <Input
            autoFocus
            maxLength={80}
            onChange={event => setName(event.target.value)}
            onKeyDown={event => isSubmitEnter(event) && submit()}
            placeholder={copy.namePlaceholder}
            value={name}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>{copy.goal}</span>
          <Textarea
            className="min-h-16 resize-none"
            maxLength={400}
            onChange={event => setGoal(event.target.value)}
            placeholder={copy.goalPlaceholder}
            value={goal}
          />
        </label>
        <div className="flex flex-col gap-1.5">
          <span className={FIELD_LABEL}>{copy.color}</span>
          <ColorSwatches clearLabel={copy.noColor} onChange={setColor} swatches={PROFILE_SWATCHES} value={color} />
        </div>
        {create.isError && (
          <p className="m-0 text-[0.75rem] text-(--ui-red)" role="alert">
            {create.error instanceof Error && create.error.message ? create.error.message : copy.failed}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button onClick={onClose} variant="text">
          {copy.cancel}
        </Button>
        <Button disabled={!ready} onClick={submit}>
          {create.isPending ? copy.creating : copy.create}
        </Button>
      </DialogFooter>
    </>
  )
}

export function NewProjectDialog({ onClose, open }: { onClose: () => void; open: boolean }) {
  return (
    <Dialog onOpenChange={next => !next && onClose()} open={open}>
      <DialogContent className="max-w-md">{open && <NewProjectForm onClose={onClose} />}</DialogContent>
    </Dialog>
  )
}
