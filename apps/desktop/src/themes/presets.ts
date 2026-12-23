/**
 * Built-in desktop themes. Names match the CLI skins / dashboard presets.
 * Add new themes here — no code changes needed elsewhere.
 *
 * The palette-bearing skins (nous, catppuccin, everforest, solarized) are forks
 * of their VS Code originals, converted by `buildThemeFromMarketplace` (see
 * ./install.ts) from the extensions below — the same path a Marketplace import
 * takes, so each is identical to installing the extension by hand and costs the
 * user neither the download nor the install step.
 *
 *   nous       ← github.github-vscode-theme   (Light Default / Dark Default)
 *   catppuccin ← Catppuccin.catppuccin-vsc    (Latte / Mocha)
 *   everforest ← sainnhe.everforest
 *   solarized  ← ryanolsonx.solarized
 *
 * Re-convert marketplace forks from the upstream extension rather than
 * hand-editing hexes; hand edits drift from upstream silently and can't be
 * re-derived. `nous-alt` is first-party — do not re-derive it from GitHub.
 */

import { THEME_PRESET_PALETTES } from '@hermes/shared'

import { EMOJI_FALLBACK, THAI_SANS_FALLBACK } from './font-stacks'
import { portalTheme } from './portal'
import { skinToDesktopTheme } from './skin'
import type { DesktopTheme, DesktopThemeTypography } from './types'

export { EMOJI_FALLBACK, THAI_SANS_FALLBACK } from './font-stacks'

const SYSTEM_SANS =
  '"Segoe WPC", "Segoe UI", -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", ' +
  `${THAI_SANS_FALLBACK}, system-ui, sans-serif, ` +
  EMOJI_FALLBACK
// Keep the bundled JetBrains Mono first in every mono fallback chain. Several
// theme display fonts (Courier Prime, IBM Plex Mono) do not cover Vietnamese /
// Latin Extended glyphs; falling directly to platform UI fonts makes code
// blocks visibly non-monospace. JetBrains Mono is bundled with the app and
// covers those glyphs, while the Linux fallbacks catch distros without it.
const SYSTEM_MONO =
  '"JetBrains Mono", "Cascadia Code", "Cascadia Mono", "DejaVu Sans Mono", "Liberation Mono", "Noto Sans Mono", ' +
  '"Noto Mono", "SF Mono", ui-monospace, Menlo, Monaco, Consolas, monospace, ' +
  EMOJI_FALLBACK

export const DEFAULT_TYPOGRAPHY: DesktopThemeTypography = { fontSans: SYSTEM_SANS, fontMono: SYSTEM_MONO }

/**
 * Nous — the canonical Hermes desktop identity, forked from the GitHub VS Code
 * theme (github.github-vscode-theme). Light is GitHub Light Default, dark is
 * GitHub Dark Default, both converted through the same path a Marketplace
 * install takes, so the palette here is byte-identical to importing the
 * extension yourself.
 *
 * Typography stays Hermes's own: a VS Code theme carries no font opinion, and
 * these are the stacks every skin has been rendering with.
 */
/**
 * GitHub — the upstream palette, unmodified.
 *
 * `nous` is a fork of this with its own accent, so shipping both keeps the
 * original available on its own terms instead of only existing as the thing
 * nous diverged from. Everything but the accent family is identical between
 * them; separate presets are what let nous's accent move without silently
 * redefining what "GitHub" means.
 */
