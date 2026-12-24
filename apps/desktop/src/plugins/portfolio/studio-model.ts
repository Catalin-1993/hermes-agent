/**
 * The chart studio's model: the indicators it offers (with their settings), the owner's saved chart of a
 * symbol (indicators, drawings, notes — kept by the backend, `core/charts.py`), and the draw plan: the
 * lines, panes and levels the chart paints for a set of bars. Pure, so it is tested.
 */

import {
  atr,
  bollinger,
  donchian,
  ema,
  macd,
  rsi,
  type Series,
  sma,
  stochastic,
  supertrend,
  swingLevels,
  vwap
} from './indicators'
import {
  adx,
  cci,
  cmf,
  hma,
  ichimoku,
  keltner,
  mfi,
  obv,
  pivots,
  psar,
  roc,
  stochRsi,
  williams
} from './indicators-more'
import type { Bar } from './market-feed'

export type IndicatorType =
  | 'adx'
  | 'atr'
  | 'bollinger'
  | 'cci'
  | 'cmf'
  | 'donchian'
  | 'ema'
  | 'hma'
  | 'ichimoku'
  | 'keltner'
  | 'levels'
  | 'macd'
  | 'mfi'
  | 'obv'
  | 'pivots'
  | 'psar'
  | 'roc'
  | 'rsi'
  | 'sma'
  | 'stochrsi'
  | 'stochastic'
  | 'supertrend'
  | 'volume'
  | 'vwap'
  | 'williams'

/** The shelves of the indicators' list. */
export type IndicatorGroup = 'levels' | 'momentum' | 'trend' | 'volatility' | 'volume'

export interface Indicator {
  id: string
  type: IndicatorType
  params: Record<string, number>
  color: null | string
  hidden: boolean
}

export interface ChartPoint {
  time: number
  price: number
}

export interface Drawing {
  id: string
  type: 'channel' | 'extended' | 'fib' | 'hline' | 'measure' | 'position' | 'ray' | 'rect' | 'trend' | 'vline'
  /** One point for a horizontal or vertical line; two for the rest; a third for a channel (its other side) and
   *  a position (its stop). */
  points: ChartPoint[]
  label: string
  /** `#rrggbb`, or null for the default. */
  color?: null | string
}

/** Another symbol drawn over the chart, as percentages from the same start (TradingView's "Compare"). */
export interface CompareRef {
  kind: 'crypto' | 'stocks'
  symbol: string
  color: null | string
}

export interface ChartNote {
  id: string
  text: string
  at: ChartPoint | null
  created: number
}

export interface ChartDoc {
  indicators: Indicator[]
  drawings: Drawing[]
  notes: ChartNote[]
  compare: CompareRef[]
}

export interface LineSpec {
  id: string
  label: string
  color: string
  points: { time: number; value: number }[]
  dashed?: boolean
  /** Drawn as dots, not joined (Parabolic SAR). */
  dots?: boolean
  /** Drawn as a histogram (MACD's bars) instead of a line. */
  histogram?: boolean
}

export interface PaneSpec {
  id: string
  label: string
  lines: LineSpec[]
  /** Horizontal guide values (RSI 30 / 70, MACD 0). */
  bands: number[]
}

export interface PriceLineSpec {
  price: number
  color: string
  title: string
  dashed?: boolean
}

export interface ParamSpec {
  name: string
  label: string
  default: number
  min: number
  max: number
  step: number
}

export interface CatalogEntry {
  label: string
  group: IndicatorGroup
  /** What it tells, in a few words. */
  about: string
  /** Where it draws: on the price, or in its own pane under it. */
  pane: boolean
  color: string
  params: ParamSpec[]
}

const period = (value: number, max = 400): ParamSpec => ({
  default: value,
  label: 'Perioada',
  max,
  min: 2,
  name: 'period',
  step: 1
})

const setting = (name: string, label: string, value: number, min: number, max: number, step = 1): ParamSpec => ({
  default: value,
  label,
  max,
  min,
  name,
  step
})

const SMOOTHING = [setting('smooth', 'Netezire', 3, 1, 10), setting('signal', '%D', 3, 1, 10)]

