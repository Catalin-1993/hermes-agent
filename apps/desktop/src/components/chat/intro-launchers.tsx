import { useStore } from '@nanostores/react'
import { type CSSProperties, useCallback, useMemo, useRef } from 'react'

import {
  CAPABILITIES_ROUTE,
  navigateToWorkspacePage,
  SIDEBAR_NAV_AREA,
  type SidebarNavContribution
} from '@/app/routes'
import { Codicon } from '@/components/ui/codicon'
import { useContributions } from '@/contrib/react/use-contributions'
import { useI18n } from '@/i18n'
import { $interfaceMode, shownInMode } from '@/store/interface-mode'
import { $projectTree, goToProject, openProjectCreate } from '@/store/projects'

import { type DriftPoint, useDrift, ZOOM_FULL_ATTR } from './intro-drift'

/* The two doors that ride the outer orbit, drawn like the memory clusters: the apps the owner has (every plugin that
   pairs a page with a sidebar row) and their projects. Each is a small galaxy whose stars are the items themselves:
   a click on one opens that app or project, and the last one adds (Browse connectors, New project). A drag spins
   the orbits and a hold zooms in, like the rest of the figure (intro-orbit.tsx owns the gesture). */

export type LauncherKind = 'apps' | 'projects'

export const LAUNCHER_KINDS: readonly LauncherKind[] = ['apps', 'projects']

interface AppItem {
  codicon: string
  id: string
  label: string
  path: string
}

interface ProjectItem {
  color: null | string
  id: string
  label: string
  sessions: number
}

function useApps(): AppItem[] {
  const contributions = useContributions(SIDEBAR_NAV_AREA)
  const mode = useStore($interfaceMode)

  return useMemo(
    () =>
      contributions
        .map(c => ({ c, data: c.data as Partial<SidebarNavContribution> | undefined }))
        .filter(({ data }) => Boolean(data?.path?.startsWith('/') && data.label))
        .map(({ c, data }) => ({
          codicon: data?.codicon || 'plug',
          id: c.id,
          label: data?.label ?? '',
          path: data?.path ?? '',
          tier: data?.tier
        }))
        .filter(shownInMode(mode)),
    [contributions, mode]
  )
}

function useProjects(): ProjectItem[] {
  const tree = useStore($projectTree)

  return useMemo(
    () =>
      tree
        .filter(node => !node.archived && !node.isNoProject)
        .map(node => ({ color: node.color ?? null, id: node.id, label: node.label, sessions: node.sessionCount })),
    [tree]
  )
}

/** How many of a door's items ride its burst, besides its last one (browse / new). */
const SHOWN = 8
/** Dust between a door's items, so it reads as a small galaxy like the memory's. */
const DUST = 22
/** The burst leaves its foot clear for the door's name: items keep to this arc (degrees, 0 = right, clockwise). */
const ARC_FROM = 125
const ARC_SPAN = 290

/** How far the passing pointer pushes an item or a mote, and from how near, in pixels. */
const DRIFT_PUSH = 6
const DRIFT_RADIUS = 36

/** A stable 0–1 value per string, so a door's burst looks the same every time. */
function hash(value: string): number {
  let h = 2166136261

  for (let i = 0; i < value.length; i += 1) {
    h = Math.imul(h ^ value.charCodeAt(i), 16777619)
  }

  return ((h >>> 0) % 10000) / 10000
}

/** Front a page the way the sidebar does, without needing the router here (the app routes on the hash). */
const openPage = (path: string) =>
  navigateToWorkspacePage(to => {
    window.location.hash = `#${to}`
  }, path)

interface Item {
  /** The door's own last item — browse or add — drawn as an open ring rather than a star. */
  extra?: boolean
  glyph: null | string
  id: string
  label: string
  open: () => void
  tint: null | string
}

interface Satellite extends Item {
  x: number
  y: number
}