export const githubTheme: DesktopTheme = {
  name: 'github',
  label: 'GitHub',
  description: 'GitHub Light Default and Dark Default',
  ...THEME_PRESET_PALETTES.github,
  typography: {
    fontSans: SYSTEM_SANS,
    fontMono: SYSTEM_MONO,
    fontUrl: 'https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&display=swap'
  },
  terminal: {
    foreground: '#1f2328',
    black: '#24292f',
    red: '#cf222e',
    green: '#116329',
    yellow: '#4d2d00',
    blue: '#0969da',
    magenta: '#8250df',
    cyan: '#1b7c83',
    white: '#6e7781',
    brightBlack: '#57606a',
    brightRed: '#a40e26',
    brightGreen: '#1a7f37',
    brightYellow: '#633c01',
    brightBlue: '#218bff',
    brightMagenta: '#a475f9',
    brightCyan: '#3192aa',
    brightWhite: '#8c959f'
  },
  darkTerminal: {
    foreground: '#e6edf3',
    black: '#484f58',
    red: '#ff7b72',
    green: '#3fb950',
    yellow: '#d29922',
    blue: '#58a6ff',
    magenta: '#bc8cff',
    cyan: '#39c5cf',
    white: '#b1bac4',
    brightBlack: '#6e7681',
    brightRed: '#ffa198',
    brightGreen: '#56d364',
    brightYellow: '#e3b341',
    brightBlue: '#79c0ff',
    brightMagenta: '#d2a8ff',
    brightCyan: '#56d4dd',
    brightWhite: '#ffffff'
  }
}

/** Catppuccin — Latte in light, Mocha in dark (Catppuccin.catppuccin-vsc). */

/**
 * Nous — the canonical Hermes desktop identity: GitHub's chrome carrying Nous
 * blue. Forked from github.github-vscode-theme (Light Default / Dark Default),
 * with only the accent family re-seeded; every neutral is upstream's.
 *
 * Two seeds, one blue. `#0053FD` is the brand color and reads at 5.4:1 on the
 * light sidebar, but only 3.6:1 on the near-black dark one — so dark carries
 * `#4a84fe`, the same hue (263°) lifted to clear AA at 5.9:1. The soft
 * surfaces below are mixed from those seeds in OKLab, which is what keeps a
 * saturated blue from drifting violet on its way to white.
 */
export const nousTheme: DesktopTheme = {
  name: 'nous',
  label: 'Nous',
  description: 'GitHub chrome, Nous blue accent',
  ...THEME_PRESET_PALETTES.nous,
  typography: {
    fontSans: SYSTEM_SANS,
    fontMono: SYSTEM_MONO,
    fontUrl: 'https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&display=swap'
  },
  terminal: {
    foreground: '#1f2328',
    black: '#24292f',
    red: '#cf222e',
    green: '#116329',
    yellow: '#4d2d00',
    blue: '#0969da',
    magenta: '#8250df',
    cyan: '#1b7c83',
    white: '#6e7781',
    brightBlack: '#57606a',
    brightRed: '#a40e26',
    brightGreen: '#1a7f37',
    brightYellow: '#633c01',
    brightBlue: '#218bff',
    brightMagenta: '#a475f9',
    brightCyan: '#3192aa',
    brightWhite: '#8c959f'
  },
  darkTerminal: {
    foreground: '#e6edf3',
    black: '#484f58',
    red: '#ff7b72',
    green: '#3fb950',
    yellow: '#d29922',
    blue: '#58a6ff',
    magenta: '#bc8cff',
    cyan: '#39c5cf',
    white: '#b1bac4',
    brightBlack: '#6e7681',
    brightRed: '#ffa198',
    brightGreen: '#56d364',
    brightYellow: '#e3b341',
    brightBlue: '#79c0ff',
    brightMagenta: '#d2a8ff',
    brightCyan: '#56d4dd',
    brightWhite: '#ffffff'
  }
}