export const CATALOG: Record<IndicatorType, CatalogEntry> = {
  adx: {
    about: 'Cât de puternic e trendul, oricare ar fi direcția; peste 25 e trend adevărat',
    color: '#fbbf24',
    group: 'trend',
    label: 'ADX și DI (puterea trendului)',
    pane: true,
    params: [period(14, 100)]
  },
  atr: {
    about: 'Cât se mișcă prețul de obicei într-o bară; bun pentru stop-loss',
    color: '#f472b6',
    group: 'volatility',
    label: 'ATR (volatilitate)',
    pane: true,
    params: [period(14, 100)]
  },
  bollinger: {
    about: 'Benzi care se lărgesc când piața e agitată',
    color: '#a78bfa',
    group: 'volatility',
    label: 'Benzi Bollinger',
    pane: false,
    params: [period(20, 200), setting('width', 'Deviații', 2, 0.5, 4, 0.1)]
  },
  cci: {
    about: 'Cât de departe e prețul de media lui; peste +100 sau sub −100 e extrem',
    color: '#22d3ee',
    group: 'momentum',
    label: 'CCI',
    pane: true,
    params: [period(20, 100)]
  },
  cmf: {
    about: 'Dacă banii intră (peste 0) sau ies (sub 0)',
    color: '#34d399',
    group: 'volume',
    label: 'Chaikin Money Flow',
    pane: true,
    params: [period(20, 100)]
  },
  donchian: {
    about: 'Maximul și minimul ultimelor bare, pentru breakout',
    color: '#22d3ee',
    group: 'volatility',
    label: 'Canal Donchian',
    pane: false,
    params: [period(20, 250)]
  },
  ema: {
    about: 'Media care dă mai multă greutate barelor recente',
    color: '#fbbf24',
    group: 'trend',
    label: 'EMA (medie exponențială)',
    pane: false,
    params: [period(21)]
  },
  hma: {
    about: 'O medie netedă, cu întârziere mică',
    color: '#f472b6',
    group: 'trend',
    label: 'HMA (medie Hull)',
    pane: false,
    params: [period(21, 200)]
  },
  ichimoku: {
    about: 'Trend, suport și rezistență dintr-o privire: peste nor e creștere',
    color: '#60a5fa',
    group: 'trend',
    label: 'Ichimoku (norul)',
    pane: false,
    params: [
      setting('conversion', 'Conversie', 9, 2, 60),
      setting('base', 'Bază', 26, 5, 120),
      setting('span', 'Span B', 52, 10, 240)
    ]
  },
  keltner: {
    about: 'Canal după volatilitate, mai calm decât Bollinger',
    color: '#fb923c',
    group: 'volatility',
    label: 'Canal Keltner',
    pane: false,
    params: [period(20, 200), setting('width', 'Multiplicator ATR', 2, 0.5, 6, 0.1)]
  },
  levels: {
    about: 'Prețurile de la care piața s-a întors de mai multe ori',
    color: '#94a3b8',
    group: 'levels',
    label: 'Suport și rezistență (automat)',
    pane: false,
    params: [setting('width', 'Lățime vârf (bare)', 5, 2, 30), setting('count', 'Câte niveluri', 6, 1, 12)]
  },
  macd: {
    about: 'Direcția și forța mișcării, din două medii',
    color: '#60a5fa',
    group: 'momentum',
    label: 'MACD',
    pane: true,
    params: [
      setting('fast', 'Rapid', 12, 2, 100),
      setting('slow', 'Lent', 26, 5, 200),
      setting('signal', 'Semnal', 9, 2, 50)
    ]
  },
  mfi: {
    about: 'Un RSI care ține cont și de volum',
    color: '#fb923c',
    group: 'volume',
    label: 'MFI (fluxul banilor)',
    pane: true,
    params: [period(14, 100)]
  },
  obv: {
    about: 'Volumul adunat la creșteri și scăzut la căderi: confirmă trendul',
    color: '#60a5fa',
    group: 'volume',
    label: 'OBV (volum cumulat)',
    pane: true,
    params: []
  },
  pivots: {
    about: 'Nivelurile zilei, lunii sau anului, din perioada de dinainte',
    color: '#94a3b8',
    group: 'levels',
    label: 'Puncte pivot',
    pane: false,
    params: []
  },
  psar: {
    about: 'Puncte care urmăresc prețul și arată unde se întoarce trendul',
    color: '#a78bfa',
    group: 'trend',
    label: 'Parabolic SAR',
    pane: false,
    params: [setting('step', 'Pas', 0.02, 0.005, 0.1, 0.005), setting('max', 'Pas maxim', 0.2, 0.05, 0.5, 0.05)]
  },
  roc: {
    about: 'Cât la sută s-a mișcat prețul pe atâtea bare',
    color: '#34d399',
    group: 'momentum',
    label: 'ROC (ritmul schimbării)',
    pane: true,
    params: [period(12, 200)]
  },
  rsi: {
    about: 'Supracumpărat peste 70, supravândut sub 30',
    color: '#a78bfa',
    group: 'momentum',
    label: 'RSI',
    pane: true,
    params: [period(14, 60), setting('low', 'Supravândut', 30, 1, 50), setting('high', 'Supracumpărat', 70, 50, 99)]
  },
  sma: {
    about: 'Media simplă: 50 și 200 sunt cele mai urmărite',
    color: '#60a5fa',
    group: 'trend',
    label: 'MA (medie mobilă simplă)',
    pane: false,
    params: [period(50)]
  },
  stochastic: {
    about: 'Unde e închiderea între maximul și minimul perioadei',
    color: '#34d399',
    group: 'momentum',
    label: 'Stochastic',
    pane: true,
    params: [period(14, 100), ...SMOOTHING]
  },
  stochrsi: {
    about: 'Mai rapid decât RSI, bun pentru momentul intrării',
    color: '#22d3ee',
    group: 'momentum',
    label: 'Stochastic RSI',
    pane: true,
    params: [period(14, 100), ...SMOOTHING]
  },
  supertrend: {
    about: 'O linie sub preț la creștere și peste preț la scădere',
    color: '#34d399',
    group: 'trend',
    label: 'SuperTrend',
    pane: false,
    params: [period(10, 100), setting('factor', 'Multiplicator ATR', 3, 0.5, 10, 0.1)]
  },
  volume: {
    about: 'Cât s-a tranzacționat în fiecare bară',
    color: '#94a3b8',
    group: 'volume',
    label: 'Volum',
    pane: false,
    params: []
  },
  vwap: {
    about: 'Prețul mediu plătit, după volum',
    color: '#fb923c',
    group: 'volume',
    label: 'VWAP',
    pane: false,
    params: []
  },
  williams: {
    about: 'Supracumpărat peste −20, supravândut sub −80',
    color: '#f472b6',
    group: 'momentum',
    label: 'Williams %R',
    pane: true,
    params: [period(14, 100)]
  }
}

