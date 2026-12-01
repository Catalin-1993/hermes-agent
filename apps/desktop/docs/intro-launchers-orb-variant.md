# Home doors — the "glass orb" variant (parked)

Status: parked on 2026-12-01 in favour of the galaxy-cluster look (the doors now read like the memory clusters
around the brain: a small hub, items spread round it as a burst, colour only under the pointer). Kept here so it can
come back as it was.

## What it looked like

- Each door (Apps, Projects) was a **lit glass bead**, 3.25rem: light from the top-left
  (`--intro-launcher-shine`), the door's tint pooling at its foot, a hairline tinted edge, a 6px tinted halo ring
  and a soft coloured drop shadow. No backdrop blur (it moves with the orbits).
- A **bright arc** ran round the bead's edge (a conic gradient masked to a 1.5px ring, turning every 7s).
- Its **first five items were moons** on a dashed mini-orbit of its own (turning every 48s): app glyphs in small
  glass discs, project colours as glowing dots.
- A **count badge** (tinted pill) at the top-right and a **name pill** under it.
- Always full colour: teal for Apps (`#0f766e` light / `#5eead4` dark), rose for Projects (`#be185d` / `#f9a8d4`).
- Hover/open: scales 1.1, edge and glow brighten. Arrival: fades in from blur and scale .6, staggered.
- Seats: the **near orbit** (orbit 0), Apps at 98°, Projects at 56° — low on the brain's front, over its lower body.
- Bodies riding the orbits with `front` (intro-orbit.tsx `OrbitBody`): never dimmed, scale 0.9–1.02 by depth,
  z-index above the memory.

In that version a click on a bead opened a menu (apps as a launcher grid, projects as a list). The menus have
since been removed: the doors' items are buttons themselves. The spin and the data sources (`sidebar.nav`
contributions; the project tree) are unchanged.

## Component (intro-launchers.tsx)

```tsx
/** The few first items, as moons around an orb: an app's glyph or a project's colour. */
const MOONS = 5

interface LauncherOrbProps {
  kind: LauncherKind
  onToggle: () => void
  open: boolean
}

/** One door: a glass orb with the kind's glyph, its count, a slow ring of moons and its name under it. */
export const LauncherOrb = forwardRef<HTMLButtonElement, LauncherOrbProps>(function LauncherOrb(
  { kind, onToggle, open },
  ref
) {
  const { t } = useI18n()
  const apps = useApps()
  const projects = useProjects()
  const count = kind === 'apps' ? apps.length : projects.length
  const label = kind === 'apps' ? t.introLaunchers.apps : t.introLaunchers.projects

  const moons =
    kind === 'apps'
      ? apps
          .slice(0, MOONS)
          .map(app => ({ id: app.id, node: <Codicon name={app.codicon} size="0.5rem" />, tint: null }))
      : projects.slice(0, MOONS).map(project => ({ id: project.id, node: null, tint: project.color }))

  return (
    <button
      aria-expanded={open}
      aria-haspopup="dialog"
      className="intro-launcher"
      data-kind={kind}
      data-open={open || undefined}
      onClick={onToggle}
      ref={ref}
      title={label}
      type="button"
    >
      <span className="intro-launcher-orb">
        <span aria-hidden className="intro-launcher-rim" />
        <span aria-hidden className="intro-launcher-moons">
          {moons.map((moon, i) => (
            <span
              className="intro-launcher-moon"
              key={moon.id}
              style={
                {
                  '--intro-launcher-moon-turn': `${(360 / Math.max(moons.length, 1)) * i}deg`,
                  ...(moon.tint ? { '--intro-launcher-moon-tint': moon.tint } : {})
                } as CSSProperties
              }
            >
              {moon.node}
            </span>
          ))}
        </span>
        <Codicon className="intro-launcher-glyph" name={kind === 'apps' ? 'extensions' : 'folder-library'} />
        {count > 0 && <span className="intro-launcher-count">{count}</span>}
      </span>
      <span className="intro-launcher-label">{label}</span>
    </button>
  )
})
```

## Styles (intro.css)