/** The items spread round the hub, well apart: evenly over the arc, each nudged a little off its place. */
function spread(items: Item[], half: number): Satellite[] {
  const step = ARC_SPAN / Math.max(items.length, 1)

  return items.map((item, i) => {
    const angle = ((ARC_FROM + step * (i + 0.5) + (hash(`${item.id}:a`) - 0.5) * step * 0.5) * Math.PI) / 180
    const distance = half * (0.56 + 0.34 * hash(`${item.id}:d`))

    return { ...item, x: Math.cos(angle) * distance, y: Math.sin(angle) * distance }
  })
}

function useItems(kind: LauncherKind): Item[] {
  const { t } = useI18n()
  const apps = useApps()
  const projects = useProjects()

  return useMemo(
    () =>
      kind === 'apps'
        ? [
            ...apps.slice(0, SHOWN).map(app => ({
              glyph: app.codicon,
              id: app.id,
              label: app.label,
              open: () => openPage(app.path),
              tint: null
            })),
            {
              extra: true,
              glyph: 'plug',
              id: 'apps:browse',
              label: t.introLaunchers.browseConnectors,
              open: () => openPage(CAPABILITIES_ROUTE),
              tint: null
            }
          ]
        : [
            ...projects.slice(0, SHOWN).map(project => ({
              glyph: null,
              id: project.id,
              label:
                project.sessions > 0 ? `${project.label} · ${t.introLaunchers.chats(project.sessions)}` : project.label,
              open: () => goToProject(project.id),
              tint: project.color
            })),
            {
              extra: true,
              glyph: 'add',
              id: 'projects:new',
              label: t.introLaunchers.newProject,
              open: openProjectCreate,
              tint: null
            }
          ],
    [apps, kind, projects, t]
  )
}

interface LauncherProps {
  /** Whether the press that ends in this click was a spin or a hold: then the click does nothing. */
  isGestureClick: () => boolean
  kind: LauncherKind
  /** The burst's width in pixels, measured against the figure. */
  span: number
}

/** One door, drawn like a memory cluster: a small lit hub with the kind's glyph, its items spread round it as a
 *  burst with rays and dust, and its name under the hub. Quiet and near-monochrome at rest; its colour comes up
 *  under the pointer. Each item is a button with its name on hover. */
