/**
 * Streaming Hub — guided setup drawer (replaces the old "Platforms" panel).
 *
 * One required step, everything else automatic:
 *   1. TMDB key  — validated and saved the moment it is pasted. This is the only credential
 *                  the hub can use; it unlocks "where to watch", trailers and cast.
 *   2. Country   — one tap, saved on the spot.
 *   3. Services  — "I have this" switches, saved after a short pause. No Save button anywhere.
 *
 * Netflix, Prime Video, Disney+, Max, Paramount+ and SkyShowtime publish no sign-in for other
 * apps, so there is nothing to log in to here and the drawer says so instead of asking.
 */
import { Skeleton, useQuery } from '@hermes/plugin-sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'
import { errorText } from './subtitles.js'

export const TMDB_KEY_URL = 'https://www.themoviedb.org/settings/api'

export const SETUP_CSS = `
@keyframes sh-slide{from{transform:translateX(28px);opacity:0}to{transform:none;opacity:1}}
@keyframes sh-draw{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
@keyframes sh-spin{to{transform:rotate(360deg)}}
.sh-drawer.sh-su{width:min(500px,96vw);gap:18px;background:linear-gradient(180deg,#0E0E0E,#080808);color:#fff;
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;
  animation:sh-slide .38s cubic-bezier(.2,.8,.2,1) both}
.sh-su-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.sh-su-title{font-size:21px;font-weight:800;letter-spacing:-.03em;margin:0}
.sh-su-sub{font-size:12.5px;color:#7A7A7A;margin:5px 0 0;line-height:1.5}
.sh-su-x{width:34px;height:34px;border-radius:50%;border:1px solid #262626;background:#111;color:#CFCFCF;
  cursor:pointer;display:flex;align-items:center;justify-content:center;flex:0 0 auto;
  transition:background .15s,border-color .15s}
.sh-su-x:hover{background:#1C1C1C;border-color:#3A3A3A}
.sh-su-x:focus-visible,.sh-su-row:focus-visible,.sh-su-chip:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-su-bar{display:flex;gap:6px}
.sh-su-bar i{flex:1;height:4px;border-radius:99px;background:#1B1B1B;position:relative;overflow:hidden}
.sh-su-bar i::after{content:'';position:absolute;inset:0;background:#FFD400;transform:scaleX(0);
  transform-origin:left;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.sh-su-bar i.on::after{transform:none}
.sh-su-state{font-size:11.5px;color:#6E6E6E;display:inline-flex;align-items:center;gap:6px;min-height:16px}
.sh-su-state.ok{color:#4ADE80}
.sh-su-state.bad{color:#F87171}
.sh-su-spin{width:11px;height:11px;border-radius:50%;border:2px solid #333;border-top-color:#FFD400;
  animation:sh-spin .7s linear infinite}

.sh-su-card{border:1px solid #1C1C1C;border-radius:18px;background:#0F0F0F;padding:18px;display:flex;
  flex-direction:column;gap:13px;transition:border-color .3s,background .3s}
.sh-su-card.done{border-color:rgba(74,222,128,.32);background:linear-gradient(135deg,#0A1410,#0F0F0F 70%)}
.sh-su-head{display:flex;align-items:center;gap:11px}
.sh-su-n{width:26px;height:26px;border-radius:50%;flex:0 0 auto;display:flex;align-items:center;
  justify-content:center;font-size:12px;font-weight:800;background:#1B1B1B;color:#CFCFCF;
  transition:background .3s,color .3s}
.sh-su-card.done .sh-su-n{background:#4ADE80;color:#052e16}
.sh-su-n svg{stroke-dasharray:24;animation:sh-draw .5s ease-out both}
.sh-su-h{font-size:15px;font-weight:700;margin:0;letter-spacing:-.01em}
.sh-su-note{font-size:12.5px;line-height:1.6;color:#8A8A8A;margin:0}
.sh-su-note b{color:#D8D8D8;font-weight:600}
.sh-su-steps{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:9px;counter-reset:s}
.sh-su-steps li{counter-increment:s;display:flex;align-items:flex-start;gap:10px;font-size:12.5px;line-height:1.55;color:#A9A9A9}
.sh-su-steps li::before{content:counter(s);flex:0 0 auto;width:18px;height:18px;border-radius:50%;
  background:#1B1B1B;color:#9A9A9A;font-size:10.5px;font-weight:700;display:flex;align-items:center;
  justify-content:center;margin-top:1px}
.sh-su-btn{height:36px;padding:0 16px;border-radius:999px;border:1px solid #2C2C2C;background:#151515;color:#F0F0F0;
  font:inherit;font-size:12.5px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;gap:7px;
  transition:background .15s,border-color .15s,transform .15s}
.sh-su-btn:hover{background:#1F1F1F;border-color:#444;transform:translateY(-1px)}
.sh-su-btn.primary{background:#FFD400;border-color:#FFD400;color:#000}
.sh-su-btn.primary:hover{background:#FFE14D}
.sh-su-btn:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-su-keyrow{display:flex;gap:8px}
.sh-su-key{flex:1;min-width:0;height:42px;box-sizing:border-box;border-radius:12px;border:1px solid #262626;
  background:#0A0A0A;padding:0 13px;color:#fff;font:inherit;font-size:13px;transition:border-color .15s,box-shadow .15s}
.sh-su-key::placeholder{color:#4F4F4F}
.sh-su-key:focus{outline:none;border-color:#FFD400;box-shadow:0 0 0 3px rgba(255,212,0,.12)}
.sh-su-key.bad{border-color:#F87171}
.sh-su-btns{display:flex;gap:8px;flex-wrap:wrap}

.sh-su-chips{display:flex;gap:8px;flex-wrap:wrap}
.sh-su-chip{height:38px;padding:0 18px;border-radius:999px;border:1px solid #262626;background:#111;color:#EDEDED;
  font:inherit;font-size:13px;font-weight:650;cursor:pointer;transition:all .18s}
.sh-su-chip:hover{border-color:#3C3C3C;transform:translateY(-1px)}
.sh-su-chip.on{background:#FFD400;border-color:#FFD400;color:#000;box-shadow:0 8px 22px -8px rgba(255,212,0,.5)}

.sh-su-group{display:flex;flex-direction:column;gap:7px}
.sh-su-gh{font-size:10.5px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:#7A7A7A;margin:4px 0 1px;
  display:flex;justify-content:space-between}
.sh-su-row{--tint:#6E6E6E;display:flex;align-items:center;gap:12px;width:100%;padding:10px 12px;border-radius:14px;
  background:#101010;border:1px solid #1A1A1A;color:inherit;font:inherit;text-align:left;cursor:pointer;
  transition:border-color .2s,background .2s,transform .2s}
.sh-su-row:hover{background:#141414;border-color:#2A2A2A}
.sh-su-row.on{border-color:color-mix(in srgb,var(--tint) 45%,#1A1A1A);
  background:linear-gradient(90deg,color-mix(in srgb,var(--tint) 12%,#101010),#101010 60%)}
.sh-su-logo{width:34px;height:34px;border-radius:10px;flex:0 0 auto;display:flex;align-items:center;
  justify-content:center;font-size:15px;font-weight:800;color:#fff;
  background:linear-gradient(145deg,var(--tint),color-mix(in srgb,var(--tint) 52%,#000));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.25)}
.sh-su-logo.dark{color:#0A0A0A}
.sh-su-rt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.sh-su-rn{font-size:13.5px;font-weight:600}
.sh-su-rs{font-size:11.5px;color:#767676;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sh-su-sw{width:38px;height:22px;border-radius:99px;background:#2A2A2A;position:relative;flex:0 0 auto;
  transition:background .2s}
.sh-su-sw::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;
  background:#9A9A9A;transition:transform .22s cubic-bezier(.2,.8,.2,1),background .2s}
.sh-su-row.on .sh-su-sw{background:#FFD400}
.sh-su-row.on .sh-su-sw::after{transform:translateX(16px);background:#000}
.sh-su details{border:1px solid #1C1C1C;border-radius:14px;background:#0E0E0E;padding:0 14px}
.sh-su summary{cursor:pointer;padding:13px 0;font-size:13px;font-weight:650;list-style:none;display:flex;
  justify-content:space-between;align-items:center}
.sh-su summary::-webkit-details-marker{display:none}
.sh-su summary::after{content:'+';color:#7A7A7A;font-size:16px;transition:transform .2s}
.sh-su details[open] summary::after{transform:rotate(45deg)}
.sh-su details .sh-su-note{padding-bottom:14px}
.sh-su-kinds{display:flex;gap:6px;flex-wrap:wrap}
.sh-su-kind{font-size:11px;font-weight:650;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.06);color:#BDBDBD}
.sh-su-btn:disabled{opacity:.45;cursor:default;transform:none}
.sh-su-src{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:14px;background:#101010;border:1px solid #1A1A1A}
.sh-su-src-k{flex:0 0 auto;font-size:9.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;border-radius:99px;
  background:rgba(255,212,0,.14);color:#FFD400}
.sh-su-rm{flex:0 0 auto;width:28px;height:28px;border-radius:50%;border:1px solid #2A2A2A;background:#141414;color:#BDBDBD;cursor:pointer;font-size:11px}
.sh-su-rm:hover{background:#2A1414;border-color:#5A2A2A;color:#F87171}
.sh-su-done{margin:auto -24px -40px;position:sticky;bottom:-40px;padding:30px 24px 26px;
  background:linear-gradient(0deg,#080808 58%,rgba(8,8,8,0));z-index:2}
@media (prefers-reduced-motion:reduce){
  .sh-drawer.sh-su,.sh-su-n svg,.sh-su-spin{animation:none!important}
  .sh-su *{transition:none!important}
}
`