export const INDICATOR_GROUPS: { id: IndicatorGroup; label: string }[] = [
  { id: 'trend', label: 'Trend' },
  { id: 'momentum', label: 'Moment' },
  { id: 'volatility', label: 'Volatilitate' },
  { id: 'volume', label: 'Volum' },
  { id: 'levels', label: 'Niveluri' }
]

/** Every indicator, the ones used most first within its shelf. */
export const INDICATOR_ORDER: IndicatorType[] = [
  'sma',
  'ema',
  'hma',
  'ichimoku',
  'supertrend',
  'psar',
  'adx',
  'rsi',
  'macd',
  'stochastic',
  'stochrsi',
  'cci',
  'williams',
  'roc',
  'bollinger',
  'keltner',
  'donchian',
  'atr',
  'volume',
  'vwap',
  'obv',
  'mfi',
  'cmf',
  'levels',
  'pivots'
]

/** The indicator's settings, each held to its range (a missing one takes its default). */
export function paramsOf(indicator: Pick<Indicator, 'params' | 'type'>): Record<string, number> {
  return Object.fromEntries(
    CATALOG[indicator.type].params.map(spec => {
      const raw = indicator.params[spec.name]
      const value = Number.isFinite(raw) ? Math.min(Math.max(raw, spec.min), spec.max) : spec.default

      return [spec.name, value]
    })
  )
}

/** "EMA 21", "Benzi Bollinger 20 2": the short name the legend shows. */
export function shortName(indicator: Pick<Indicator, 'params' | 'type'>): string {
  const base: Partial<Record<IndicatorType, string>> = {
    bollinger: 'BB',
    donchian: 'Donchian',
    ichimoku: 'Ichimoku',
    keltner: 'Keltner',
    levels: 'S/R',
    pivots: 'Pivot',
    psar: 'SAR',
    stochastic: 'Stoch',
    stochrsi: 'Stoch RSI',
    supertrend: 'SuperTrend',
    volume: 'Vol',
    williams: '%R'
  }

  const values = Object.values(paramsOf(indicator))

  return [base[indicator.type] ?? indicator.type.toUpperCase(), ...values.map(v => String(v))].join(' ')
}

