import type { DefaultReactSuggestionItem, SuggestionMenuProps } from '@blocknote/react'
import { type CSSProperties, Fragment, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'

/* The "+" / "/" block menu, drawn by the Library itself instead of BlockNote's: a quiet list (icon and name;
   the shortcut waits in the card) whose highlight glides from row to row, and beside it a card that shows what the block under the
   pointer or the arrow keys looks like, with a line on what it is for — the way Notion explains its blocks. */

/** A menu row: BlockNote's item, with the block's key kept so the preview knows what to draw. */
export type BlockMenuItem = DefaultReactSuggestionItem & { key?: string }

// The card waits this long before it first shows, so a pass of the pointer over the list does not flash it.
const PREVIEW_DELAY_MS = 260
const PREVIEW_WIDTH = 296
const PREVIEW_GAP = 8

export function BlockMenu({ items, loadingState, onItemClick, selectedIndex }: SuggestionMenuProps<BlockMenuItem>) {
  const [hovered, setHovered] = useState<null | number>(null)
  const [shown, setShown] = useState(false)
  const [side, setSide] = useState<'left' | 'right'>('right')
  const root = useRef<HTMLDivElement | null>(null)
  const list = useRef<HTMLDivElement | null>(null)
  const highlight = useRef<HTMLDivElement | null>(null)

  // The keys move the highlight; the pointer takes it back when it moves.
  const [keyedAt, setKeyedAt] = useState(selectedIndex)

  if (keyedAt !== selectedIndex) {
    setKeyedAt(selectedIndex)
    setHovered(null)
  }

  const usingKeys = hovered === null
  const active = hovered ?? selectedIndex ?? 0
  const item = items[active]

  // The highlight is one element that glides to the active row, rather than each row lighting on its own.
  useLayoutEffect(() => {
    const row = list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    const pill = highlight.current

    if (!row || !pill) {
      return
    }

    pill.style.transform = `translateY(${row.offsetTop}px)`
    pill.style.height = `${row.offsetHeight}px`
    pill.style.opacity = '1'

    if (usingKeys) {
      row.scrollIntoView({ block: 'nearest' })
    }
  }, [active, items, usingKeys])

  // The card shows once the owner lingers (or uses the keys), and stays while they move along the list.
  useEffect(() => {
    if (shown || !item) {
      return
    }

    const timer = window.setTimeout(() => setShown(true), PREVIEW_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [item, shown])

  // Beside the list where there is room: the right, else the left.
  useLayoutEffect(() => {
    const box = root.current?.getBoundingClientRect()

    if (box) {
      setSide(box.right + PREVIEW_GAP + PREVIEW_WIDTH > window.innerWidth - 8 ? 'left' : 'right')
    }
  }, [items.length])

  if (loadingState === 'loading-initial' || items.length === 0) {
    return null
  }

  let lastGroup: string | undefined

  return (
    <div className="library-block-menu" onPointerLeave={() => setHovered(null)} ref={root}>
      <div className="library-block-menu__list" ref={list} role="listbox">
        <div aria-hidden className="library-block-menu__highlight" ref={highlight} />
        {items.map((entry, index) => {
          const group = entry.group !== lastGroup ? entry.group : undefined

          lastGroup = entry.group

          return (
            <Fragment key={`${entry.group ?? ''}:${entry.title}`}>
              {group && <div className="library-block-menu__group">{group}</div>}
              <div
                aria-selected={index === active}
                className="library-block-menu__row"
                data-index={index}
                id={`library-block-menu-${index}`}
                onClick={() => onItemClick?.(entry)}
                onPointerMove={() => hovered !== index && setHovered(index)}
                role="option"
              >
                <span className="library-block-menu__icon">{entry.icon}</span>
                <span className="library-block-menu__title">{entry.title}</span>
              </div>
            </Fragment>
          )
        })}
      </div>
      {shown && item && (
        <aside
          aria-hidden
          className="library-block-menu__preview"
          data-side={side}
          style={{ '--library-block-preview-width': `${PREVIEW_WIDTH}px` } as CSSProperties}
        >
          {/* Keyed by the block, so each one fades in fresh instead of morphing from the last. */}
          <div className="library-block-menu__preview-body" key={item.key ?? item.title}>
            <div className="library-block-menu__sketch">
              <BlockSketch kind={item.key ?? ''} />
            </div>
            <div className="library-block-menu__preview-title">
              <span className="library-block-menu__icon">{item.icon}</span>
              {item.title}
              {item.badge && <kbd className="library-block-menu__badge">{item.badge}</kbd>}
            </div>
            {item.subtext && <p className="library-block-menu__preview-text">{item.subtext}</p>}
            <BlockDetails kind={item.key ?? ''} />
          </div>
        </aside>
      )}
    </div>
  )
}

/* ---- The small drawing of each block: grey bars for text, the block's own shape around them. ---- */

const Line = ({ w, strong = false }: { strong?: boolean; w: string }) => (
  <span className={cn('sk-line', strong && 'sk-line--strong')} style={{ width: w }} />
)

const Lines = ({ widths }: { widths: string[] }) => (
  <>
    {widths.map((w, i) => (
      <Line key={i} w={w} />
    ))}
  </>
)

const Row = ({ children, mark }: { children: ReactNode; mark: ReactNode }) => (
  <span className="sk-row">
    <span className="sk-mark">{mark}</span>
    {children}
  </span>
)

const heading = (size: number) => (
  <>
    <span className="sk-heading" style={{ height: `${size}px`, width: `${46 + size * 1.6}%` }} />
    <Lines widths={['92%', '78%']} />
  </>
)

const SKETCHES: Record<string, () => ReactNode> = {
  audio: () => (
    <span className="sk-media">
      <span className="sk-play" />
      <span className="sk-wave">
        {[5, 9, 14, 8, 12, 6, 10, 15, 7, 11, 5, 9].map((h, i) => (
          <span key={i} style={{ height: `${h}px` }} />
        ))}
      </span>
    </span>
  ),
  bullet_list: () => (
    <>
      {['70%', '84%', '58%'].map(w => (
        <Row key={w} mark={<span className="sk-dot" />}>
          <Line w={w} />
        </Row>
      ))}
    </>
  ),
  check_list: () => (
    <>
      <Row mark={<span className="sk-check sk-check--done" />}>
        <Line w="62%" />
      </Row>
      <Row mark={<span className="sk-check" />}>
        <Line w="78%" />
      </Row>
      <Row mark={<span className="sk-check" />}>
        <Line w="54%" />
      </Row>
    </>
  ),
  code_block: () => (
    <span className="sk-code">
      <span>
        <i style={{ width: '22%' }} />
        <i className="sk-accent" style={{ width: '30%' }} />
      </span>
      <span style={{ paddingLeft: '12%' }}>
        <i style={{ width: '40%' }} />
        <i className="sk-accent" style={{ width: '18%' }} />
      </span>
      <span>
        <i style={{ width: '14%' }} />
      </span>
    </span>
  ),
  divider: () => (
    <>
      <Lines widths={['88%', '64%']} />
      <span className="sk-rule" />
      <Lines widths={['80%', '52%']} />
    </>
  ),
  emoji: () => (
    <span className="sk-center">
      <span className="sk-emoji">😊</span>
    </span>
  ),
  file: () => (
    <span className="sk-file">
      <span className="sk-file-glyph" />
      <Line w="48%" />
    </span>
  ),
  heading: () => heading(14),
  heading_2: () => heading(11),
  heading_3: () => heading(8),
  image: () => (
    <span className="sk-image">
      <span className="sk-sun" />
      <span className="sk-hill" />
      <span className="sk-hill sk-hill--back" />
    </span>
  ),
  interactive: () => (
    <span className="sk-app">
      <span className="sk-app-bar">
        <i />
        <i />
        <i />
      </span>
      <span className="sk-app-body">
        <Line w="56%" />
        <span className="sk-button" />
      </span>
    </span>
  ),
  numbered_list: () => (
    <>
      {['72%', '58%', '80%'].map((w, i) => (
        <Row key={w} mark={<span className="sk-number">{i + 1}.</span>}>
          <Line w={w} />
        </Row>
      ))}
    </>
  ),
  page: () => (
    <span className="sk-page">
      <span className="sk-page-sheet">
        <Line strong w="56%" />
        <Lines widths={['86%', '72%', '80%']} />
      </span>
    </span>
  ),
  page_break: () => (
    <>
      <Lines widths={['84%', '62%']} />
      <span className="sk-rule sk-rule--dashed" />
      <Lines widths={['76%']} />
    </>
  ),
  paragraph: () => <Lines widths={['94%', '88%', '96%', '60%']} />,
  quote: () => (
    <span className="sk-quote">
      <Lines widths={['90%', '84%', '50%']} />
    </span>
  ),
  table: () => (
    <span className="sk-table">
      {Array.from({ length: 12 }, (_, i) => (
        <span className={i < 3 ? 'sk-table-head' : undefined} key={i} />
      ))}
    </span>
  ),
  toggle_list: () => (
    <>
      <Row mark={<span className="sk-caret sk-caret--open" />}>
        <Line strong w="54%" />
      </Row>
      <span className="sk-indent">
        <Lines widths={['80%', '62%']} />
      </span>
      <Row mark={<span className="sk-caret" />}>
        <Line strong w="44%" />
      </Row>
    </>
  ),
  video: () => (
    <span className="sk-media sk-media--video">
      <span className="sk-play sk-play--big" />
    </span>
  )
}

function BlockSketch({ kind }: { kind: string }) {
  // Deeper headings and toggled headings draw like the nearest plain heading.
  const draw =
    SKETCHES[kind] ??
    (kind.startsWith('toggle_heading')
      ? SKETCHES.toggle_list
      : kind.startsWith('heading')
        ? SKETCHES.heading_3
        : null) ??
    SKETCHES.paragraph

  return <div className="sk">{draw()}</div>
}

/** The longer word on a block under the card's one-liner: what it does, what it suits, and how to type it. Deeper
 *  headings fall back like their sketch does. */
function BlockDetails({ kind }: { kind: string }) {
  const copy = useI18n().t.library.editor.blockDetails
  const detail = copy.kinds[kind] ?? (kind.startsWith('heading') ? copy.kinds.heading_3 : undefined)

  if (!detail) {
    return null
  }

  return (
    <div className="library-block-menu__details">
      <p className="library-block-menu__about">{detail.about}</p>
      <div className="library-block-menu__detail-label">{copy.usesLabel}</div>
      <ul className="library-block-menu__uses">
        {detail.uses.map(use => (
          <li key={use}>{use}</li>
        ))}
      </ul>
      {detail.shortcut && (
        <div className="library-block-menu__shortcut">
          <span className="library-block-menu__detail-label">{copy.shortcutLabel}</span>
          <kbd>{detail.shortcut}</kbd>
        </div>
      )}
    </div>
  )
}
