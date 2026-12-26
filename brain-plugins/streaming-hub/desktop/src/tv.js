/**
 * Streaming Hub — TV Channels view.
 *
 * Landing: the user's own country first, then every country that has channels. A country
 * opens a page of its channels with category filters. A channel opens a player that streams
 * the broadcaster's public HLS address directly.
 *
 * Honesty rules the UI follows:
 *  - a status badge appears only after the backend asked the stream itself ("Online" means the
 *    playlist answered a moment ago, not that a programme is on);
 *  - a channel the database marks geo-blocked says so, and nothing here tries to get round it;
 *  - when a stream cannot start, the player says why it could and offers the broadcaster's site.
 */
import { Button, SearchField, Skeleton, useQuery } from '@hermes/plugin-sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import { jsx, jsxs, Fragment } from 'react/jsx-runtime'
import { UpscaleLayer, UpscaleMenu, useUpscale } from './upscale.js'
import Hls from '../vendor/hls.light.min.mjs'
import { UpNext } from './watch.js'
import { CcMenu, LiveCaption, useLiveSubtitles } from './subtitles.js'

const PAGE = 60
const STALL_MS = 20000

export const TV_CSS = `
.tv-wrap{padding:30px 40px 24px}
.tv-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap}
.tv-h1{font-size:36px;font-weight:800;letter-spacing:-.035em;line-height:1.05;margin:0}
.tv-sub{font-size:13.5px;color:#8A8A8A;margin:8px 0 0;max-width:70ch;line-height:1.5}
.tv-back{display:inline-flex;align-items:center;gap:6px;background:none;border:0;color:#B4B4B4;font:inherit;
  font-size:13px;cursor:pointer;padding:0;margin-bottom:14px;transition:color .14s}
.tv-back:hover{color:#fff}
.tv-sec{margin-top:40px}
.tv-sec-h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px}
.tv-sec-h h3{font-size:19px;font-weight:700;letter-spacing:-.015em;margin:0}
.tv-link{background:none;border:0;color:#FFD400;font:inherit;font-size:13px;font-weight:600;cursor:pointer;padding:0}
.tv-link:hover{text-decoration:underline}
.tv-link:focus-visible,.tv-country:focus-visible,.tv-card:focus-visible,.tv-chip:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.tv-find{max-width:340px;margin-bottom:16px}
.tv-countries{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:10px}
.tv-country{display:flex;align-items:center;gap:12px;padding:13px 15px;border-radius:12px;background:#0F0F0F;
  border:1px solid #1A1A1A;color:#fff;cursor:pointer;text-align:left;font:inherit;
  transition:background .14s,border-color .14s}
.tv-country:hover{background:#171717;border-color:#2A2A2A}
.tv-country.mine{border-color:rgba(255,212,0,.45)}
.tv-flag{font-size:26px;line-height:1;flex:0 0 auto}
.tv-ctext{display:flex;flex-direction:column;min-width:0}
.tv-cname{font-size:13.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tv-ccount{font-size:12px;color:#7A7A7A;font-variant-numeric:tabular-nums}
.tv-chips{display:flex;gap:8px;flex-wrap:wrap;margin:22px 0 4px}
.tv-chip{height:32px;padding:0 14px;border-radius:999px;border:1px solid #262626;background:transparent;
  color:#EDEDED;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;transition:all .14s}
.tv-chip:hover{border-color:#3A3A3A}
.tv-chip.on{background:#FFD400;border-color:#FFD400;color:#000}
.tv-chip i{font-style:normal;font-weight:500;opacity:.6;margin-left:6px}
.tv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(212px,1fr));gap:24px 16px;margin-top:22px}
.tv-rail{display:flex;gap:16px;overflow-x:auto;padding:2px 2px 12px;scrollbar-width:none}
.tv-rail::-webkit-scrollbar{display:none}
.tv-rail .tv-card{flex:0 0 212px}
.tv-card{position:relative;display:flex;flex-direction:column;gap:9px;background:none;border:0;padding:0;
  color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:10px}
.tv-logo{position:relative;aspect-ratio:16/9;border-radius:10px;background:#131313;overflow:hidden;
  display:flex;align-items:center;justify-content:center;transition:background .16s,transform .2s cubic-bezier(.2,.7,.3,1)}
.tv-card:hover .tv-logo{background:#1B1B1B;transform:translateY(-2px)}
.tv-logo img{max-width:68%;max-height:68%;object-fit:contain;display:block}
.tv-initials{font-size:26px;font-weight:800;letter-spacing:-.02em;color:#4A4A4A}
.tv-name{font-size:13.5px;font-weight:600;line-height:1.3;color:#EDEDED;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tv-meta{font-size:12px;color:#7A7A7A;display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:-4px}
.tv-st{position:absolute;top:8px;left:8px;display:inline-flex;align-items:center;gap:6px;font-size:10px;font-weight:700;
  letter-spacing:.05em;text-transform:uppercase;padding:3px 8px 3px 7px;border-radius:999px;background:rgba(0,0,0,.72)}
.tv-st i{width:6px;height:6px;border-radius:50%;background:#6E6E6E;display:block}
.tv-st.ok{color:#86EFAC}.tv-st.ok i{background:#22C55E}
.tv-st.limited{color:#FCD34D}.tv-st.limited i{background:#F59E0B}
.tv-st.off{color:#9A9A9A}
.tv-card.dim .tv-logo{opacity:.45}
.tv-tag{font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#C9C9C9;
  padding:1px 6px;border:1px solid #2E2E2E;border-radius:4px}
.tv-more{display:flex;justify-content:center;margin-top:30px}
.tv-empty{padding:56px 0;text-align:center;color:#7A7A7A;font-size:14px;line-height:1.6}
.tv-foot{margin-top:48px;font-size:11.5px;line-height:1.6;color:#5F5F5F;max-width:90ch}

.tv-watch{position:relative;width:100%;height:100%;overflow:hidden;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
.tv-watch .sh-watch{--sh-info:70px}
.tv-pl-stage{position:relative;aspect-ratio:16/9;border-radius:16px;overflow:hidden;background:#000;
  box-shadow:0 0 0 1px rgba(255,255,255,.09),0 34px 90px rgba(0,0,0,.7)}
.tv-pl-stage video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}
.tv-pl-info{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.tv-pl-info h3{margin:0;font-size:22px;font-weight:800;letter-spacing:-.025em}
.tv-pl-info>span{font-size:12.5px;color:#8A8A8A}
.tv-pl-live{font-size:10px;font-weight:800;letter-spacing:.08em;padding:3px 8px;border-radius:4px;background:#E5484D;color:#fff!important}
.tv-pl-over{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:14px;text-align:center;padding:32px;background:rgba(0,0,0,.78)}
.tv-pl-over h4{margin:0;font-size:20px;font-weight:700}
.tv-pl-over p{margin:0;max-width:52ch;font-size:13.5px;line-height:1.65;color:#A3A3A3}
.tv-spin{width:30px;height:30px;border-radius:50%;border:3px solid #2A2A2A;border-top-color:#FFD400;animation:tv-spin .8s linear infinite}
@keyframes tv-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.tv-spin{animation-duration:2.4s}.tv-logo{transition:none}}
@media (max-width:720px){.tv-wrap{padding:22px 18px}.tv-h1{font-size:28px}}
`

