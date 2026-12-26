import { Button } from '@/components/ui/button'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { notifyError } from '@/store/notifications'

import { bumpLibraryRevision, type LibraryItem, updateLibraryItem } from './data'
import type { PageEditorChange } from './page-editor'
import { isBlankPage } from './page-text'
import { LIBRARY_TEMPLATES, type LibraryTemplate } from './templates'

const READY_MADE = LIBRARY_TEMPLATES.filter(template => template.id !== 'blank')

interface PageStartProps {
  /** Writes what is still pending, so the template lands on the page as it stands. */
  before: () => Promise<void>
  item: LibraryItem
  onStarted: (saved: LibraryItem) => void
  title: string
  /** The page as last typed; null while it is as it was opened. */
  written: null | PageEditorChange
}

/** Under an empty page: ready-made pages to begin from, gone at the first word written. */
export function PageStart({ before, item, onStarted, title, written }: PageStartProps) {
  const copy = useI18n().t.library

  if (!isBlankPage(written ?? item)) {
    return null
  }

  // The page keeps the icon and the name it has; the template's fill in for missing ones.
  const start = async (template: LibraryTemplate) => {
    try {
      await before()

      const saved = await updateLibraryItem(item.id, {
        icon: item.icon || template.emoji,
        markdown: template.markdown(),
        title: title.trim() || copy.templates[template.id]
      })

      onStarted(saved)
      bumpLibraryRevision()
    } catch (error) {
      notifyError(error, copy.errors.save)
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-2" data-slot="library-page-start">
      <p className="m-0 text-xs text-(--ui-text-tertiary)">{copy.create.fromTemplate}</p>
      <div className="-ml-2 flex flex-wrap gap-1">
        {READY_MADE.map(template => (
          <Tip key={template.id} label={copy.templates.hints[template.id]}>
            <Button className="px-2 font-normal" onClick={() => void start(template)} size="sm" variant="ghost">
              <span aria-hidden>{template.emoji}</span>
              {copy.templates[template.id]}
            </Button>
          </Tip>
        ))}
      </div>
    </div>
  )
}