/** Catppuccin — Latte in light, Mocha in dark (Catppuccin.catppuccin-vsc). */
export const catppuccinTheme: DesktopTheme = {
  name: 'catppuccin',
  label: 'Catppuccin',
  description: 'Soothing pastels — Latte and Mocha',
  ...THEME_PRESET_PALETTES.catppuccin,
  terminal: {
    foreground: '#4c4f69',
    cursor: '#dc8a78',
    selectionBackground: '#acb0be',
    black: '#5c5f77',
    red: '#d20f39',
    green: '#40a02b',
    yellow: '#df8e1d',
    blue: '#1e66f5',
    magenta: '#ea76cb',
    cyan: '#179299',
    white: '#acb0be',
    brightBlack: '#6c6f85',
    brightRed: '#de293e',
    brightGreen: '#49af3d',
    brightYellow: '#eea02d',
    brightBlue: '#456eff',
    brightMagenta: '#fe85d8',
    brightCyan: '#2d9fa8',
    brightWhite: '#bcc0cc'
  },
  darkTerminal: {
    foreground: '#cdd6f4',
    cursor: '#f5e0dc',
    selectionBackground: '#585b70',
    black: '#45475a',
    red: '#f38ba8',
    green: '#a6e3a1',
    yellow: '#f9e2af',
    blue: '#89b4fa',
    magenta: '#f5c2e7',
    cyan: '#94e2d5',
    white: '#a6adc8',
    brightBlack: '#585b70',
    brightRed: '#f37799',
    brightGreen: '#89d88b',
    brightYellow: '#ebd391',
    brightBlue: '#74a8fc',
    brightMagenta: '#f2aede',
    brightCyan: '#6bd7ca',
    brightWhite: '#bac2de'
  }
}

/** Everforest — warm, low-contrast forest greens (sainnhe.everforest). */
export const everforestTheme: DesktopTheme = {
  name: 'everforest',
  label: 'Everforest',
  description: 'Warm, low-contrast forest greens',
  ...THEME_PRESET_PALETTES.everforest,
  terminal: {
    foreground: '#5c6a72',
    cursor: '#5c6a72',
    black: '#5c6a72',
    red: '#f85552',
    green: '#8da101',
    yellow: '#dfa000',
    blue: '#3a94c5',
    magenta: '#df69ba',
    cyan: '#35a77c',
    white: '#939f91',
    brightBlack: '#5c6a72',
    brightRed: '#f85552',
    brightGreen: '#8da101',
    brightYellow: '#dfa000',
    brightBlue: '#3a94c5',
    brightMagenta: '#df69ba',
    brightCyan: '#35a77c',
    brightWhite: '#f4f0d9'
  },
  darkTerminal: {
    foreground: '#d3c6aa',
    cursor: '#d3c6aa',
    black: '#343f44',
    red: '#e67e80',
    green: '#a7c080',
    yellow: '#dbbc7f',
    blue: '#7fbbb3',
    magenta: '#d699b6',
    cyan: '#83c092',
    white: '#d3c6aa',
    brightBlack: '#859289',
    brightRed: '#e67e80',
    brightGreen: '#a7c080',
    brightYellow: '#dbbc7f',
    brightBlue: '#7fbbb3',
    brightMagenta: '#d699b6',
    brightCyan: '#83c092',
    brightWhite: '#d3c6aa'
  }
}

/** Solarized — Ethan Schoonover's fixed-contrast pair (ryanolsonx.solarized). */
export const solarizedTheme: DesktopTheme = {
  name: 'solarized',
  label: 'Solarized',
  description: 'Fixed-contrast light and dark',
  ...THEME_PRESET_PALETTES.solarized,
  terminal: {
    foreground: '#657b83',
    black: '#657b83',
    red: '#dc322f',
    green: '#859900',
    yellow: '#b58900',
    blue: '#268bd2',
    magenta: '#d33682',
    cyan: '#2aa198',
    white: '#eee8d5',
    brightBlack: '#657b83',
    brightRed: '#cb4b16',
    brightGreen: '#859900',
    brightYellow: '#657b83',
    brightBlue: '#839496',
    brightMagenta: '#6c71c4',
    brightCyan: '#93a1a1',
    brightWhite: '#eee8d5'
  },
  darkTerminal: {
    foreground: '#839496',
    cursor: '#ffffff',
    selectionBackground: '#ffffff40',
    black: '#14181d',
    red: '#dc322f',
    green: '#859900',
    yellow: '#b58900',
    blue: '#268bd2',
    magenta: '#d33682',
    cyan: '#2aa198',
    white: '#e5e5e5',
    brightBlack: '#676767',
    brightRed: '#dc322f',
    brightGreen: '#859900',
    brightYellow: '#b58900',
    brightBlue: '#268bd2',
    brightMagenta: '#d33682',
    brightCyan: '#2aa198',
    brightWhite: '#e5e5e5'
  }
}