/* ------------------------------------------------------------------ helpers */

function openExternal(url) {
  if (!url) return
  const bridge = window.hermesDesktop
  if (bridge?.openExternal) return bridge.openExternal(url)
  window.open(url, '_blank', 'noopener')
}

const initials = (name) =>
  String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

/** What the last availability check says, in the card's words. Null until the stream was asked. */
function statusOf(check) {
  if (!check) return null
  if (!check.ok) return { cls: 'off', label: 'Offline', title: check.error || 'Did not answer' }
  if (!check.corsOk) {
    return { cls: 'limited', label: 'On its site', title: 'The stream answers, but its server does not let other apps play it.' }
  }
  return { cls: 'ok', label: 'Online', title: 'The playlist answered a moment ago.' }
}

/** Ask the backend about channels as they appear, 40 at a time, and keep the answers. */
function useChecks(api, items) {
  const [checks, setChecks] = useState({})
  const asked = useRef(new Set())
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => {
    const ids = (items || []).filter((r) => !r.check && !asked.current.has(r.id)).map((r) => r.id)
    if (!ids.length) return
    ids.forEach((id) => asked.current.add(id))
    ;(async () => {
      for (let i = 0; i < ids.length; i += 40) {
        try {
          const res = await api.tvCheck(ids.slice(i, i + 40))
          if (mounted.current) setChecks((prev) => ({ ...prev, ...(res.results || {}) }))
        } catch {
          /* it simply stays unchecked */
        }
      }
    })()
  }, [api, items])
  return useCallback((row) => checks[row.id] || row.check || null, [checks])
}