export function IntroLauncher({ isGestureClick, kind, span }: LauncherProps) {
  const { t } = useI18n()
  const items = useItems(kind)
  const label = kind === 'apps' ? t.introLaunchers.apps : t.introLaunchers.projects
  const half = span / 2
  const satellites = useMemo(() => spread(items, half), [half, items])

  const dust = useMemo(
    () =>
      Array.from({ length: DUST }, (_, i) => {
        const angle = hash(`${kind}-dust-${i}`) * Math.PI * 2
        const distance = half * (0.22 + 0.74 * Math.sqrt(hash(`${kind}-dust-d-${i}`)))

        return {
          r: 0.8 + hash(`${kind}-dust-r-${i}`) * 1.4,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance
        }
      }),
    [half, kind]
  )

  const ref = useRef<HTMLDivElement>(null)
  const points = useMemo(() => [...satellites, ...dust], [dust, satellites])

  const toLocal = useCallback(
    (clientX: number, clientY: number) => {
      const box = ref.current?.getBoundingClientRect()

      // Up close the items hold still, so the pointer can reach the one it wants.
      if (!box || ref.current?.closest(`[${ZOOM_FULL_ATTR}]`)) {
        return null
      }

      // The door is scaled by its depth on the orbits and by the zoom: read the pointer at the door's own size.
      const scale = box.width / span
      const x = (clientX - (box.left + box.width / 2)) / scale
      const y = (clientY - (box.top + box.height / 2)) / scale

      return Math.hypot(x, y) < half * 1.2 ? { x, y } : null
    },
    [half, span]
  )

  const apply = useCallback(
    (offsets: readonly DriftPoint[]) => {
      const door = ref.current

      if (!door) {
        return
      }

      const at = (i: number) => ({ x: points[i].x + offsets[i].x, y: points[i].y + offsets[i].y })

      door.querySelectorAll<HTMLElement>('.intro-launcher-satellite').forEach((element, i) => {
        element.style.translate = `calc(-50% + ${offsets[i].x.toFixed(2)}px) calc(-50% + ${offsets[i].y.toFixed(2)}px)`
      })
      door.querySelectorAll<SVGCircleElement>('.intro-launcher-dust').forEach((mote, i) => {
        const offset = offsets[satellites.length + i]

        mote.setAttribute('transform', `translate(${offset.x.toFixed(2)} ${offset.y.toFixed(2)})`)
      })
      door.querySelectorAll<SVGLineElement>('.intro-launcher-ray').forEach((line, i) => {
        const end = at(i)

        line.setAttribute('x2', end.x.toFixed(2))
        line.setAttribute('y2', end.y.toFixed(2))
      })
      door.querySelectorAll<SVGLineElement>('.intro-launcher-link').forEach((line, i) => {
        const a = at(i)
        const b = at(i + 1)

        line.setAttribute('x1', a.x.toFixed(2))
        line.setAttribute('y1', a.y.toFixed(2))
        line.setAttribute('x2', b.x.toFixed(2))
        line.setAttribute('y2', b.y.toFixed(2))
      })
    },
    [points, satellites.length]
  )

  useDrift({ apply, base: points, push: DRIFT_PUSH, radius: DRIFT_RADIUS, toLocal })

  return (
    <div
      aria-label={label}
      className="intro-launcher"
      data-kind={kind}
      ref={ref}
      role="group"
      style={{ height: span, width: span }}
    >
      <svg aria-hidden className="intro-launcher-burst" viewBox={`${-half} ${-half} ${span} ${span}`}>
        <defs>
          <radialGradient id={`intro-launcher-halo-${kind}`}>
            <stop offset="0" stopOpacity="0.2" style={{ stopColor: 'var(--intro-launcher-tint)' }} />
            <stop offset="1" stopOpacity="0" style={{ stopColor: 'var(--intro-launcher-tint)' }} />
          </radialGradient>
        </defs>
        <circle className="intro-launcher-halo" fill={`url(#intro-launcher-halo-${kind})`} r={half * 0.98} />
        {satellites.map(satellite => (
          <line
            className="intro-launcher-ray"
            key={`ray-${satellite.id}`}
            x1="0"
            x2={satellite.x}
            y1="0"
            y2={satellite.y}
          />
        ))}
        {satellites.slice(1).map((satellite, i) => (
          <line
            className="intro-launcher-link"
            key={`link-${satellite.id}`}
            x1={satellites[i].x}
            x2={satellite.x}
            y1={satellites[i].y}
            y2={satellite.y}
          />
        ))}
        {dust.map((mote, i) => (
          <circle className="intro-launcher-dust" cx={mote.x} cy={mote.y} key={i} r={mote.r} />
        ))}
      </svg>
      <span aria-hidden className="intro-launcher-orb">
        <span className="intro-launcher-rim" />
        <Codicon className="intro-launcher-glyph" name={kind === 'apps' ? 'extensions' : 'folder-library'} />
      </span>
      <span aria-hidden className="intro-launcher-label">
        {label}
      </span>
      {satellites.map(satellite => (
        <button
          aria-label={satellite.label}
          className="intro-launcher-satellite"
          data-extra={satellite.extra || undefined}
          data-label={satellite.label}
          // Below its star when it sits in the burst's top half, above it otherwise: the name points outward.
          data-label-side={satellite.y < 0 ? 'top' : 'bottom'}
          key={satellite.id}
          onClick={() => {
            if (!isGestureClick()) {
              satellite.open()
            }
          }}
          style={
            {
              left: half + satellite.x,
              top: half + satellite.y,
              ...(satellite.tint ? { '--intro-launcher-item-tint': satellite.tint } : {})
            } as CSSProperties
          }
          type="button"
        >
          {satellite.glyph && <Codicon name={satellite.glyph} />}
        </button>
      ))}
    </div>
  )
}