export function newIndicator(type: IndicatorType, id: string): Indicator {
  return { color: null, hidden: false, id, params: paramsOf({ params: {}, type }), type }
}

const series = (bars: Bar[], values: Series) =>
  values.flatMap((value, i) => (value === null ? [] : [{ time: bars[i].time, value }]))

export interface Plan {
  lines: LineSpec[]
  panes: PaneSpec[]
  priceLines: PriceLineSpec[]
  volume: boolean
}

/** `key` is the indicator's own id (two EMAs never share a series); `label` is what the legend reads. */
type Painter = (bars: Bar[], p: Record<string, number>, color: string, label: string, plan: Plan, key: string) => void

const closes = (bars: Bar[]) => bars.map(bar => bar.close)

/** An oscillator of one line in its own pane, with its guide values. */
const oneLine =
  (read: (bars: Bar[], p: Record<string, number>) => Series, bands: number[]): Painter =>
  (bars, p, color, label, plan, key) => {
    plan.panes.push({ bands, id: key, label, lines: [{ color, id: key, label, points: series(bars, read(bars, p)) }] })
  }

/** A %K line and its average %D, between 20 and 80. */
const twoLines =
  (read: (bars: Bar[], p: Record<string, number>) => { d: Series; k: Series }): Painter =>
  (bars, p, color, label, plan, key) => {
    const { d, k } = read(bars, p)
    plan.panes.push({
      bands: [20, 80],
      id: key,
      label,
      lines: [
        { color, id: `${key}-k`, label: '%K', points: series(bars, k) },
        { color: '#fb923c', id: `${key}-d`, label: '%D', points: series(bars, d) }
      ]
    })
  }

/** The values moved `ahead` bars to the right, past the last bar at the spacing of the last two. */
function ahead(bars: Bar[], values: Series, count: number) {
  const n = bars.length
  const spacing = n > 1 ? bars[n - 1].time - bars[n - 2].time : 86_400

  return values.flatMap((value, i) => {
    const at = i + count

    return value === null ? [] : [{ time: at < n ? bars[at].time : bars[n - 1].time + (at - n + 1) * spacing, value }]
  })
}

