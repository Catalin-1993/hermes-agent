import type { DefaultReactSuggestionItem, SuggestionMenuProps } from '@blocknote/react'
import { type CSSProperties, Fragment, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { useI18n } from '@/i18n'

/* The "+" / "/" block menu, drawn by the Library itself instead of BlockNote's: a quiet list (icon and name;
   the shortcut waits in the card) whose highlight glides from row to row, and beside it a card that shows what the block under the
   pointer or the arrow keys looks like, with a line on what it is for — the way Notion explains its blocks. */

/** A menu row: BlockNote's item, with the block's key kept so the preview knows what to draw. */
export type BlockMenuItem = DefaultReactSuggestionItem & { key?: string }

// The card waits this long before it first shows, so a pass of the pointer over the list does not flash it.
const PREVIEW_DELAY_MS = 260
const PREVIEW_WIDTH = 272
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
              <BlockSample kind={item.key ?? ''} />
            </div>
            {item.subtext && <p className="library-block-menu__preview-text">{item.subtext}</p>}
          </div>
        </aside>
      )}
    </div>
  )
}

/* ---- The preview of each block: a small sheet of paper with real content on it, as Notion shows its blocks. ---- */

type Samples = ReturnType<typeof useI18n>['t']['library']['editor']['blockSamples']

const Check = ({ done = false }: { done?: boolean }) => (
  <span className="bp-check" data-done={done || undefined}>
    {done && (
      <svg viewBox="0 0 12 12">
        <path d="M2.5 6.2 5 8.6l4.5-5" />
      </svg>
    )}
  </span>
)

const headingSample = (level: 1 | 2 | 3) => (s: Samples) => (
  <>
    <div className={`bp-h${level}`}>{level === 1 ? s.heading : level === 2 ? s.heading2 : s.heading3}</div>
    <p className="bp-text">{s.headingBody}</p>
  </>
)

const SAMPLES: Record<string, (s: Samples) => ReactNode> = {
  audio: s => (
    <div className="bp-audio">
      <span className="bp-play" />
      <div className="bp-audio-body">
        <span className="bp-strong">{s.audioTitle}</span>
        <span className="bp-progress">
          <i style={{ width: '32%' }} />
        </span>
      </div>
      <span className="bp-faint">{s.audioTime}</span>
    </div>
  ),
  bullet_list: s => (
    <ul className="bp-list">
      {s.bullets.map(text => (
        <li key={text}>
          <span className="bp-bullet" />
          {text}
        </li>
      ))}
    </ul>
  ),
  check_list: s => (
    <ul className="bp-list">
      {s.todos.map((text, index) => (
        <li data-done={index === 0 || undefined} key={text}>
          <Check done={index === 0} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  ),
  code_block: () => (
    <pre className="bp-code">
      <span className="bp-code-key">function</span> <span className="bp-code-fn">greet</span>(name) {'{'}
      {'\n  '}
      <span className="bp-code-key">return</span> <span className="bp-code-str">{'`Hello, ${name}!`'}</span>
      {'\n}'}
    </pre>
  ),
  divider: s => (
    <>
      <p className="bp-text">{s.dividerAbove}</p>
      <hr className="bp-rule" />
      <p className="bp-text">{s.dividerBelow}</p>
    </>
  ),
  emoji: () => (
    <div className="bp-emoji">
      {['😀', '🎉', '🚀', '💡', '✅', '🔥', '❤️', '👀'].map(glyph => (
        <span key={glyph}>{glyph}</span>
      ))}
    </div>
  ),
  file: s => (
    <div className="bp-file">
      <span className="bp-file-icon">PDF</span>
      <div className="bp-file-body">
        <span className="bp-strong">{s.fileName}</span>
        <span className="bp-faint">{s.fileMeta}</span>
      </div>
    </div>
  ),
  heading: headingSample(1),
  heading_2: headingSample(2),
  heading_3: headingSample(3),
  image: s => (
    <figure className="bp-figure">
      <div className="bp-image">
        <span className="bp-sun" />
        <span className="bp-hill bp-hill--back" />
        <span className="bp-hill" />
      </div>
      <figcaption className="bp-faint">{s.imageCaption}</figcaption>
    </figure>
  ),
  interactive: s => (
    <div className="bp-app">
      <span className="bp-strong">{s.appTitle}</span>
      {s.appFields.map(field => (
        <div className="bp-app-field" key={field.label}>
          <span className="bp-faint">{field.label}</span>
          <span className="bp-input">{field.value}</span>
        </div>
      ))}
      <div className="bp-app-result">
        <span>{s.appResult}</span>
        <span className="bp-strong">{s.appResultValue}</span>
      </div>
    </div>
  ),
  numbered_list: s => (
    <ol className="bp-list">
      {s.numbered.map((text, index) => (
        <li key={text}>
          <span className="bp-number">{index + 1}.</span>
          {text}
        </li>
      ))}
    </ol>
  ),
  page: s => (
    <>
      <p className="bp-text">{s.pageIntro}</p>
      {s.pageLinks.map(text => (
        <div className="bp-page-link" key={text}>
          <span className="bp-page-icon" />
          <span>{text}</span>
        </div>
      ))}
    </>
  ),
  page_break: s => (
    <>
      <p className="bp-text">{s.dividerAbove}</p>
      <div className="bp-break">
        <span>{s.pageBreak}</span>
      </div>
      <p className="bp-text">{s.dividerBelow}</p>
    </>
  ),
  paragraph: s => <p className="bp-text">{s.paragraph}</p>,
  quote: s => (
    <blockquote className="bp-quote">
      {s.quote}
      <span className="bp-faint">— {s.quoteBy}</span>
    </blockquote>
  ),
  table: s => (
    <table className="bp-table">
      <thead>
        <tr>
          {s.tableColumns.map(column => (
            <th key={column}>{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {s.tableRows.map(row => (
          <tr key={row.label}>
            <th>{row.label}</th>
            {row.values.map((value, index) => (
              <td key={index}>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
  toggle_list: s => (
    <>
      <div className="bp-toggle">
        <span className="bp-caret bp-caret--open" />
        <span className="bp-strong">{s.toggleOpen}</span>
      </div>
      <p className="bp-text bp-indent">{s.toggleAnswer}</p>
      <div className="bp-toggle">
        <span className="bp-caret" />
        <span className="bp-strong">{s.toggleClosed}</span>
      </div>
    </>
  ),
  video: s => (
    <div className="bp-video">
      <span className="bp-play bp-play--big" />
      <div className="bp-video-bar">
        <span className="bp-progress bp-progress--light">
          <i style={{ width: '30%' }} />
        </span>
        <span>{s.videoTime}</span>
      </div>
    </div>
  )
}

function sampleFor(kind: string): (s: Samples) => ReactNode {
  // Deeper headings and toggled headings draw like the nearest plain heading.
  if (SAMPLES[kind]) {
    return SAMPLES[kind]
  }

  if (kind.startsWith('toggle_heading')) {
    return SAMPLES.toggle_list
  }

  return kind.startsWith('heading') ? SAMPLES.heading_3 : SAMPLES.paragraph
}

function BlockSample({ kind }: { kind: string }) {
  const samples = useI18n().t.library.editor.blockSamples

  return <div className="bp">{sampleFor(kind)(samples)}</div>
}
