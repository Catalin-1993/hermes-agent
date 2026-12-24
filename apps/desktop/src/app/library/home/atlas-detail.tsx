import { useStore } from '@nanostores/react'
import type * as React from 'react'
import { useEffect, useState } from 'react'

import { MemoryGlyph } from '@/components/memory/memory-card'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Loader } from '@/components/ui/loader'
import { useI18n } from '@/i18n'

import { $atlasMode, $atlasSelection, type AtlasSelection, fetchAtlasDetail } from './atlas-data'
import { SECTION_TITLE, when } from './atlas-side'
import { type GraphModel, nodeName } from './graph-model'
import { groupColor, GroupDot } from './graph-tools'
import { $graphView, setGraphView } from './graph-view'

type Record_ = Record<string, unknown>

const str = (value: unknown) => (typeof value === 'string' ? value : '')
const num = (value: unknown) => (typeof value === 'number' ? value : 0)
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/** The record's own text: fact texts carry " | When: … | Involving: …" tails, shown as fields instead. */
const mainText = (text: string) => text.split(' | ')[0]

/** One quiet line of facts: the label in the margin, the value beside it. */
function Row({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <>
      <dt className="text-(--ui-text-tertiary)">{label}</dt>
      <dd className="m-0 min-w-0 text-(--ui-text-primary)">{children}</dd>
    </>
  )
}

function Rows({ children }: { children: React.ReactNode }) {
  return (
    <dl className="mt-5 mb-0 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 border-t border-(--ui-stroke-quaternary) pt-4 text-xs leading-relaxed">
      {children}
    </dl>
  )
}

function Chips({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {items.map(item => (
        <span
          className="rounded-full bg-[color-mix(in_srgb,var(--memory-tint,var(--ui-accent))_12%,transparent)] px-2 py-0.5 text-[0.6875rem] text-(--ui-text-secondary)"
          key={item}
        >
          {item}
        </span>
      ))}
    </div>
  )
}

const longDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