/**
 * Nous Alt — the hand-authored Nous from before the GitHub fork. Light is
 * glass neutrals with brand blue; dark is cream on mission-blue.
 */
export const nousAltTheme: DesktopTheme = {
  name: 'nous-alt',
  label: 'Nous Alt',
  description: 'Glass neutrals, cream on mission-blue',
  ...THEME_PRESET_PALETTES['nous-alt'],
  typography: {
    fontSans: SYSTEM_SANS,
    fontMono: SYSTEM_MONO,
    fontUrl: 'https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&display=swap'
  }
}

// The converter's input: the keys it reads from `hermes_cli/skin_engine.py`'s
// `default` skin. Light is that skin's `light_colors` overlay (its goldenrod
// ladder for white backgrounds; `banner_border` is not overridden there) with
// one change: the ink. The CLI's `#5C4718` is a single-weight terminal color,
// but Desktop sets secondary and tertiary text at 74% / 54% of it, which left
// them at 4.2:1 / 2.7:1. A deeper ink of the same brown gives 6.5:1 / 3.5:1,
// the levels Nous Light has.
const CLASSIC_DARK_SKIN_COLORS = {
  status_bar_bg: '#1a1a2e',
  banner_text: '#FFF8DC',
  ui_accent: '#FFBF00',
  banner_border: '#CD7F32',
  banner_dim: '#B8860B',
  ui_error: '#ef5350',
  completion_menu_bg: '#1a1a2e'
}

const CLASSIC_LIGHT_SKIN_COLORS = {
  status_bar_bg: '#F5F5F5',
  banner_text: '#2B2109',
  ui_accent: '#D89B04',
  banner_border: '#CD7F32',
  banner_dim: '#B8860B',
  ui_error: '#C62828',
  completion_menu_bg: '#F5F5F5'
}

const classicPalette = (colors: Record<string, string>) => skinToDesktopTheme({ name: 'classic', colors })!.colors

/**
 * Classic Hermes — the CLI's stock `default` skin (gold on navy), offered as a
 * Desktop pick under its OWN id. Never `default`: stock config ships
 * `display.skin: default`, and Desktop reads that as "no pick" (→ nous), so a
 * user only ever gets Classic by choosing it (#76579). Both palettes go through
 * the converter a backend skin takes, so each mode paints what the CLI paints
 * in a dark or light terminal.
 */
export const classicTheme: DesktopTheme = {
  name: 'classic',
  label: 'Classic Hermes',
  description: "Gold on navy, the CLI's original look",
  colors: classicPalette(CLASSIC_LIGHT_SKIN_COLORS),
  darkColors: classicPalette(CLASSIC_DARK_SKIN_COLORS)
}

/**
 * Midnight — deep blue-violet, near-monotone. Dark only: it has no light
 * palette because the whole idea is the dark end of the spectrum.
 */
export const midnightTheme: DesktopTheme = {
  name: 'midnight',
  label: 'Midnight',
  description: 'Deep blue-violet with cool accents',
  ...THEME_PRESET_PALETTES.midnight,
  typography: {
    fontMono: `"JetBrains Mono", ${SYSTEM_MONO}`,
    fontUrl: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap'
  }
}

export const emberTheme: DesktopTheme = {
  name: 'ember',
  label: 'Ember',
  description: 'Warm crimson and bronze — forge vibes',
  ...THEME_PRESET_PALETTES.ember,
  typography: {
    fontMono: `"IBM Plex Mono", ${SYSTEM_MONO}`,
    fontUrl: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&display=swap'
  }
}

/** Clean grayscale. Matches the CLI mono skin and dashboard mono theme. */
export const monoTheme: DesktopTheme = {
  name: 'mono',
  label: 'Mono',
  description: 'Clean grayscale — minimal and focused',
  ...THEME_PRESET_PALETTES.mono
}

/**
 * Noir — pure black and graphite, every surface a true neutral. Dark is the reason it exists:
 * #000000 window canvas, #09090b stage and sidebar, #141416 floating surfaces, with no hue mixed
 * into any of them. The light pair is the same discipline at the other end (white window, zinc
 * neutrals). It is a custom skin like every non-Portal theme, so the redesign paints it from these
 * seeds through [data-custom-skin] with no special case.
 */