function useDebounced(value, ms) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(value), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return settled
}

/* ------------------------------------------------------------------ cards */

function ChannelCard({ row, check, countryName, onOpen }) {
  const [broken, setBroken] = useState(false)
  const st = statusOf(check)
  const meta = [
    countryName || null,
    (row.categories || [])[0] || null,
    row.quality ? `${row.quality} listed` : null
  ].filter(Boolean)
  return jsxs('button', {
    className: `tv-card${st?.cls === 'off' ? ' dim' : ''}`,
    onClick: () => onOpen(row),
    'aria-label': `${row.name}${st ? `, ${st.label}` : ''}`,
    children: [
      jsxs('div', {
        className: 'tv-logo',
        children: [
          row.logo && !broken
            ? jsx('img', { src: row.logo, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', onError: () => setBroken(true) })
            : jsx('span', { className: 'tv-initials', children: initials(row.name) }),
          st ? jsxs('span', { className: `tv-st ${st.cls}`, title: st.title, children: [jsx('i', {}), st.label] }) : null
        ]
      }),
      jsx('div', { className: 'tv-name', title: row.name, children: row.name }),
      jsxs('div', {
        className: 'tv-meta',
        children: [
          jsx('span', { children: meta.join(' · ') }),
          row.geoBlocked ? jsx('span', { className: 'tv-tag', title: 'The database lists this stream as limited to some countries.', children: 'Region-locked' }) : null,
          row.not247 ? jsx('span', { className: 'tv-tag', children: 'Not 24/7' }) : null
        ]
      })
    ]
  })
}

function ChannelGrid({ api, items, countries, onOpen, showCountry }) {
  const checkOf = useChecks(api, items)
  return jsx('div', {
    className: 'tv-grid',
    children: items.map((row) =>
      jsx(ChannelCard, { row, check: checkOf(row), countryName: showCountry ? countries[row.country]?.name : null, onOpen: (r) => onOpen({ ...r, check: checkOf(r) }) }, row.id)
    )
  })
}

/* ------------------------------------------------------------------ player */

function ChannelPlayer({ api, channel, country, check, onClose, onPick }) {
  const videoRef = useRef(null)
  const [cc, setCc] = useState('off')
  const upscale = useUpscale({ videoRef, source: channel })
  const live = useLiveSubtitles({ api, videoRef, lang: cc.startsWith('live:') ? cc.slice(5) : '' })
  const category = (channel.categories || [])[0] || ''
  // "More channels": the same country and category, so the list is something you might actually switch to.
  const relatedQ = useQuery({
    queryKey: ['streaming', 'tv', 'related', channel.country, category],
    queryFn: () => api.tvChannels({ country: channel.country, category, limit: 24 }),
    staleTime: 60000
  })
  const related = (relatedQ.data?.items || []).filter((r) => r.id !== channel.id).slice(0, 16)
  const [attempt, setAttempt] = useState(0)
  const [view, setView] = useState({ phase: 'loading', height: null, live: null })

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    const el = videoRef.current
    if (!el) return undefined
    const urls = (channel.streams || []).map((s) => s.url)
    let index = 0
    let hls = null
    let stall = null
    let dead = false
    let recovered = false

    const teardown = () => {
      window.clearTimeout(stall)
      if (hls) {
        hls.destroy()
        hls = null
      }
    }
    const next = () => {
      teardown()
      index += 1
      start()
    }
    const start = () => {
      if (dead) return
      if (index >= urls.length) {
        setView({ phase: 'error', height: null, live: null })
        return
      }
      setView({ phase: 'loading', height: null, live: null })
      recovered = false
      // A stream that never produces a picture is as bad as one that errors.
      stall = window.setTimeout(next, STALL_MS)
      if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: false, lowLatencyMode: false, maxBufferLength: 30 })
        hls.on(Hls.Events.MANIFEST_PARSED, () => el.play().catch(() => {}))
        hls.on(Hls.Events.LEVEL_LOADED, (_e, d) => !dead && setView((v) => ({ ...v, live: Boolean(d.details?.live) })))
        hls.on(Hls.Events.LEVEL_SWITCHED, (_e, d) => !dead && setView((v) => ({ ...v, height: hls?.levels?.[d.level]?.height || null })))
        hls.on(Hls.Events.ERROR, (_e, d) => {
          if (!d.fatal) return
          if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
            recovered = true
            hls.recoverMediaError()
            return
          }
          next()
        })
        hls.loadSource(urls[index])
        hls.attachMedia(el)
      } else if (el.canPlayType('application/vnd.apple.mpegurl')) {
        el.src = urls[index]
        el.play().catch(() => {})
      } else {
        window.clearTimeout(stall)
        setView({ phase: 'unsupported', height: null, live: null })
      }
    }
    const onPlaying = () => {
      window.clearTimeout(stall)
      if (!dead) setView((v) => ({ ...v, phase: 'playing' }))
    }
    const onNativeError = () => !hls && next()
    el.addEventListener('playing', onPlaying)
    el.addEventListener('error', onNativeError)
    start()
    return () => {
      dead = true
      teardown()
      el.removeEventListener('playing', onPlaying)
      el.removeEventListener('error', onNativeError)
      el.removeAttribute('src')
      el.load()
    }
  }, [channel, attempt])

  const failure =
    view.phase === 'unsupported'
      ? 'This build of Brain cannot play live HLS streams.'
      : check && !check.ok
        ? `When checked, the channel did not answer (${check.error}). Its broadcaster may be offline.`
        : check && !check.corsOk
          ? "The broadcaster's server answers, but does not let other apps play its stream. It can only be watched on its own site."
          : channel.geoBlocked
            ? 'This stream is listed as limited to some countries, so it may refuse to play from here. Brain does not work around regional limits.'
            : 'The channel did not start. Its server may be offline, busy, or blocking playback from this app.'

  const stage = jsxs('div', {
    className: 'tv-pl-stage',
    children: [
      jsx('video', { ref: videoRef, controls: true, autoPlay: true, playsInline: true, 'aria-label': channel.name }),
      jsx(UpscaleLayer, { upscale }),
      jsx(LiveCaption, { live }),
      view.phase === 'loading'
        ? jsxs('div', { className: 'tv-pl-over', role: 'status', children: [jsx('div', { className: 'tv-spin' }), jsx('p', { children: 'Connecting to the broadcaster…' })] })
        : null,
      view.phase === 'error' || view.phase === 'unsupported'
        ? jsxs('div', {
            className: 'tv-pl-over',
            role: 'alert',
            children: [
              jsx('h4', { children: "Couldn't play this channel" }),
              jsx('p', { children: failure }),
              jsxs('div', {
                style: { display: 'flex', gap: 10 },
                children: [
                  view.phase === 'error' ? jsx('button', { className: 'sh-btn-play', onClick: () => setAttempt((n) => n + 1), children: 'Try again' }) : null,
                  channel.website ? jsx('button', { className: 'sh-btn-ghostpill', onClick: () => openExternal(channel.website), children: 'Open its website' }) : null,
                  jsx('button', { className: 'sh-btn-ghostpill', onClick: onClose, children: 'Back' })
                ]
              })
            ]
          })
        : null
    ]
  })

  return jsx('div', {
    className: 'tv-watch',
    children: jsxs('div', {
      className: 'sh-watch',
      children: [
        jsxs('div', {
          className: 'sh-watch-main',
          children: [
            stage,
            jsxs('div', {
              className: 'tv-pl-info',
              children: [
                jsx('h3', { children: channel.name }),
                jsx('span', { children: [country?.name, category, view.height ? `Playing ${view.height}p` : null].filter(Boolean).join(' · ') }),
                view.phase === 'playing' && view.live ? jsx('span', { className: 'tv-pl-live', children: 'LIVE' }) : null,
                jsx('div', { className: 'sh-stage-tools', children: [jsx(UpscaleMenu, { upscale }, 'enhance'), jsx(CcMenu, { value: cc, onChange: setCc }, 'cc')] }),
                jsx('button', { className: 'sh-close', onClick: onClose, 'aria-label': 'Close', title: 'Close (Esc)', children: '✕  Close' })
              ]
            })
          ]
        }),
        jsx(UpNext, {
          title: 'More channels',
          items: related.map((r) => ({
            id: r.id,
            title: r.name,
            sub: [(r.categories || [])[0], r.quality ? `${r.quality} listed` : null].filter(Boolean).join(' · '),
            thumb: r.logo,
            logo: true
          })),
          onPick: (id) => {
            const next = related.find((r) => r.id === id)
            if (next) onPick(next)
          }
        })
      ]
    })
  })
}