const PAINT: Record<IndicatorType, Painter> = {
  adx: (bars, p, color, label, plan, key) => {
    const read = adx(bars, p.period)
    plan.panes.push({
      bands: [25],
      id: key,
      label,
      lines: [
        { color, id: `${key}-a`, label: 'ADX', points: series(bars, read.adx) },
        { color: '#34d399', id: `${key}-p`, label: '+DI', points: series(bars, read.plus) },
        { color: '#f87171', id: `${key}-m`, label: '−DI', points: series(bars, read.minus) }
      ]
    })
  },
  atr: oneLine((bars, p) => atr(bars, p.period), []),
  bollinger: (bars, p, color, label, plan, key) => {
    const b = bollinger(closes(bars), p.period, p.width)
    plan.lines.push(
      { color, id: `${key}-u`, label, points: series(bars, b.upper) },
      { color, dashed: true, id: `${key}-m`, label, points: series(bars, b.mid) },
      { color, id: `${key}-l`, label, points: series(bars, b.lower) }
    )
  },
  cci: oneLine((bars, p) => cci(bars, p.period), [-100, 100]),
  cmf: oneLine((bars, p) => cmf(bars, p.period), [0]),
  donchian: (bars, p, color, label, plan, key) => {
    const d = donchian(bars, p.period)
    plan.lines.push(
      { color, id: `${key}-u`, label, points: series(bars, d.upper) },
      { color, id: `${key}-l`, label, points: series(bars, d.lower) }
    )
  },
  ema: (bars, p, color, label, plan, key) => {
    plan.lines.push({ color, id: key, label, points: series(bars, ema(closes(bars), p.period)) })
  },
  hma: (bars, p, color, label, plan, key) => {
    plan.lines.push({ color, id: key, label, points: series(bars, hma(closes(bars), p.period)) })
  },
  ichimoku: (bars, p, color, label, plan, key) => {
    const read = ichimoku(bars, p.conversion, p.base, p.span)
    plan.lines.push(
      { color, id: `${key}-t`, label: `${label} · conversie`, points: series(bars, read.tenkan) },
      { color: '#f87171', id: `${key}-k`, label: `${label} · bază`, points: series(bars, read.kijun) },
      {
        color: '#34d399',
        dashed: true,
        id: `${key}-a`,
        label: `${label} · A`,
        points: ahead(bars, read.spanA, p.base)
      },
      { color: '#fb923c', dashed: true, id: `${key}-b`, label: `${label} · B`, points: ahead(bars, read.spanB, p.base) }
    )
  },
  keltner: (bars, p, color, label, plan, key) => {
    const k = keltner(bars, p.period, p.width)
    plan.lines.push(
      { color, id: `${key}-u`, label, points: series(bars, k.upper) },
      { color, dashed: true, id: `${key}-m`, label, points: series(bars, k.mid) },
      { color, id: `${key}-l`, label, points: series(bars, k.lower) }
    )
  },
  levels: (bars, p, _color, _label, plan) => {
    const last = bars[bars.length - 1]?.close ?? 0

    for (const level of swingLevels(bars, p.width, p.count)) {
      const tone = level.price >= last ? '#f87171' : '#34d399'
      plan.priceLines.push({
        color: tone,
        dashed: true,
        price: level.price,
        title: `${level.price >= last ? 'R' : 'S'} ×${level.touches}`
      })
    }
  },
  macd: (bars, p, color, label, plan, key) => {
    const m = macd(closes(bars), p.fast, p.slow, p.signal)
    plan.panes.push({
      bands: [0],
      id: key,
      label,
      lines: [
        { color: '#94a3b8', histogram: true, id: `${key}-h`, label: 'Histogramă', points: series(bars, m.histogram) },
        { color, id: `${key}-l`, label: 'MACD', points: series(bars, m.line) },
        { color: '#fb923c', id: `${key}-s`, label: 'Semnal', points: series(bars, m.signal) }
      ]
    })
  },
  mfi: oneLine((bars, p) => mfi(bars, p.period), [20, 80]),
  obv: oneLine(bars => obv(bars), []),
  pivots: (bars, _p, color, _label, plan) => {
    for (const level of pivots(bars)) {
      plan.priceLines.push({
        color: level.name === 'P' ? color : level.name.startsWith('R') ? '#f87171' : '#34d399',
        dashed: true,
        price: level.price,
        title: level.name
      })
    }
  },
  psar: (bars, p, color, label, plan, key) => {
    plan.lines.push({ color, dots: true, id: key, label, points: series(bars, psar(bars, p.step, p.max)) })
  },
  roc: oneLine((bars, p) => roc(closes(bars), p.period), [0]),
  rsi: (bars, p, color, label, plan, key) =>
    oneLine(() => rsi(closes(bars), p.period), [p.low, p.high])(bars, p, color, label, plan, key),
  sma: (bars, p, color, label, plan, key) => {
    plan.lines.push({ color, id: key, label, points: series(bars, sma(closes(bars), p.period)) })
  },
  stochastic: twoLines((bars, p) => stochastic(bars, p.period, p.smooth, p.signal)),
  stochrsi: twoLines((bars, p) => stochRsi(closes(bars), p.period, p.smooth, p.signal)),
  supertrend: (bars, p, color, label, plan, key) => {
    plan.lines.push({ color, id: key, label, points: series(bars, supertrend(bars, p.period, p.factor).line) })
  },
  volume: (_bars, _p, _color, _label, plan) => {
    plan.volume = true
  },
  vwap: (bars, _p, color, label, plan, key) => {
    plan.lines.push({ color, id: key, label, points: series(bars, vwap(bars)) })
  },
  williams: oneLine((bars, p) => williams(bars, p.period), [-80, -20])
}

/** Everything the visible indicators put on the chart for these bars. The drawings are painted by the
 *  chart's own drawing layer (`drawing-primitive.ts`), where they can be selected and moved. */
export function planFor(bars: Bar[], doc: Pick<ChartDoc, 'indicators'>): Plan {
  const plan: Plan = { lines: [], panes: [], priceLines: [], volume: false }

  if (!bars.length) {
    return plan
  }

  for (const indicator of doc.indicators.filter(item => !item.hidden)) {
    const entry = CATALOG[indicator.type]
    PAINT[indicator.type](
      bars,
      paramsOf(indicator),
      indicator.color ?? entry.color,
      shortName(indicator),
      plan,
      indicator.id
    )
  }

  return plan
}
