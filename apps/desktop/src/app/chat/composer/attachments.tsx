import { useStore } from '@nanostores/react'
import { useState } from 'react'

import { useSessionView } from '@/app/chat/session-view'
import { FileGlyphFor } from '@/app/library/file-glyph'
import { fileCategoryOf } from '@/app/library/file-types'
import { ImageLightbox } from '@/components/chat/zoomable-image'
import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { useImageDownload } from '@/hooks/use-image-download'
import { useI18n } from '@/i18n'
import { readDesktopFileDataUrlLocalFirst } from '@/lib/desktop-fs'
import { AlertCircle, AudioLines, FileText, FolderOpen, ImageIcon, Link, Loader2, Play, Terminal } from '@/lib/icons'
import { normalizeOrLocalPreviewTarget } from '@/lib/local-preview'
import { cn } from '@/lib/utils'
import type { ComposerAttachment } from '@/store/composer'
import { notifyError } from '@/store/notifications'
import { openPreview } from '@/store/preview'

/** Every chip is compact: the file's name and extension, size/type only when the upload failed. */
export function AttachmentList({
  attachments,
  onRemove
}: {
  attachments: ComposerAttachment[]
  onRemove?: (id: string) => void
}) {
  return (
    <div
      className="flex max-w-full flex-shrink-0 flex-wrap gap-1.5 px-1 pt-1 overflow-hidden"
      data-slot="composer-attachments"
    >
      {attachments.filter(Boolean).map(attachment => (
        <AttachmentPill
          attachment={attachment}
          key={attachment.occurrenceId ? `occ:${attachment.occurrenceId}` : attachment.id}
          onRemove={onRemove}
        />
      ))}
    </div>
  )
}

const KIND_ICONS = {
  audio: AudioLines,
  file: FileText,
  folder: FolderOpen,
  image: ImageIcon,
  terminal: Terminal,
  url: Link,
  video: Play
} as const

/** The pill's square: the image itself when one is cached, a file's type glyph, else the kind's icon, under the upload state. */
function AttachmentThumb({ attachment }: { attachment: ComposerAttachment }) {
  const Icon = KIND_ICONS[attachment.kind]
  const image = attachment.kind === 'image' ? attachment.thumbnailUrl || attachment.previewUrl : undefined
  const isFile = attachment.kind === 'file'

  return (
    <span
      className={cn(
        'relative grid shrink-0 place-items-center text-muted-foreground',
        isFile ? 'h-5 w-4' : 'size-5 overflow-hidden rounded-[4px] border border-border/55 bg-muted/35'
      )}
    >
      {image ? (
        <img alt={attachment.label} className="size-full object-cover" draggable={false} src={image} />
      ) : isFile ? (
        <FileGlyphFor className="h-full w-full" name={attachment.label} />
      ) : (
        <Icon className="size-3" />
      )}
      {attachment.uploadState === 'uploading' && (
        <span className="absolute inset-0 grid place-items-center bg-background/60 backdrop-blur-[1px]">
          <Loader2 className="size-3 animate-spin text-foreground/75" />
        </span>
      )}
      {attachment.uploadState === 'error' && (
        <span className="absolute inset-0 grid place-items-center bg-destructive/15">
          <AlertCircle className="size-3 text-destructive" />
        </span>
      )}
    </span>
  )
}

/** The chip's short name, its "PDF · Library" line and the tooltip that carries both with the full path. */
function chipText(attachment: ComposerAttachment, typeName: string | undefined) {
  const named = attachment.detail && attachment.detail !== attachment.label ? attachment.detail : undefined
  const detail = typeName ? (named ? `${typeName} · ${named}` : typeName) : named
  const shortLabel =
    attachment.kind === 'url' ? attachment.label : (attachment.label.split(/[\\/]/).pop() ?? attachment.label)
  const where = attachment.path || attachment.detail || attachment.label

  return { detail, shortLabel, tip: detail && detail !== where ? `${detail} — ${where}` : where }
}

/** The first of the image's paths that reads: upload may swap `path` for a gateway-side staged one while `detail`
 *  keeps the host path, so a chip that survived a failed send stays previewable on split filesystems. */
async function readFirstImage(candidates: (string | undefined)[]): Promise<string> {
  const paths = [...new Set(candidates.filter((path): path is string => Boolean(path)))]
  let lastError: unknown

  for (const path of paths) {
    try {
      const source = await readDesktopFileDataUrlLocalFirst(path)

      if (source) {
        return source
      }
    } catch (error) {
      lastError = error
    }
  }

  if (lastError) {
    throw lastError
  }

  return ''
}