/* ------------------------------------------------------------------ views */

function CountryTile({ country, mine, onOpen }) {
  return jsxs('button', {
    className: `tv-country${mine ? ' mine' : ''}`,
    onClick: () => onOpen(country.code),
    children: [
      jsx('span', { className: 'tv-flag', 'aria-hidden': true, children: country.flag }),
      jsxs('span', {
        className: 'tv-ctext',
        children: [
          jsx('span', { className: 'tv-cname', children: country.name }),
          jsx('span', { className: 'tv-ccount', children: `${country.count} channel${country.count === 1 ? '' : 's'}` })
        ]
      })
    ]
  })
}

function CountryPage({ api, code, countries, onBack, onOpenChannel }) {
  const [category, setCategory] = useState('')
  const [pages, setPages] = useState(1)
  const country = countries[code]

  useEffect(() => {
    setCategory('')
    setPages(1)
  }, [code])

  const catsQ = useQuery({ queryKey: ['streaming', 'tv', 'cats', code], queryFn: () => api.tvCategories(code) })
  const chQ = useQuery({
    queryKey: ['streaming', 'tv', 'channels', code, category, pages],
    queryFn: () => api.tvChannels({ country: code, category, limit: PAGE * pages }),
    placeholderData: (prev) => prev
  })
  const items = chQ.data?.items || []
  const total = chQ.data?.total || 0

  return jsxs('div', {
    className: 'tv-wrap',
    children: [
      jsx('button', { className: 'tv-back', onClick: onBack, children: '‹ All countries' }),
      jsx('div', {
        className: 'tv-head',
        children: jsxs('div', {
          children: [
            jsxs('h1', { className: 'tv-h1', children: [jsx('span', { 'aria-hidden': true, children: `${country?.flag || ''} ` }), country?.name || code] }),
            jsx('p', { className: 'tv-sub', children: `${country?.count || total} channels with a public stream.` })
          ]
        })
      }),
      jsxs('div', {
        className: 'tv-chips',
        role: 'group',
        'aria-label': 'Category',
        children: [
          jsxs('button', {
            className: `tv-chip${category === '' ? ' on' : ''}`,
            'aria-pressed': category === '',
            onClick: () => {
              setCategory('')
              setPages(1)
            },
            children: ['All', jsx('i', { children: country?.count || '' })]
          }),
          ...(catsQ.data?.items || []).map((c) =>
            jsxs(
              'button',
              {
                className: `tv-chip${category === c.name ? ' on' : ''}`,
                'aria-pressed': category === c.name,
                onClick: () => {
                  setCategory(c.name)
                  setPages(1)
                },
                children: [c.name, jsx('i', { children: c.count })]
              },
              c.name
            )
          )
        ]
      }),
      chQ.isError
        ? jsx('div', { className: 'tv-empty', role: 'alert', children: 'Could not load these channels.' })
        : chQ.isLoading
          ? jsx('div', { className: 'tv-grid', children: [0, 1, 2, 3, 4, 5].map((i) => jsx(Skeleton, { style: { aspectRatio: '16/9', borderRadius: 10 } }, i)) })
          : items.length
            ? jsxs(Fragment, {
                children: [
                  jsx(ChannelGrid, { api, items, countries, onOpen: onOpenChannel }),
                  items.length < total
                    ? jsx('div', {
                        className: 'tv-more',
                        children: jsx('button', { className: 'sh-btn-ghostpill', onClick: () => setPages((n) => n + 1), children: `Show more (${total - items.length} left)` })
                      })
                    : null
                ]
              })
            : jsx('div', { className: 'tv-empty', children: 'No channels in this category.' })
    ]
  })
}