export const noirTheme: DesktopTheme = {
  name: 'noir',
  label: 'Noir',
  description: 'Pure black and graphite — a true neutral, zero tint',
  colors: {
    background: '#fafafa',
    foreground: '#181818',
    card: '#ffffff',
    cardForeground: '#181818',
    muted: '#f4f4f4',
    mutedForeground: '#525252',
    popover: '#ffffff',
    popoverForeground: '#181818',
    primary: '#181818',
    primaryForeground: '#fafafa',
    secondary: '#e4e4e4',
    secondaryForeground: '#181818',
    accent: '#f4f4f4',
    accentForeground: '#181818',
    border: '#d4d4d4',
    input: '#e4e4e4',
    ring: '#181818',
    destructive: '#b91c1c',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#f4f4f4',
    sidebarBorder: '#e4e4e4',
    userBubble: '#eeeeee',
    userBubbleBorder: '#e4e4e4'
  },
  darkColors: {
    background: '#09090b',
    foreground: '#f5f5f5',
    card: '#101010',
    cardForeground: '#f5f5f5',
    muted: '#181818',
    mutedForeground: '#a1a1a1',
    popover: '#141416',
    popoverForeground: '#f5f5f5',
    primary: '#fafafa',
    primaryForeground: '#09090b',
    secondary: '#1f1f1f',
    secondaryForeground: '#e4e4e4',
    accent: '#232323',
    accentForeground: '#f5f5f5',
    border: '#272727',
    input: '#333333',
    ring: '#fafafa',
    destructive: '#f87171',
    destructiveForeground: '#09090b',
    sidebarBackground: '#09090b',
    sidebarBorder: '#1f1f1f',
    userBubble: '#141416',
    userBubbleBorder: '#141416'
  },
  // The redesign's window canvas (rails and band) is the one surface the theme's background seed does
  // not reach: Portal supplies it as --portal-skin-window and Noir keeps the promise of its name.
  customCSS: `
    :root {
      --portal-skin-window: #ffffff;
    }
    :root.dark {
      --portal-skin-window: #000000;
    }
  `
}

/** Neon green on black. Matches the CLI cyberpunk skin and dashboard theme. */
export const cyberpunkTheme: DesktopTheme = {
  name: 'cyberpunk',
  label: 'Cyberpunk',
  description: 'Neon green on black — matrix terminal',
  ...THEME_PRESET_PALETTES.cyberpunk,
  typography: {
    fontMono: `"Courier New", Courier, ${SYSTEM_MONO}`,
    fontSans: `"Courier New", Courier, ${THAI_SANS_FALLBACK}, ${SYSTEM_MONO}`
  }
}

/** Cool slate blue for developers. Matches the CLI slate skin. */
export const slateTheme: DesktopTheme = {
  name: 'slate',
  label: 'Slate',
  description: 'Cool slate blue — focused developer theme',
  ...THEME_PRESET_PALETTES.slate,
  typography: {
    fontMono: `"JetBrains Mono", ${SYSTEM_MONO}`
  }
}

// ── Rail-gradient themes: the reading surface flush and deep, the side rails
//    lit from the top and settling towards the bottom (`sidebarTop/Bottom`).

const PREMIUM_DARK_BASE = {
  destructive: '#ef5f55',
  destructiveForeground: '#ffffff'
}

