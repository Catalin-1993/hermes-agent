import { useStore } from '@nanostores/react'
import { type KeyboardEvent, useId, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  dropdownMenuSectionLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { SearchField } from '@/components/ui/search-field'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'

import { $atlasSelection, type AtlasMode, selectionKindFor } from './atlas-data'
import { findNodes, type GraphModel, type GraphNode, GROUP_VARS, nodeName } from './graph-model'
import { $graphView, resetGraphView, setGraphView, toggleLinkKind } from './graph-view'

/** Kinds of link in the order they are offered. */
const LINK_KINDS = ['semantic', 'temporal', 'entity', 'causal', 'cooccurrence'] as const
const RESULTS = 8

export const groupColor = (group: null | number) =>
  group === null ? 'var(--ui-text-quaternary)' : `var(${GROUP_VARS[group % GROUP_VARS.length]})`

/** The dot that says which theme a record belongs to, as the graph draws it. */
export function GroupDot({ group }: { group: null | number }) {
  return <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: groupColor(group) }} />
}

interface GraphToolProps {
  mode: AtlasMode
  model: GraphModel
}

/** Find a record by its words; picking one brings it into view and opens it. */
export function GraphSearch({ mode, model }: GraphToolProps) {
  const copy = useI18n().t.library.home
  const listId = useId()
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(false)
  const found = findNodes(model.nodes, query, RESULTS)
  const showing = open && query.trim().length > 0

  const pick = (node: GraphNode) => {
    $atlasSelection.set({ id: node.id, kind: selectionKindFor(mode), label: nodeName(node) })
    setQuery('')
    setOpen(false)
  }

  const keys: Record<string, () => void> = {
    ArrowDown: () => setAt(i => Math.min(found.length - 1, i + 1)),
    ArrowUp: () => setAt(i => Math.max(0, i - 1)),
    Enter: () => found[at] && pick(found[at]),
    Escape: () => setQuery('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (showing && keys[event.key]) {
      event.preventDefault()
      // The open record listens for Escape too; this press only empties the field.
      event.stopPropagation()
      keys[event.key]()
    }
  }

  return (
    <div
      className="relative"
      onBlur={event => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onFocus={() => setOpen(true)}
    >
      <SearchField
        aria-label={copy.search}
        containerClassName="library-home-search"
        onChange={value => {
          setQuery(value)
          setAt(0)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
        placeholder={copy.search}
        value={query}
        variant="box"
      />
      {showing && (
        <div
          className="library-home-found absolute top-full right-0 z-10 mt-1.5 w-72 p-1"
          id={listId}
          // The field keeps the focus while a result is pressed, or the list would close first.
          onMouseDown={event => event.preventDefault()}
          role="listbox"
        >
          {found.map((node, i) => (
            <button
              aria-selected={i === at}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-(--ui-text-primary)',
                i === at && 'bg-(--ui-row-hover-background)'
              )}
              key={node.id}
              onClick={() => pick(node)}
              onPointerEnter={() => setAt(i)}
              role="option"
              tabIndex={-1}
              type="button"
            >
              <GroupDot group={node.group} />
              <span className="min-w-0 flex-1 truncate">{nodeName(node)}</span>
              <span className="text-(--ui-text-quaternary) tabular-nums">{node.weight}</span>
            </button>
          ))}
          {!found.length && <p className="m-0 px-2 py-1.5 text-xs text-(--ui-text-tertiary)">{copy.noMatch}</p>}
        </div>
      )}
    </div>
  )
}

/** What the graph draws: its names, and which kinds of link. */
export function GraphDisplayMenu({ model }: { model: GraphModel }) {
  const copy = useI18n().t.library.home
  const view = useStore($graphView)
  const kinds = LINK_KINDS.filter(kind => model.links.some(link => link.type === kind))
  const changed = view.hiddenKinds.length > 0 || view.group !== null || view.around !== null || !view.labels

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost">
          <Codicon name="settings" size="0.8125rem" />
          {copy.display}
          {changed && <span aria-hidden className="size-1.5 rounded-full bg-(--ui-accent)" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuCheckboxItem
          checked={view.labels}
          onCheckedChange={labels => setGraphView({ labels })}
          onSelect={event => event.preventDefault()}
        >
          {copy.showNames}
        </DropdownMenuCheckboxItem>
        {kinds.length > 1 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className={dropdownMenuSectionLabel}>{copy.linksShown}</DropdownMenuLabel>
            {kinds.map(kind => (
              <DropdownMenuCheckboxItem
                checked={!view.hiddenKinds.includes(kind)}
                key={kind}
                onCheckedChange={() => toggleLinkKind(kind)}
                onSelect={event => event.preventDefault()}
              >
                {copy.linkKinds[kind]}
              </DropdownMenuCheckboxItem>
            ))}
          </>
        )}
        {changed && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                resetGraphView()
                setGraphView({ labels: true })
              }}
            >
              <Codicon name="discard" size="0.8125rem" />
              {copy.showAll}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The themes, by colour and name: the graph's key, and the way to look at one alone. */
export function GraphLegend({ model }: { model: GraphModel }) {
  const copy = useI18n().t.library.home
  const { group } = useStore($graphView)

  return (
    <div className="flex items-start gap-4 pt-3 text-[0.6875rem] text-(--ui-text-tertiary)">
      <div aria-label={copy.themes} className="-ml-2 flex min-w-0 flex-1 flex-wrap items-center gap-0.5" role="group">
        {model.groups.map(
          ({ count, name }, i) =>
            count > 0 && (
              <button
                aria-pressed={group === i}
                className={cn(
                  'flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-(--ui-row-hover-background) hover:text-(--ui-text-primary)',
                  group === i && 'bg-(--ui-row-hover-background) text-(--ui-text-primary)',
                  group !== null && group !== i && 'opacity-55'
                )}
                key={name}
                onClick={() => setGraphView({ group: group === i ? null : i })}
                type="button"
              >
                <GroupDot group={i} />
                {name}
                <span className="text-(--ui-text-quaternary) tabular-nums">{count}</span>
              </button>
            )
        )}
      </div>
      <span className="shrink-0 py-1 tabular-nums">{copy.graphCount(model.nodes.length, model.links.length)}</span>
    </div>
  )
}