function Landing({ api, data, countries, onOpenCountry, onOpenChannel }) {
  const [find, setFind] = useState('')
  const yours = data.yours ? countries[data.yours] : null
  const mineQ = useQuery({
    queryKey: ['streaming', 'tv', 'mine', data.yours],
    queryFn: () => api.tvChannels({ country: data.yours, limit: 14 }),
    enabled: Boolean(data.yours)
  })
  const mine = mineQ.data?.items || []
  const checkOf = useChecks(api, mine)
  const needle = find.trim().toLowerCase()
  const shown = data.items.filter((c) => !needle || c.name.toLowerCase().includes(needle))

  return jsxs('div', {
    className: 'tv-wrap',
    children: [
      jsxs('div', {
        className: 'tv-head',
        children: [
          jsxs('div', {
            children: [
              jsx('h1', { className: 'tv-h1', children: 'TV Channels' }),
              jsx('p', {
                className: 'tv-sub',
                children: `${data.total.toLocaleString()} channels in ${data.items.length} countries, streamed straight from their broadcasters. Pick a country to browse.`
              })
            ]
          })
        ]
      }),
      yours && mine.length
        ? jsxs('section', {
            className: 'tv-sec',
            children: [
              jsxs('div', {
                className: 'tv-sec-h',
                children: [
                  jsxs('h3', { children: [jsx('span', { 'aria-hidden': true, children: `${yours.flag} ` }), `In ${yours.name}`] }),
                  jsx('button', { className: 'tv-link', onClick: () => onOpenCountry(yours.code), children: `See all ${yours.count}` })
                ]
              }),
              jsx('div', {
                className: 'tv-rail',
                children: mine.map((row) => jsx(ChannelCard, { row, check: checkOf(row), onOpen: (r) => onOpenChannel({ ...r, check: checkOf(r) }) }, row.id))
              })
            ]
          })
        : null,
      jsxs('section', {
        className: 'tv-sec',
        children: [
          jsx('div', { className: 'tv-sec-h', children: jsx('h3', { children: 'All countries' }) }),
          jsx('div', {
            className: 'tv-find',
            children: jsx(SearchField, { variant: 'box', placeholder: 'Find a country…', value: find, onChange: setFind })
          }),
          shown.length
            ? jsx('div', {
                className: 'tv-countries',
                children: shown.map((c) => jsx(CountryTile, { country: c, mine: c.code === data.yours, onOpen: onOpenCountry }, c.code))
              })
            : jsx('div', { className: 'tv-empty', children: `No country matches “${find}”.` })
        ]
      }),
      jsxs('p', {
        className: 'tv-foot',
        children: [
          data.attribution,
          ` Left out: ${data.excluded?.needsHeaders ?? 0} streams that need special request headers a page cannot send, and ${(data.excluded?.adult ?? 0) + (data.excluded?.closed ?? 0)} adult or closed channels.`,
          ' “Online” means the stream’s playlist answered when Brain asked; it does not say what is on air. “Region-locked” channels may refuse to play outside their country; Brain does not work around that.'
        ]
      })
    ]
  })
}