/** Frost — a pale blue frame, as of ice, around white paper; slate at night. Ink, not colour, fills a button. */
export const frostTheme: DesktopTheme = {
  name: 'frost',
  label: 'Frost',
  description: 'A pale blue frame around white paper; slate at night',
  colors: {
    background: '#ffffff',
    foreground: '#141a1e',
    card: '#ffffff',
    cardForeground: '#141a1e',
    muted: '#f0f5f8',
    mutedForeground: '#4a565e',
    popover: '#ffffff',
    popoverForeground: '#141a1e',
    primary: '#141a1e',
    primaryForeground: '#ffffff',
    secondary: '#eef4f7',
    secondaryForeground: '#141a1e',
    accent: '#eef4f7',
    accentForeground: '#141a1e',
    border: '#e4eaed',
    input: '#dde5e9',
    ring: '#1f6fb5',
    midground: '#1f6fb5',
    destructive: '#c0344d',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#b4d3e0',
    sidebarBorder: '#a3c2cf',
    sidebarTop: '#bad9e6',
    sidebarBottom: '#a6bfcb',
    userBubble: '#eef4f7',
    userBubbleBorder: '#eef4f7'
  },
  darkColors: {
    ...PREMIUM_DARK_BASE,
    background: '#14191c',
    foreground: '#eef3f5',
    card: '#14191c',
    cardForeground: '#eef3f5',
    muted: '#1d2429',
    mutedForeground: '#a9b5bc',
    popover: '#1b2226',
    popoverForeground: '#eef3f5',
    primary: '#eef3f5',
    primaryForeground: '#14191c',
    secondary: '#222b31',
    secondaryForeground: '#eef3f5',
    accent: '#222b31',
    accentForeground: '#eef3f5',
    border: '#252d32',
    input: '#2b353b',
    ring: '#67b0f0',
    midground: '#67b0f0',
    destructive: '#ee7387',
    destructiveForeground: '#14191c',
    sidebarBackground: '#2c3d48',
    sidebarBorder: '#374a56',
    sidebarTop: '#2f414c',
    sidebarBottom: '#232f37',
    userBubble: '#222b31',
    userBubbleBorder: '#222b31'
  }
}

/** Graphite — Codex-like neutrals: a near-black page beside silver-grey rails. */
export const graphiteTheme: DesktopTheme = {
  name: 'graphite',
  label: 'Graphite',
  description: 'Near-black page, silver rails fading into the dark',
  colors: {
    background: '#f5f5f6',
    foreground: '#1d1d1f',
    card: '#ffffff',
    cardForeground: '#1d1d1f',
    muted: '#f0f0f2',
    mutedForeground: '#6e6e73',
    popover: '#ffffff',
    popoverForeground: '#1d1d1f',
    primary: '#2c2c2e',
    primaryForeground: '#ffffff',
    secondary: '#ececef',
    secondaryForeground: '#1d1d1f',
    accent: '#ececef',
    accentForeground: '#1d1d1f',
    border: '#e3e3e6',
    input: '#e3e3e6',
    ring: '#3a3a3c',
    midground: '#3a3a3c',
    destructive: '#d93025',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#ececee',
    sidebarBorder: '#e0e0e3',
    sidebarTop: '#dedee3',
    sidebarBottom: '#cfcfd6',
    userBubble: '#e9e9ec',
    userBubbleBorder: '#e3e3e6'
  },
  darkColors: {
    ...PREMIUM_DARK_BASE,
    background: '#1b1b1d',
    foreground: '#ececee',
    card: '#161617',
    cardForeground: '#ececee',
    muted: '#232325',
    mutedForeground: '#9a9aa0',
    popover: '#232325',
    popoverForeground: '#ececee',
    primary: '#e4e4e8',
    primaryForeground: '#161617',
    secondary: '#2a2a2d',
    secondaryForeground: '#ececee',
    accent: '#2a2a2d',
    accentForeground: '#ececee',
    border: '#2e2e31',
    input: '#2e2e31',
    ring: '#c8c8cd',
    midground: '#c8c8cd',
    sidebarBackground: '#2b2b2e',
    sidebarBorder: '#323235',
    sidebarTop: '#4a4a50',
    sidebarBottom: '#141416',
    userBubble: '#262628',
    userBubbleBorder: '#323235'
  }
}

