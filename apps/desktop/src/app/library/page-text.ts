import type { LibraryItem } from './data'
import { parseDocument } from './page-schema'

/** The text without a first heading that only repeats the page's title, as Hermes often writes it. */
export function withoutTitle(markdown: string, title: string) {
  const [first, ...rest] = markdown.trimStart().split('\n')

  return title.trim() && first.trim() === `# ${title.trim()}` ? rest.join('\n').trimStart() : markdown
}

/** Whether a page holds nothing yet. Its blocks answer where it has them: a page of one interactive block has no
 *  text at all, and is not empty. */
export function isBlankPage({ content, markdown }: Pick<LibraryItem, 'content' | 'markdown'>): boolean {
  const blocks = parseDocument(content ?? null)

  return blocks
    ? blocks.every(({ children, content: words, type }) => {
        const written = Array.isArray(words) ? words.length > 0 : Boolean(words)

        return type === 'paragraph' && !written && !children?.length
      })
    : !markdown?.trim()
}