const KIND_LABEL = { youtube: 'YouTube', archive: 'Archive', feed: 'Feed' }

const PLAYS = {
  in_app: 'Plays inside Streaming',
  embed: 'Plays inside Streaming',
  handoff: 'Opens in its own site or app'
}

const isLight = (hex) => {
  const n = parseInt(String(hex).slice(1), 16)
  return !Number.isNaN(n) && 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160
}

const Check = () =>
  jsx('svg', {
    width: 13,
    height: 13,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 3.2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    children: jsx('path', { d: 'M20 6 9 17l-5-5' })
  })

function StateLine({ state, text }) {
  if (!text) return jsx('div', { className: 'sh-su-state' })
  return jsxs('div', {
    className: `sh-su-state ${state === 'ok' ? 'ok' : state === 'bad' ? 'bad' : ''}`,
    role: 'status',
    children: [
      state === 'checking' || state === 'saving' ? jsx('span', { className: 'sh-su-spin' }) : null,
      text
    ]
  })
}

export function Setup({ open, onClose, status, api, onSaved, tint, openExternal }) {
  const [region, setRegion] = useState('RO')
  const [services, setServices] = useState({})
  const [key, setKey] = useState('')
  const [keyUi, setKeyUi] = useState({ state: 'idle', text: '' })
  const [replacing, setReplacing] = useState(false)
  const [saving, setSaving] = useState('idle')
  const [srcUrl, setSrcUrl] = useState('')
  const [srcUi, setSrcUi] = useState({ state: 'idle', text: '' })
  const [jf, setJf] = useState({ url: '', key: '' })
  const [jfUi, setJfUi] = useState({ state: 'idle', text: '' })
  const pending = useRef({})
  const timer = useRef(null)
  const seq = useRef(0)
  const ready = Boolean(status?.config)
  const servicesRef = useRef({})
  servicesRef.current = services

  const providersQ = useQuery({
    queryKey: ['streaming', 'providers'],
    queryFn: () => api.providers(),
    enabled: open,
    retry: false
  })

  // Seed once per opening; later status refetches must not overwrite what is being edited.
  useEffect(() => {
    if (!open || !ready) return
    setRegion(status.config.activeRegion || 'RO')
    setServices({ ...(status.config.services || {}) })
    setKey('')
    setKeyUi({ state: 'idle', text: '' })
    setReplacing(false)
    setSaving('idle')
    setSrcUrl('')
    setSrcUi({ state: 'idle', text: '' })
    setJf({ url: '', key: '' })
    setJfUi({ state: 'idle', text: '' })
    pending.current = {}
  }, [open, ready])

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current)
    const patch = pending.current
    pending.current = {}
    if (!Object.keys(patch).length) return
    setSaving('saving')
    try {
      await api.saveConfig(patch)
      setSaving('saved')
      await onSaved?.()
    } catch {
      setSaving('error')
    }
  }, [api, onSaved])

  const queue = (patch) => {
    const cur = pending.current
    pending.current = {
      ...cur,
      ...patch,
      ...(patch.services ? { services: { ...(cur.services || {}), ...patch.services } } : {})
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 600)
  }

  const addSource = async () => {
    const url = srcUrl.trim()
    if (!url || srcUi.state === 'checking') return
    setSrcUi({ state: 'checking', text: 'Reading the source…' })
    try {
      const res = await api.addSource(url)
      setSrcUrl('')
      setSrcUi({ state: 'ok', text: `Added “${res.source.name}” with ${res.source.count} videos. They appear on Home in a few seconds.` })
      await onSaved?.()
      window.setTimeout(() => onSaved?.(), 6000)
    } catch (e) {
      setSrcUi({ state: 'bad', text: errorText(e) })
    }
  }

  const connectJellyfin = async () => {
    if (!jf.url.trim() || !jf.key.trim() || jfUi.state === 'checking') return
    setJfUi({ state: 'checking', text: 'Asking your server…' })
    try {
      const res = await api.jellyfinConnect({ url: jf.url.trim(), key: jf.key.trim() })
      setJf({ url: '', key: '' })
      setJfUi({ state: 'ok', text: `Connected to ${res.config.jellyfin.name}. Its films and series appear in a few seconds.` })
      await onSaved?.()
      window.setTimeout(() => onSaved?.(), 6000)
    } catch (e) {
      setJfUi({ state: 'bad', text: errorText(e) })
    }
  }

  const removeJellyfin = async () => {
    try {
      await api.jellyfinRemove()
      setJfUi({ state: 'idle', text: '' })
      await onSaved?.()
    } catch (e) {
      setJfUi({ state: 'bad', text: errorText(e) })
    }
  }

  const removeSource = async (id) => {
    try {
      await api.removeSource(id)
      setSrcUi({ state: 'idle', text: '' })
      await onSaved?.()
    } catch (e) {
      setSrcUi({ state: 'bad', text: errorText(e) })
    }
  }

  // First connection only: switch on every service offered in the chosen country, so "where to watch"
  // is complete from the start. Each can be switched off below.
  const enableAvailable = async () => {
    const res = await providersQ.refetch()
    const list = res?.data?.items || providersQ.data?.items || []
    const patch = {}
    list.forEach((p) => {
      const cur = servicesRef.current[p.id] || {}
      if (p.integration !== 'external' && p.regionVerified !== false && !cur.enabled) patch[p.id] = { ...cur, enabled: true }
    })
    const n = Object.keys(patch).length
    if (!n) return
    setServices((prev) => ({ ...prev, ...patch }))
    queue({ services: patch })
    setKeyUi({ state: 'ok', text: `Connected. ${n} more services turned on for your country; switch off the ones you do not have.` })
  }

  // A pasted key is checked and stored without a Save button; a typo never reaches the disk.
  useEffect(() => {
    const value = key.trim()
    if (value.length < 20) {
      seq.current += 1
      setKeyUi((prev) => (prev.state === 'ok' ? prev : { state: 'idle', text: '' }))
      return undefined
    }
    const mine = (seq.current += 1)
    setKeyUi({ state: 'checking', text: 'Checking with TMDB…' })
    const t = window.setTimeout(async () => {
      try {
        const res = await api.testKey(value)
        if (mine !== seq.current) return
        if (!res.ok) {
          setKeyUi({ state: 'bad', text: res.error || 'TMDB rejected this key.' })
          return
        }
        setKeyUi({ state: 'saving', text: 'Key accepted, saving…' })
        await api.saveConfig({ keys: { tmdb: value } })
        if (mine !== seq.current) return
        setKey('')
        setReplacing(false)
        setKeyUi({ state: 'ok', text: 'Connected. Loading your catalog…' })
        await onSaved?.()
        await enableAvailable()
      } catch (e) {
        if (mine === seq.current) setKeyUi({ state: 'bad', text: String(e?.message || e) })
      }
    }, 450)
    return () => window.clearTimeout(t)
  }, [key])

  if (!open) return null

  const close = () => {
    flush()
    onClose()
  }
  const scrimClick = (e) => e.target === e.currentTarget && close()

  const top = jsxs('div', {
    className: 'sh-su-top',
    children: [
      jsxs('div', {
        children: [
          jsx('h3', { className: 'sh-su-title', children: 'Set up Streaming' }),
          jsx('p', { className: 'sh-su-sub', children: 'About a minute. Everything saves by itself.' })
        ]
      }),
      jsx('button', { className: 'sh-su-x', onClick: close, 'aria-label': 'Close', children: '✕' })
    ]
  })

  if (!ready) {
    return jsx('div', {
      className: 'sh-scrim',
      onClick: scrimClick,
      children: jsxs('div', {
        className: 'sh-drawer sh-su',
        children: [top, jsx(Skeleton, { style: { height: 190, borderRadius: 18 } }), jsx(Skeleton, { style: { height: 120, borderRadius: 18 } })]
      })
    })
  }

  const keyStored = Boolean(status.config.keysSet?.tmdb)
  const regions = (status.config.regions || []).map((r) => (typeof r === 'string' ? { code: r, name: r } : r))
  const items = providersQ.data?.items || []
  const usable = items.filter((p) => p.integration !== 'external' && p.regionVerified !== false)
  const hidden = items.length - usable.length
  const freeList = usable.filter((p) => p.free)
  const paidList = usable.filter((p) => !p.free)
  const anyPaidOn = paidList.some((p) => (services[p.id] || {}).enabled)
  const sources = status.config.customSources || []
  const server = status.config.jellyfin

  const toggle = (p) => {
    const next = { ...(services[p.id] || {}), enabled: !(services[p.id] || {}).enabled }
    setServices((prev) => ({ ...prev, [p.id]: next }))
    queue({ services: { [p.id]: next } })
  }

  const pickRegion = (code) => {
    setRegion(code)
    queue({ activeRegion: code })
  }

  const pasteKey = async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) setKey(text.trim())
    } catch {
      setKeyUi({ state: 'bad', text: 'Clipboard is blocked here. Paste into the field with ⌘V instead.' })
    }
  }

  const row = (p) => {
    const on = Boolean((services[p.id] || {}).enabled)
    const color = tint[p.id] || '#6E6E6E'
    return jsxs(
      'button',
      {
        className: `sh-su-row${on ? ' on' : ''}`,
        style: { '--tint': color },
        role: 'switch',
        'aria-checked': on,
        onClick: () => toggle(p),
        children: [
          jsx('span', { className: `sh-su-logo${isLight(color) ? ' dark' : ''}`, 'aria-hidden': true, children: p.name.charAt(0) }),
          jsxs('span', {
            className: 'sh-su-rt',
            children: [
              jsx('span', { className: 'sh-su-rn', children: p.name }),
              jsx('span', { className: 'sh-su-rs', children: PLAYS[p.playback] || p.integrationLabel })
            ]
          }),
          jsx('span', { className: 'sh-su-sw', 'aria-hidden': true })
        ]
      },
      p.id
    )
  }

  const savingLabel =
    saving === 'saving' ? { state: 'saving', text: 'Saving…' }
      : saving === 'saved' ? { state: 'ok', text: 'All changes saved' }
        : saving === 'error' ? { state: 'bad', text: 'Could not save. Is the Brain gateway running?' }
          : { state: 'idle', text: '' }

  const keyCard = jsxs('section', {
    className: `sh-su-card${keyStored && !replacing ? ' done' : ''}`,
    children: [
      jsxs('div', {
        className: 'sh-su-head',
        children: [
          jsx('span', { className: 'sh-su-n', children: keyStored && !replacing ? jsx(Check, {}) : '1' }),
          jsx('h4', { className: 'sh-su-h', children: keyStored && !replacing ? 'TMDB connected' : 'Connect TMDB (free)' })
        ]
      }),
      keyStored && !replacing
        ? jsxs(Fragmentish, {
            children: [
              jsx('p', {
                className: 'sh-su-note',
                children: 'Where to watch, trailers, cast and posters are on for the whole catalog.'
              }),
              keyUi.state === 'ok' ? jsx(StateLine, { state: 'ok', text: keyUi.text }) : null,
              jsx('div', {
                className: 'sh-su-btns',
                children: jsx('button', { className: 'sh-su-btn', onClick: () => setReplacing(true), children: 'Replace key' })
              })
            ]
          })
        : jsxs(Fragmentish, {
            children: [
              jsxs('p', {
                className: 'sh-su-note',
                children: [jsx('b', { children: 'This is the only key you need. ' }), 'It tells Streaming which services carry each title in your country, and finds trailers.']
              }),
              jsxs('ol', {
                className: 'sh-su-steps',
                children: [
                  jsx('li', { children: 'Open TMDB and sign in or register (free). Choose “Developer” if it asks.' }),
                  jsx('li', { children: 'Copy the “API Key” (32 characters) or the long “API Read Access Token”.' }),
                  jsx('li', { children: 'Paste it here. It is checked and saved on the spot.' })
                ]
              }),
              jsxs('div', {
                className: 'sh-su-btns',
                children: [
                  jsx('button', { className: 'sh-su-btn primary', onClick: () => openExternal(TMDB_KEY_URL), children: 'Open TMDB ↗' }),
                  jsx('button', { className: 'sh-su-btn', onClick: pasteKey, children: 'Paste from clipboard' })
                ]
              }),
              jsx('div', {
                className: 'sh-su-keyrow',
                children: jsx('input', {
                  className: `sh-su-key${keyUi.state === 'bad' ? ' bad' : ''}`,
                  type: 'password',
                  autoComplete: 'off',
                  spellCheck: false,
                  'aria-label': 'TMDB API key',
                  placeholder: 'Paste your TMDB key',
                  value: key,
                  onChange: (e) => setKey(e.target.value)
                })
              }),
              jsx(StateLine, {
                state: keyUi.state,
                text: keyUi.text || (key.trim() && key.trim().length < 20 ? 'Keep pasting, the key looks incomplete.' : '')
              }),
              keyStored
                ? jsx('div', {
                    className: 'sh-su-btns',
                    children: jsx('button', { className: 'sh-su-btn', onClick: () => { setReplacing(false); setKey('') }, children: 'Keep current key' })
                  })
                : null
            ]
          })
    ]
  })

  return jsx('div', {
    className: 'sh-scrim',
    onClick: scrimClick,
    children: jsxs('div', {
      className: 'sh-drawer sh-su',
      children: [
        top,
        jsx('div', {
          className: 'sh-su-bar',
          'aria-hidden': true,
          children: [keyStored, true, anyPaidOn].map((on, i) => jsx('i', { className: on ? 'on' : '' }, i))
        }),
        jsx(StateLine, { state: savingLabel.state, text: savingLabel.text }),
        keyCard,
        jsxs('section', {
          className: 'sh-su-card done',
          children: [
            jsxs('div', {
              className: 'sh-su-head',
              children: [jsx('span', { className: 'sh-su-n', children: jsx(Check, {}) }), jsx('h4', { className: 'sh-su-h', children: 'Your country' })]
            }),
            jsx('p', { className: 'sh-su-note', children: 'Availability is looked up here. It does not change where you appear to be.' }),
            jsx('div', {
              className: 'sh-su-chips',
              children: regions.map((r) =>
                jsx('button', { className: `sh-su-chip${region === r.code ? ' on' : ''}`, 'aria-pressed': region === r.code, onClick: () => pickRegion(r.code), children: r.name }, r.code)
              )
            })
          ]
        }),
        jsxs('section', {
          className: `sh-su-card${anyPaidOn ? ' done' : ''}`,
          children: [
            jsxs('div', {
              className: 'sh-su-head',
              children: [
                jsx('span', { className: 'sh-su-n', children: anyPaidOn ? jsx(Check, {}) : '3' }),
                jsx('h4', { className: 'sh-su-h', children: 'Your subscriptions' })
              ]
            }),
            jsx('p', {
              className: 'sh-su-note',
              children: 'Switch on the services you pay for. Titles from services that are off are hidden.'
            }),
            providersQ.isError
              ? jsx('p', {
                  className: 'sh-su-note',
                  children: 'The service list could not be loaded. If Streaming was just updated, run hermes gateway restart and open this panel again.'
                })
              : providersQ.isLoading
                ? jsx(Skeleton, { style: { height: 160, borderRadius: 14 } })
                : jsxs(Fragmentish, {
                    children: [
                      paidList.length
                        ? jsxs('div', { className: 'sh-su-group', children: [jsx('div', { className: 'sh-su-gh', children: 'Subscriptions' }), ...paidList.map(row)] })
                        : null,
                      freeList.length
                        ? jsxs('div', { className: 'sh-su-group', children: [jsx('div', { className: 'sh-su-gh', children: 'Free, no account needed' }), ...freeList.map(row)] })
                        : null,
                      hidden > 0
                        ? jsx('p', { className: 'sh-su-note', children: `${hidden} more services are hidden because they are not offered in ${(regions.find((r) => r.code === region) || {}).name || region}.` })
                        : null
                    ]
                  })
          ]
        }),
        jsxs('section', {
          className: `sh-su-card${sources.length ? ' done' : ''}`,
          children: [
            jsxs('div', {
              className: 'sh-su-head',
              children: [jsx('span', { className: 'sh-su-n', children: sources.length ? jsx(Check, {}) : '4' }), jsx('h4', { className: 'sh-su-h', children: 'Your own sources' })]
            }),
            jsx('p', {
              className: 'sh-su-note',
              children: 'Paste a link and its videos appear in Home and Movies, with the same filters as everything else.'
            }),
            jsx('div', {
              className: 'sh-su-kinds',
              children: ['YouTube channel or playlist', 'Internet Archive collection', 'RSS or Atom video feed'].map((k) => jsx('span', { className: 'sh-su-kind', children: k }, k))
            }),
            jsxs('div', {
              className: 'sh-su-keyrow',
              children: [
                jsx('input', {
                  className: `sh-su-key${srcUi.state === 'bad' ? ' bad' : ''}`,
                  type: 'url',
                  spellCheck: false,
                  autoComplete: 'off',
                  'aria-label': 'Source link',
                  placeholder: 'https://…',
                  value: srcUrl,
                  onChange: (e) => {
                    setSrcUrl(e.target.value)
                    if (srcUi.state === 'bad') setSrcUi({ state: 'idle', text: '' })
                  },
                  onKeyDown: (e) => e.key === 'Enter' && addSource()
                }),
                jsx('button', { className: 'sh-su-btn primary', onClick: addSource, disabled: !srcUrl.trim() || srcUi.state === 'checking', children: 'Add' })
              ]
            }),
            jsx(StateLine, { state: srcUi.state, text: srcUi.text }),
            sources.length
              ? jsx('div', {
                  className: 'sh-su-group',
                  children: sources.map((s) =>
                    jsxs(
                      'div',
                      {
                        className: 'sh-su-src',
                        children: [
                          jsx('span', { className: 'sh-su-src-k', children: KIND_LABEL[s.kind] || s.kind }),
                          jsxs('span', {
                            className: 'sh-su-rt',
                            children: [jsx('span', { className: 'sh-su-rn', children: s.name }), jsx('span', { className: 'sh-su-rs', children: s.url })]
                          }),
                          jsx('button', { className: 'sh-su-rm', 'aria-label': `Remove ${s.name}`, onClick: () => removeSource(s.id), children: '✕' })
                        ]
                      },
                      s.id
                    )
                  )
                })
              : null,
            jsx('p', {
              className: 'sh-su-note',
              children: 'Streaming reads what a publisher offers through a feed or an API. Ordinary web pages are not scraped, so a site with no feed cannot be added.'
            })
          ]
        }),
        jsxs('section', {
          className: `sh-su-card${server ? ' done' : ''}`,
          children: [
            jsxs('div', {
              className: 'sh-su-head',
              children: [
                jsx('span', { className: 'sh-su-n', children: server ? jsx(Check, {}) : '5' }),
                jsx('h4', { className: 'sh-su-h', children: server ? 'Jellyfin connected' : 'Your own films (Jellyfin)' })
              ]
            }),
            jsx('p', {
              className: 'sh-su-note',
              children: server
                ? 'Everything on this server is in the catalog and plays in this window.'
                : 'Jellyfin is a free program that shares the films you keep on a computer or a drive. Connect it and they appear here and play in this window.'
            }),
            server
              ? jsxs('div', {
                  className: 'sh-su-src',
                  children: [
                    jsx('span', { className: 'sh-su-src-k', children: 'Server' }),
                    jsxs('span', {
                      className: 'sh-su-rt',
                      children: [jsx('span', { className: 'sh-su-rn', children: server.name }), jsx('span', { className: 'sh-su-rs', children: server.url })]
                    }),
                    jsx('button', { className: 'sh-su-rm', 'aria-label': 'Disconnect Jellyfin', onClick: removeJellyfin, children: '✕' })
                  ]
                })
              : jsxs(Fragmentish, {
                  children: [
                    jsxs('ol', {
                      className: 'sh-su-steps',
                      children: [
                        jsx('li', { children: 'Install Jellyfin on the computer that holds your films and add their folder.' }),
                        jsx('li', { children: 'In Jellyfin open Dashboard → API Keys and make a key.' }),
                        jsx('li', { children: 'Paste the address and the key here.' })
                      ]
                    }),
                    jsx('div', { className: 'sh-su-btns', children: jsx('button', { className: 'sh-su-btn', onClick: () => openExternal('https://jellyfin.org/downloads'), children: 'Get Jellyfin ↗' }) }),
                    ...[
                      ['url', 'url', 'Jellyfin address', 'http://localhost:8096'],
                      ['key', 'password', 'Jellyfin API key', 'API key']
                    ].map(([field, type, label, placeholder]) =>
                      jsx(
                        'div',
                        {
                          className: 'sh-su-keyrow',
                          children: jsx('input', {
                            className: `sh-su-key${jfUi.state === 'bad' ? ' bad' : ''}`,
                            type,
                            spellCheck: false,
                            autoComplete: 'off',
                            'aria-label': label,
                            placeholder,
                            value: jf[field],
                            onChange: (e) => setJf((prev) => ({ ...prev, [field]: e.target.value })),
                            onKeyDown: (e) => e.key === 'Enter' && connectJellyfin()
                          })
                        },
                        field
                      )
                    ),
                    jsx('div', {
                      className: 'sh-su-btns',
                      children: jsx('button', { className: 'sh-su-btn primary', onClick: connectJellyfin, disabled: !jf.url.trim() || !jf.key.trim() || jfUi.state === 'checking', children: 'Connect' })
                    })
                  ]
                }),
            jsx(StateLine, { state: jfUi.state, text: jfUi.text })
          ]
        }),
        jsxs('details', {
          children: [
            jsx('summary', { children: 'Do I need to log in to Netflix, Prime, Disney+…?' }),
            jsx('p', {
              className: 'sh-su-note',
              children:
                'No, and Streaming cannot. These services offer no sign-in to other apps, so there is no account or key to enter here. Streaming shows where a title is available and opens it in their own site or app, where you are already signed in. Nothing about your accounts is stored. Plex will get a one-tap PIN sign-in later.'
            })
          ]
        }),
        jsxs('details', {
          children: [
            jsx('summary', { children: 'Why can’t Netflix play inside this window?' }),
            jsx('p', {
              className: 'sh-su-note',
              children:
                'Subscription services protect their video with DRM and forbid being embedded in other pages. This app’s built-in browser has no DRM module, so the picture would stay black. Free services, Internet Archive, YouTube and live TV do play here.'
            })
          ]
        }),
        jsx('div', { className: 'sh-su-done', children: jsx('button', { className: 'sh-su-btn primary', style: { width: '100%', justifyContent: 'center', height: 44 }, onClick: close, children: 'Done' }) })
      ]
    })
  })
}

// Fragment without importing it twice in every call site.
function Fragmentish({ children }) {
  return jsx('div', { style: { display: 'contents' }, children })
}