/** Aurora — the second Codex look: rails from deep teal at the top to ember at the bottom. */
export const auroraTheme: DesktopTheme = {
  name: 'aurora',
  label: 'Aurora',
  description: 'Teal dusk melting into ember, beside a deep page',
  colors: {
    background: '#f7f8f7',
    foreground: '#1b2321',
    card: '#ffffff',
    cardForeground: '#1b2321',
    muted: '#eef3f2',
    mutedForeground: '#5e6b68',
    popover: '#ffffff',
    popoverForeground: '#1b2321',
    primary: '#1c655d',
    primaryForeground: '#ffffff',
    secondary: '#e8efed',
    secondaryForeground: '#1b2321',
    accent: '#e8efed',
    accentForeground: '#1b2321',
    border: '#dfe6e4',
    input: '#dfe6e4',
    ring: '#2a8a7e',
    midground: '#2a8a7e',
    destructive: '#c8402f',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#e6efed',
    sidebarBorder: '#d3e2df',
    sidebarTop: '#cfeae6',
    sidebarBottom: '#efd2bb',
    userBubble: '#e5efec',
    userBubbleBorder: '#d6e5e2'
  },
  darkColors: {
    ...PREMIUM_DARK_BASE,
    background: '#171717',
    foreground: '#eeeeec',
    card: '#141414',
    cardForeground: '#eeeeec',
    muted: '#202322',
    mutedForeground: '#a3aaa8',
    popover: '#1f2221',
    popoverForeground: '#eeeeec',
    primary: '#a8e3da',
    primaryForeground: '#0e1514',
    secondary: '#262a29',
    secondaryForeground: '#eeeeec',
    accent: '#262a29',
    accentForeground: '#eeeeec',
    border: '#2b2f2e',
    input: '#2b2f2e',
    ring: '#7cc9bd',
    midground: '#7cc9bd',
    sidebarBackground: '#2c4544',
    sidebarBorder: '#36504f',
    sidebarTop: '#3b6f6c',
    sidebarBottom: '#7a3d1f',
    userBubble: '#1f2625',
    userBubbleBorder: '#2c3a38'
  }
}

/** Obsidian — blue-black glass: indigo rails over an ink page, a soft periwinkle accent. */
export const obsidianTheme: DesktopTheme = {
  name: 'obsidian',
  label: 'Obsidian',
  description: 'Ink page, indigo rails, periwinkle light',
  colors: {
    background: '#f6f7fb',
    foreground: '#171a26',
    card: '#ffffff',
    cardForeground: '#171a26',
    muted: '#eff1f8',
    mutedForeground: '#5d6380',
    popover: '#ffffff',
    popoverForeground: '#171a26',
    primary: '#3346b5',
    primaryForeground: '#ffffff',
    secondary: '#e9ecf6',
    secondaryForeground: '#171a26',
    accent: '#e9ecf6',
    accentForeground: '#171a26',
    border: '#dfe3f0',
    input: '#dfe3f0',
    ring: '#4b5fd6',
    midground: '#4b5fd6',
    destructive: '#cc3b3b',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#e9ecf7',
    sidebarBorder: '#d9deef',
    sidebarTop: '#d9dff5',
    sidebarBottom: '#c9d0ec',
    userBubble: '#e6eaf8',
    userBubbleBorder: '#dbe0f2'
  },
  darkColors: {
    ...PREMIUM_DARK_BASE,
    background: '#10121a',
    foreground: '#e8eaf4',
    card: '#0d0f16',
    cardForeground: '#e8eaf4',
    muted: '#181b26',
    mutedForeground: '#9aa0bd',
    popover: '#181b26',
    popoverForeground: '#e8eaf4',
    primary: '#aab8ff',
    primaryForeground: '#0d0f16',
    secondary: '#1e2230',
    secondaryForeground: '#e8eaf4',
    accent: '#1e2230',
    accentForeground: '#e8eaf4',
    border: '#252a3a',
    input: '#252a3a',
    ring: '#8c9cff',
    midground: '#8c9cff',
    sidebarBackground: '#1d2134',
    sidebarBorder: '#272c44',
    sidebarTop: '#353d6e',
    sidebarBottom: '#0b0d15',
    userBubble: '#1a1e2c',
    userBubbleBorder: '#2a3048'
  }
}