function MemoryBody({ item }: { item: Record_ }) {
  const copy = useI18n().t.library.home
  const text = str(item.text)
  const tails = text.split(' | ').slice(1)
  const entities = list(item.entities).map(String)
  const date = str(item.mentioned_at || item.date)
  const context = str(item.context)

  return (
    <>
      <p className="m-0 text-[0.9375rem] leading-relaxed text-(--ui-text-primary)">{mainText(text)}</p>
      {tails.length > 0 && (
        <ul className="mt-2.5 mb-0 list-none space-y-0.5 p-0 text-xs leading-relaxed text-(--ui-text-tertiary)">
          {tails.map(line => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      <Rows>
        {date && <Row label={copy.detail.remembered}>{longDate(date)}</Row>}
        {context && context !== 'N/A' && <Row label={copy.detail.context}>{context}</Row>}
        {entities.length > 0 && (
          <Row label={copy.detail.entities}>
            <Chips items={entities} />
          </Row>
        )}
      </Rows>
    </>
  )
}

function EntityBody({ item }: { item: Record_ }) {
  const copy = useI18n().t.library.home

  const observations = list(item.observations)
    .map(row => (typeof row === 'string' ? row : str((row as Record_)?.text)))
    .filter(Boolean)

  return (
    <>
      <Rows>
        <Row label={copy.detail.mentions}>{num(item.mention_count)}</Row>
        {str(item.first_seen) && <Row label={copy.detail.firstSeen}>{longDate(str(item.first_seen))}</Row>}
        {str(item.last_seen) && <Row label={copy.detail.lastSeen}>{when(str(item.last_seen))}</Row>}
      </Rows>
      {observations.length > 0 && (
        <>
          <h4 className={`${SECTION_TITLE} mt-6`}>{copy.detail.observations}</h4>
          <ul className="m-0 list-none space-y-2.5 p-0 text-[0.8125rem] leading-relaxed text-(--ui-text-primary)">
            {observations.map(text => (
              <li
                className="border-l border-[color-mix(in_srgb,var(--memory-tint,var(--ui-accent))_45%,transparent)] pl-3"
                key={text}
              >
                {mainText(text)}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function DocumentBody({ item }: { item: Record_ }) {
  const copy = useI18n().t.library.home
  const params = (item.retain_params ?? {}) as Record_
  const text = str(item.original_text)

  return (
    <>
      <Rows>
        {str(params.context) && <Row label={copy.detail.context}>{str(params.context)}</Row>}
        <Row label={copy.detail.saved}>{longDate(str(item.updated_at || item.created_at))}</Row>
        <Row label={copy.detail.extracted}>{copy.memoriesCount(num(item.memory_unit_count))}</Row>
      </Rows>
      {text && (
        <>
          <h4 className={`${SECTION_TITLE} mt-6`}>{copy.detail.transcript}</h4>
          <div className="font-mono text-[0.75rem] leading-relaxed whitespace-pre-wrap text-(--ui-text-secondary)">
            {text}
          </div>
        </>
      )}
    </>
  )
}

const CONNECTED = 12

/** What the open record is linked to in the graph, strongest first: each opens in turn. */
function Connections({ model, selection }: { model: GraphModel; selection: AtlasSelection }) {
  const copy = useI18n().t.library.home
  const alone = useStore($graphView).around?.id === selection.id
  const near = model.neighbours.get(selection.id) ?? []

  if (!near.length) {
    return null
  }

  return (
    <>
      <h4 className={`${SECTION_TITLE} mt-6`}>{copy.detail.connected}</h4>
      <div className="-mx-2">
        {near.slice(0, CONNECTED).map(node => (
          <button
            className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-(--ui-text-primary) transition-colors hover:bg-(--ui-row-hover-background)"
            key={node.id}
            onClick={() => $atlasSelection.set({ id: node.id, kind: selection.kind, label: nodeName(node) })}
            type="button"
          >
            <GroupDot group={node.group} />
            <span className="min-w-0 flex-1 truncate">{nodeName(node)}</span>
            <span className="text-(--ui-text-quaternary) tabular-nums">{node.weight}</span>
          </button>
        ))}
      </div>
      <Button
        className="mt-3"
        onClick={() =>
          setGraphView({ around: alone ? null : { id: selection.id, label: selection.label }, group: null })
        }
        size="sm"
        variant="outline"
      >
        {alone ? copy.detail.showWhole : copy.detail.showAround}
      </Button>
    </>
  )
}

const BODY: Record<AtlasSelection['kind'], (props: { item: Record_ }) => React.ReactNode> = {
  document: DocumentBody,
  entity: EntityBody,
  memory: MemoryBody
}

/** One memory, entity or conversation in full, in the right column's place. */
export function AtlasDetail({ model }: { model: GraphModel | null }) {
  const copy = useI18n().t.library.home
  const selection = useStore($atlasSelection)
  const mode = useStore($atlasMode)
  const [item, setItem] = useState<null | Record_>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!selection) {
      return
    }

    let live = true

    setItem(null)
    setFailed(false)
    fetchAtlasDetail(selection.kind, selection.id).then(
      reply => live && (reply.item ? setItem(reply.item as Record_) : setFailed(true)),
      () => live && setFailed(true)
    )

    return () => {
      live = false
    }
  }, [selection])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && $atlasSelection.set(null)

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!selection) {
    return null
  }

  const Body = BODY[selection.kind]
  const node = model?.nodes.find(entry => entry.id === selection.id)
  const kind = selection.kind === 'entity' ? 'entities' : selection.kind === 'memory' ? mode : null
  // A memory or an entity wears its theme's colour, as in the graph; a conversation has none.
  const tint = node ? ({ '--memory-tint': groupColor(node.group) } as React.CSSProperties) : undefined
  const name = selection.kind === 'entity' ? str(item?.canonical_name) || selection.label : null

  return (
    <div className="library-home-detail flex size-full flex-col" style={tint}>
      <div className="flex items-center gap-2 pr-1 pb-1 pl-5">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[0.6875rem] font-medium text-[var(--memory-tint,var(--ui-text-tertiary))]">
          {kind && <MemoryGlyph mode={kind} />}
          {kind ? copy.modes[kind] : copy.detail.kinds[selection.kind]}
        </span>
        <Button aria-label={copy.detail.close} onClick={() => $atlasSelection.set(null)} size="icon-sm" variant="ghost">
          <Codicon name="close" size="0.875rem" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto pt-1 pr-2 pb-5 pl-5">
        {name && <h3 className="mt-0 mb-3 text-base font-semibold tracking-tight text-(--ui-text-primary)">{name}</h3>}
        {item ? (
          <>
            <Body item={item} />
            {model && <Connections model={model} selection={selection} />}
          </>
        ) : failed ? (
          <p className="m-0 text-xs text-(--ui-text-tertiary)">{copy.detail.failed}</p>
        ) : (
          <div className="grid h-32 place-items-center">
            <Loader />
          </div>
        )}
      </div>
    </div>
  )
}