```css
/* ── The two doors: apps and projects, riding the near orbit in front of the brain ───────────────────── */

:root {
  --intro-launcher-apps: #0f766e;
  --intro-launcher-projects: #be185d;
  --intro-launcher-shine: rgb(255 255 255 / 0.9);
}

.dark {
  --intro-launcher-apps: #5eead4;
  --intro-launcher-projects: #f9a8d4;
  --intro-launcher-shine: rgb(255 255 255 / 0.22);
}

[data-kind='apps']:is(.intro-launcher, .intro-launcher-menu) {
  --intro-launcher-tint: var(--intro-launcher-apps);
}

[data-kind='projects']:is(.intro-launcher, .intro-launcher-menu) {
  --intro-launcher-tint: var(--intro-launcher-projects);
}

.intro-launcher-seat {
  position: absolute;
  top: 0;
  left: 0;
  translate: -50% -50%;
  animation: intro-launcher-in 1000ms cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: calc(900ms + var(--intro-orbit-i) * 160ms);
}

.intro-launcher {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.05rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ui-text-primary);
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
  -webkit-app-region: no-drag;
}

.intro-launcher:focus-visible {
  outline: none;
}

.intro-launcher:focus-visible .intro-launcher-orb {
  outline: 2px solid var(--intro-launcher-tint);
  outline-offset: 4px;
}

/* A lit glass bead: light from above, the tint pooling at its foot, a hairline edge and a soft coloured shadow.
   No backdrop blur: it moves with the orbits, and a blur would repaint every frame. */
.intro-launcher-orb {
  position: relative;
  display: grid;
  place-items: center;
  width: 3.25rem;
  height: 3.25rem;
  border-radius: 999px;
  color: var(--intro-launcher-tint);
  background:
    radial-gradient(120% 90% at 32% 12%, var(--intro-launcher-shine), transparent 46%),
    radial-gradient(
      90% 70% at 50% 108%,
      color-mix(in srgb, var(--intro-launcher-tint) 34%, transparent),
      transparent 70%
    ),
    var(--memory-card-bg);
  box-shadow:
    inset 0 1px 0 var(--intro-launcher-shine),
    inset 0 -10px 18px -12px color-mix(in srgb, var(--intro-launcher-tint) 60%, transparent),
    0 0 0 1px color-mix(in srgb, var(--intro-launcher-tint) 32%, transparent),
    0 0 0 6px color-mix(in srgb, var(--intro-launcher-tint) 6%, transparent),
    0 14px 30px -12px color-mix(in srgb, var(--intro-launcher-tint) 70%, transparent),
    0 2px 6px rgb(0 0 0 / 0.14);
  transition:
    scale 320ms cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 260ms ease;
}

.intro-launcher:is(:hover, [data-open]) .intro-launcher-orb {
  scale: 1.1;
  box-shadow:
    inset 0 1px 0 var(--intro-launcher-shine),
    inset 0 -10px 18px -10px color-mix(in srgb, var(--intro-launcher-tint) 75%, transparent),
    0 0 0 1px color-mix(in srgb, var(--intro-launcher-tint) 70%, transparent),
    0 0 0 7px color-mix(in srgb, var(--intro-launcher-tint) 12%, transparent),
    0 0 34px 2px color-mix(in srgb, var(--intro-launcher-tint) 45%, transparent),
    0 2px 6px rgb(0 0 0 / 0.14);
  transition: none;
}

.intro-launcher:active .intro-launcher-orb {
  scale: 0.96;
}

.intro-launcher-glyph {
  position: relative;
  font-size: 1.25rem !important;
  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--intro-launcher-tint) 55%, transparent));
}

/* A bright arc running round the bead's edge. */
.intro-launcher-rim {
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  background: conic-gradient(from 0deg, transparent 0 55%, var(--intro-launcher-tint) 78%, transparent 96%);
  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px));
  mask: radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1px));
  opacity: 0.85;
  animation: intro-launcher-turn 7s linear infinite;
}

/* The first few items, as moons on a small orbit of the bead's own. */
.intro-launcher-moons {
  position: absolute;
  inset: -0.6rem;
  border: 1px dashed color-mix(in srgb, var(--intro-launcher-tint) 22%, transparent);
  border-radius: 999px;
  animation: intro-launcher-turn 48s linear infinite;
  pointer-events: none;
}

.intro-launcher-moon {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 0.85rem;
  height: 0.85rem;
  margin: -0.425rem 0 0 -0.425rem;
  border-radius: 999px;
  color: var(--intro-launcher-tint);
  background: var(--memory-card-bg);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--intro-launcher-tint) 40%, transparent);
  transform: rotate(var(--intro-launcher-moon-turn)) translateX(2.225rem)
    rotate(calc(var(--intro-launcher-moon-turn) * -1));
}

.intro-launcher[data-kind='projects'] .intro-launcher-moon {
  width: 0.45rem;
  height: 0.45rem;
  margin: -0.225rem 0 0 -0.225rem;
  background: var(--intro-launcher-moon-tint, var(--intro-launcher-tint));
  box-shadow: 0 0 8px var(--intro-launcher-moon-tint, var(--intro-launcher-tint));
}

.intro-launcher-count {
  position: absolute;
  top: -0.15rem;
  right: -0.3rem;
  min-width: 1.1rem;
  height: 1.1rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  color: var(--ui-bg-editor, #fff);
  background: var(--intro-launcher-tint);
  font-size: 0.625rem;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  line-height: 1.1rem;
  box-shadow: 0 0 0 2px var(--memory-card-bg);
}

.intro-launcher-label {
  padding: 0.125rem 0.55rem;
  border-radius: 999px;
  color: var(--ui-text-secondary);
  background: color-mix(in srgb, var(--memory-card-bg) 78%, transparent);
  box-shadow: 0 0 0 1px var(--memory-card-stroke);
  font-size: 0.6875rem;
  font-weight: 560;
  letter-spacing: 0.04em;
  white-space: nowrap;
  transition: color 160ms ease;
}

.intro-launcher:is(:hover, [data-open]) .intro-launcher-label {
  color: var(--ui-text-primary);
  transition: none;
}
```