function AttachmentPill({ attachment, onRemove }: { attachment: ComposerAttachment; onRemove?: (id: string) => void }) {
  const { t } = useI18n()
  const c = t.composer

  // The tile's cwd when this pill lives in a tile composer, not the primary's:
  // a relative attachment path has to resolve against its own session's root.
  const cwd = useStore(useSessionView().$cwd)
  const isUploading = attachment.uploadState === 'uploading'
  const hasUploadError = attachment.uploadState === 'error'

  const canPreview = attachment.kind !== 'folder' && attachment.kind !== 'terminal' && !isUploading

  // A file says what it is: "PDF · Library", not just where it came from.
  const typeName =
    attachment.kind === 'file' ? t.library.types[fileCategoryOf({ file_name: attachment.label, mime: '' })] : undefined
  const { detail, shortLabel, tip } = chipText(attachment, typeName)

  // Keep full image bytes out of composer state. New chips read their path only
  // when clicked; previewUrl remains a compatibility fallback for older drafts.
  const [loadedImageSrc, setLoadedImageSrc] = useState<string>()
  const lightboxSrc = attachment.kind === 'image' && !isUploading ? attachment.previewUrl || loadedImageSrc : undefined
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const { download, saving } = useImageDownload(lightboxSrc)

  async function openAttachment() {
    if (!canPreview) {
      return
    }

    if (attachment.kind === 'image') {
      try {
        let source = lightboxSrc || ''

        // Upload may replace `path` with a gateway-side staged path while
        // `detail` still carries the original host path. If submit then fails,
        // keep the surviving chip previewable across split-filesystem setups.
        if (!source) {
          source = await readFirstImage([attachment.path, attachment.detail])
        }

        if (!source) {
          throw new Error(c.couldNotPreview(attachment.label))
        }

        setLoadedImageSrc(source)
        setLightboxOpen(true)
      } catch (error) {
        notifyError(error, c.previewUnavailable)
      }

      return
    }

    const rawTarget =
      attachment.path ||
      attachment.detail ||
      attachment.refText?.replace(/^@(file|image|url):/, '') ||
      attachment.label ||
      ''

    const target = rawTarget.replace(/^`|`$/g, '')

    if (!target) {
      return
    }

    try {
      const preview = await normalizeOrLocalPreviewTarget(target, cwd || undefined)

      if (!preview) {
        throw new Error(c.couldNotPreview(attachment.label))
      }

      openPreview(preview)
    } catch (error) {
      notifyError(error, c.previewUnavailable)
    }
  }

  return (
    <>
      <Tip label={tip}>
        <div className="group/attachment relative min-w-0 shrink-0">
          <button
            aria-busy={isUploading || undefined}
            aria-label={canPreview ? c.previewLabel(attachment.label) : attachment.label}
            className={cn(
              'flex h-7 max-w-48 items-center gap-1.5 rounded-md border bg-background/50 pr-2 pl-1 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-colors disabled:cursor-default',
              hasUploadError
                ? 'border-destructive/45 hover:border-destructive/60'
                : 'border-border/60 hover:border-primary/35 hover:bg-accent/45'
            )}
            data-kind={attachment.kind}
            data-slot="composer-attachment"
            data-upload-error={hasUploadError ? '' : undefined}
            disabled={!canPreview}
            onClick={() => void openAttachment()}
            type="button"
          >
            <AttachmentThumb attachment={attachment} />
            <span
              className={cn(
                'min-w-0 truncate text-[0.72rem] leading-4 font-medium',
                hasUploadError ? 'text-destructive/90' : 'text-foreground/90'
              )}
            >
              {shortLabel}
            </span>
            {/* A failed upload is the one detail the chip still shows on its own line of sight. */}
            {hasUploadError && detail && (
              <span className="min-w-0 truncate text-[0.62rem] leading-4 text-destructive/80">{detail}</span>
            )}
          </button>
          {onRemove && (
            <button
              aria-label={c.removeAttachment(attachment.label)}
              className="absolute -right-1 -top-1 grid size-3.5 place-items-center rounded-full border border-border/70 bg-background text-muted-foreground opacity-0 shadow-xs transition hover:bg-accent hover:text-foreground group-hover/attachment:opacity-100 focus-visible:opacity-100"
              data-slot="composer-attachment-remove"
              onClick={() => onRemove(attachment.id)}
              type="button"
            >
              <Codicon name="close" size="0.625rem" />
            </button>
          )}
        </div>
      </Tip>
      {lightboxSrc && (
        <ImageLightbox
          alt={attachment.label}
          copy={t.desktop}
          onClick={download}
          onOpenChange={open => {
            setLightboxOpen(open)

            if (!open && !attachment.previewUrl) {
              setLoadedImageSrc(undefined)
            }
          }}
          open={lightboxOpen}
          saving={saving}
          src={lightboxSrc}
        />
      )}
    </>
  )
}

/** The last segment of a path-like label ("/Users/…/To-do list.md" → "To-do list.md"); other labels as they are. */
function baseName(label: string): string {
  return label.split(/[\\/]/).filter(Boolean).at(-1) ?? label
}