/** Sandstone — warm paper and bronze: linen rails darkening to clay. */
export const sandstoneTheme: DesktopTheme = {
  name: 'sandstone',
  label: 'Sandstone',
  description: 'Warm paper, linen rails settling into clay',
  colors: {
    background: '#fbf8f3',
    foreground: '#2a221b',
    card: '#fffdf9',
    cardForeground: '#2a221b',
    muted: '#f4eee5',
    mutedForeground: '#76685a',
    popover: '#fffdf9',
    popoverForeground: '#2a221b',
    primary: '#8f4a1e',
    primaryForeground: '#ffffff',
    secondary: '#f1e9dd',
    secondaryForeground: '#2a221b',
    accent: '#f1e9dd',
    accentForeground: '#2a221b',
    border: '#e8dfd2',
    input: '#e8dfd2',
    ring: '#b4642d',
    midground: '#b4642d',
    destructive: '#c2412d',
    destructiveForeground: '#ffffff',
    sidebarBackground: '#f1e9de',
    sidebarBorder: '#e4d9c9',
    sidebarTop: '#efe4d3',
    sidebarBottom: '#e4d6c1',
    userBubble: '#f1e8da',
    userBubbleBorder: '#e8dccb'
  },
  darkColors: {
    ...PREMIUM_DARK_BASE,
    background: '#181512',
    foreground: '#efe8df',
    card: '#14110f',
    cardForeground: '#efe8df',
    muted: '#221d19',
    mutedForeground: '#ab9f92',
    popover: '#221d19',
    popoverForeground: '#efe8df',
    primary: '#e8b48a',
    primaryForeground: '#14110f',
    secondary: '#29231e',
    secondaryForeground: '#efe8df',
    accent: '#29231e',
    accentForeground: '#efe8df',
    border: '#2f2822',
    input: '#2f2822',
    ring: '#d9935c',
    midground: '#d9935c',
    sidebarBackground: '#2c251f',
    sidebarBorder: '#362e27',
    sidebarTop: '#4b3e32',
    sidebarBottom: '#110e0b',
    userBubble: '#241f1a',
    userBubbleBorder: '#352d25'
  }
}

export const BUILTIN_THEMES: Record<string, DesktopTheme> = {
  portal: portalTheme,
  nous: nousTheme,
  github: githubTheme,
  catppuccin: catppuccinTheme,
  everforest: everforestTheme,
  solarized: solarizedTheme,
  'nous-alt': nousAltTheme,
  classic: classicTheme,
  midnight: midnightTheme,
  ember: emberTheme,
  mono: monoTheme,
  noir: noirTheme,
  slate: slateTheme,
  cyberpunk: cyberpunkTheme,
  frost: frostTheme,
  graphite: graphiteTheme,
  aurora: auroraTheme,
  obsidian: obsidianTheme,
  sandstone: sandstoneTheme
}

export const BUILTIN_THEME_LIST = Object.values(BUILTIN_THEMES)

/** Skin used when nothing is persisted or the persisted name is retired. */
export const DEFAULT_SKIN_NAME = 'nous'

/** The redesigned shell's out-of-the-box skin: its Figma palette. */
export const PORTAL_SKIN_NAME = 'portal'

/** The skin a window paints without an explicit pick. The default follows the
 *  shell, so flipping the redesign repaints an unchosen skin and leaves a chosen
 *  one alone; nothing is persisted by the flip itself. */
export function defaultSkinName(portalShell: boolean): string {
  return portalShell ? PORTAL_SKIN_NAME : DEFAULT_SKIN_NAME
}

/** Whether `name` belongs to this shell's skin set. The Portal skin is the redesign's own
 *  palette: classic neither lists nor paints it (its picker is main's), so a stored Portal pick
 *  reads as "no pick" there — classic paints its default and the pick returns with the redesign. */
export function skinInShell(name: string, portalShell: boolean): boolean {
  return portalShell || name !== PORTAL_SKIN_NAME
}

/** Names that no longer resolve to a skin of their own. A stored pick of one
 *  falls back to DEFAULT_SKIN_NAME, and a cached backend theme under one is
 *  dropped (the reverted #130015 build cached the CLI `default` skin as a
 *  second "Classic Hermes"). */
export const RETIRED_SKINS = new Set(['nous-light', 'default', 'gold'])