function SearchResults({ api, q, countries, onOpenChannel }) {
  const resQ = useQuery({
    queryKey: ['streaming', 'tv', 'search', q],
    queryFn: () => api.tvChannels({ q, limit: 60 }),
    enabled: q.trim().length >= 2
  })
  const items = resQ.data?.items || []
  return jsxs('div', {
    className: 'tv-wrap',
    children: [
      jsx('h1', { className: 'tv-h1', children: 'TV Channels' }),
      jsx('p', { className: 'tv-sub', children: q.trim().length < 2 ? 'Type at least two letters to search channels.' : `Channels matching “${q}”` }),
      resQ.isLoading
        ? jsx('div', { className: 'tv-grid', children: [0, 1, 2, 3].map((i) => jsx(Skeleton, { style: { aspectRatio: '16/9', borderRadius: 10 } }, i)) })
        : items.length
          ? jsx(ChannelGrid, { api, items, countries, onOpen: onOpenChannel, showCountry: true })
          : q.trim().length >= 2
            ? jsx('div', { className: 'tv-empty', children: `No channel is called “${q}”.` })
            : null
    ]
  })
}

/** The whole TV Channels view. `query` is the page's shared search box. */
export function TvView({ api, query: typed }) {
  const query = useDebounced(typed, 250)
  const [country, setCountry] = useState(null)
  const [playing, setPlaying] = useState(null)

  const countriesQ = useQuery({
    queryKey: ['streaming', 'tv', 'countries'],
    queryFn: () => api.tvCountries(),
    // The very first visit downloads the channel list in the background; the backend answers 503 until it is ready.
    retry: 40,
    retryDelay: 2500
  })
  const data = countriesQ.data
  const countries = Object.fromEntries((data?.items || []).map((c) => [c.code, c]))
  const closePlayer = useCallback(() => setPlaying(null), [])
  const searching = query.trim().length > 0

  let body
  if (countriesQ.isError) {
    body = jsxs('div', {
      className: 'tv-wrap',
      children: [
        jsx('div', {
          className: 'tv-empty',
          role: 'alert',
          children: `The channel list could not be loaded. ${String(countriesQ.error?.message || '')}`
        }),
        jsx('div', { className: 'tv-more', children: jsx(Button, { variant: 'outline', onClick: () => countriesQ.refetch(), children: 'Try again' }) })
      ]
    })
  } else if (!data) {
    body = jsxs('div', {
      className: 'tv-wrap',
      role: 'status',
      children: [
        jsx('h1', { className: 'tv-h1', children: 'TV Channels' }),
        jsx('p', { className: 'tv-sub', children: 'Getting the channel list for the first time — this takes a few seconds and happens once a day.' }),
        jsx('div', { className: 'tv-countries', style: { marginTop: 28 }, children: Array.from({ length: 12 }, (_, i) => jsx(Skeleton, { style: { height: 66, borderRadius: 12 } }, i)) })
      ]
    })
  } else if (searching) {
    body = jsx(SearchResults, { api, q: query, countries, onOpenChannel: setPlaying })
  } else if (country) {
    body = jsx(CountryPage, { api, code: country, countries, onBack: () => setCountry(null), onOpenChannel: setPlaying })
  } else {
    body = jsx(Landing, { api, data, countries, onOpenCountry: setCountry, onOpenChannel: setPlaying })
  }

  return jsxs(Fragment, {
    children: [
      body,
      playing
        ? jsx('div', {
            className: 'sh-overlay',
            children: jsx(ChannelPlayer, { api, channel: playing, country: countries[playing.country], check: playing.check, onClose: closePlayer, onPick: setPlaying })
          })
        : null
    ]
  })
}
