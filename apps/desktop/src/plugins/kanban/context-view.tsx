/**
 * Context and files: what the agents know about the project. The brief (the board's description, which every new
 * task reads), the folder the work lands in, every file attached to the project's tasks (newest first; a row opens
 * its task, where it downloads), and how full the Lead's conversation is.
 */

import { Button, Codicon, host, Textarea, useMutation, useQuery, useQueryClient, useValue } from '@hermes/plugin-sdk'
import { useState } from 'react'

import { $boardSlug, attachmentsKey, boardsKey, fetchBoardAttachments, updateBoard, useKanbanScope } from './api'
import { Panel } from './home-ui'
import { PANEL } from './panel-copy'
import { useProjectMeta } from './project-meta'
import type { BoardAttachment, KanbanBoard } from './types'
import { ago, errText } from './ui'

const c = PANEL.context

function fileIcon(file: BoardAttachment): string {
  const type = file.content_type ?? ''

  if (type.startsWith('image/')) {
    return 'file-media'
  }

  if (type === 'application/pdf') {
    return 'file-pdf'
  }

  return /\.(md|txt|csv|json|ya?ml)$/i.test(file.filename) ? 'file-text' : 'file'
}

const size = (bytes?: null | number) =>
  !bytes
    ? ''
    : bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / 1048576).toFixed(1)} MB`

function Brief() {
  const meta = useProjectMeta()
  const qc = useQueryClient()
  const scope = useKanbanScope()
  const [draft, setDraft] = useState<null | string>(null)
  const text = meta?.description?.trim() ?? ''

  const save = useMutation({
    mutationFn: (description: string) => updateBoard(meta!.slug, { description }),
    onError: err => host.notify({ kind: 'error', message: errText(err) }),
    onSuccess: () => {
      setDraft(null)
      host.notify({ kind: 'success', message: c.saved })
      void qc.invalidateQueries({ queryKey: boardsKey(scope) })
    }
  })

  return (
    <Panel
      action={
        draft === null && (
          <Button
            className="text-(--kanban-gold-ink) hover:text-(--kanban-gold-ink)"
            disabled={!meta}
            onClick={() => setDraft(text)}
            size="xs"
            variant="ghost"
          >
            {c.edit}
          </Button>
        )
      }
      icon="note"
      title={c.brief}
    >
      {draft === null ? (
        <p className="text-[0.8125rem] leading-relaxed whitespace-pre-wrap text-(--ui-text-secondary)">
          {text || c.briefEmpty}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <Textarea autoFocus onChange={event => setDraft(event.target.value)} rows={5} value={draft} />
          <div className="flex justify-end gap-1.5">
            <Button onClick={() => setDraft(null)} size="sm" variant="ghost">
              {c.cancel}
            </Button>
            <Button
              className="kanban-gold-button"
              disabled={save.isPending || draft.trim() === text}
              onClick={() => save.mutate(draft.trim())}
              size="sm"
            >
              {c.save}
            </Button>
          </div>
        </div>
      )}
    </Panel>
  )
}

function Files({ onOpen }: { onOpen: (id: string) => void }) {
  const scope = useKanbanScope()
  const slug = useValue($boardSlug)

  const { data } = useQuery({
    queryFn: fetchBoardAttachments,
    queryKey: attachmentsKey(scope, slug),
    refetchInterval: 60_000
  })

  const files = data?.attachments ?? []

  return (
    <Panel count={files.length} icon="files" title={c.files}>
      {files.length === 0 ? (
        <p className="text-xs text-(--ui-text-tertiary)">{c.filesEmpty}</p>
      ) : (
        <ul className="-mx-1 flex flex-col">
          {files.map(file => (
            <li key={file.id}>
              <button
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-left hover:bg-(--chrome-action-hover)"
                onClick={() => onOpen(file.task_id)}
                type="button"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-(--ui-bg-quaternary) text-(--ui-text-secondary)">
                  <Codicon name={fileIcon(file)} size="0.85rem" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[0.8125rem] text-foreground">{file.filename}</span>
                  <span className="truncate text-[0.6875rem] text-(--ui-text-tertiary)">
                    {[
                      file.task_title && c.fromTask(file.task_title),
                      file.uploaded_by && c.by(file.uploaded_by),
                      ago(file.created_at)
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <span className="shrink-0 text-[0.6875rem] tabular-nums text-(--ui-text-tertiary)">
                  {size(file.size)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function Folder() {
  const meta = useProjectMeta()
  const dir = meta?.default_workdir?.trim()

  return (
    <Panel icon="folder" title={c.folder}>
      <p className="truncate font-mono text-xs text-(--ui-text-secondary)" title={dir || undefined}>
        {dir || c.folderNone}
      </p>
    </Panel>
  )
}

function Memory() {
  const usage = useValue(host.state.focusedUsage)
  const pct = typeof usage?.context_percent === 'number' ? Math.round(usage.context_percent) : null

  return (
    <Panel icon="pulse" title={c.memory}>
      {pct === null ? (
        <p className="text-xs text-(--ui-text-tertiary)">{c.memoryUnknown}</p>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="h-1.5 overflow-hidden rounded-full bg-(--ui-bg-quaternary)">
            <div
              className="h-full rounded-full"
              style={{
                width: `${Math.min(100, Math.max(2, pct))}%`,
                background: pct > 80 ? 'var(--kanban-gold)' : 'var(--ui-text-secondary)'
              }}
            />
          </div>
          <p className="text-xs text-(--ui-text-tertiary)">{c.memoryLine(pct)}</p>
        </div>
      )}
    </Panel>
  )
}

export function BoardContext({ onOpen }: { board: KanbanBoard; onOpen: (id: string) => void }) {
  const meta = useProjectMeta()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-kanban-context="">
      <div className="mx-auto flex w-full max-w-[48rem] flex-col gap-3 px-4 pt-3 pb-5">
        <p className="text-[0.8125rem] text-(--ui-text-secondary)">{c.sub(meta?.name || meta?.slug || '')}</p>
        <Brief />
        <Files onOpen={onOpen} />
        <Folder />
        <Memory />
      </div>
    </div>
  )
}
