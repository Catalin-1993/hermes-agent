/**
 * Streaming Hub — live captions for whatever the player is playing.
 *
 * The player's audio is tapped, cut into 5-second slices (16 kHz mono PCM) and sent to the backend,
 * which transcribes it on this machine and translates it when needed. What comes back is shown as
 * a caption. Captions trail the speech by a few seconds and are dropped rather than queued when
 * the backend falls behind, so they stay with the picture instead of drifting.
 *
 * An audio tap exists only for media this page can read (files and HLS streams). A YouTube iframe
 * is closed to the page, so there the same menu asks YouTube for its own captions instead.
 */
import { useEffect, useRef, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const RATE = 16000
const SLICE = 5 * RATE
const SILENCE = 0.01 // peak level under which a slice is not worth sending

export const CC_LANGS = [
  ['ro', 'Romanian'],
  ['en', 'English']
]

// A media element can be tapped only once, so the tap outlives the hook that asked for it.
const taps = new WeakMap()

function tap(el) {
  let t = taps.get(el)
  if (!t) {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const source = ctx.createMediaElementSource(el)
    source.connect(ctx.destination) // the sound must stay audible
    t = { ctx, source }
    taps.set(el, t)
  }
  return t
}

function toBase64(samples) {
  const bytes = new Uint8Array(samples.buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

const STALE_BACKEND = 'The streaming backend is out of date. Restart the gateway (hermes gateway restart) and try again.'

// The API answers errors as {"detail": "..."}; show the sentence, not the JSON. A route the running
// backend does not have (it was started before the feature existed) answers a bare "Not Found".
export function errorText(e) {
  const raw = String(e?.message || e)
  if (/\bnot found\b/i.test(raw)) return STALE_BACKEND
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed.detail === 'string') return parsed.detail
  } catch {
    /* not JSON */
  }
  return raw
}

const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms))

/** Captions for ``videoRef``'s audio in ``lang`` ('ro' | 'en'); '' turns them off. */
export function useLiveSubtitles({ api, videoRef, lang }) {
  const [live, setLive] = useState({ phase: 'off', text: '', note: '' })

  useEffect(() => {
    const el = videoRef.current
    if (!lang || !el) {
      setLive({ phase: 'off', text: '', note: '' })
      return undefined
    }
    let dead = false
    let busy = false
    let waiting = null
    let prompt = ''
    let clearTimer = 0
    let source = null
    let processor = null

    const show = (text, note) => {
      setLive({ phase: 'listening', text, note })
      window.clearTimeout(clearTimer)
      if (text) clearTimer = window.setTimeout(() => !dead && setLive((v) => ({ ...v, text: '' })), Math.max(3500, text.length * 80))
    }

    const send = async (samples) => {
      if (busy) {
        waiting = samples // stay live: only the newest slice waits
        return
      }
      busy = true
      try {
        const res = await api.subtitleChunk({ audio: toBase64(samples), lang, prompt })
        if (res.text) {
          prompt = res.text
          if (!dead) show(res.text, res.warning || '')
        } else if (!dead) {
          setLive((v) => ({ ...v, phase: 'listening', note: res.warning || '' }))
        }
      } catch (e) {
        if (!dead) setLive({ phase: 'error', text: '', note: errorText(e) })
      } finally {
        busy = false
        if (waiting && !dead) {
          const next = waiting
          waiting = null
          send(next)
        }
      }
    }

    const run = async () => {
      setLive({ phase: 'preparing', text: '', note: '' })
      try {
        let st = await api.subtitleWarmup()
        while (!dead && st.state === 'loading') {
          await sleep(1500)
          st = await api.subtitleStatus()
        }
        if (dead) return
        if (st.state !== 'ready') {
          setLive({ phase: 'error', text: '', note: st.error || 'The speech model could not start.' })
          return
        }
        const { ctx, source: node } = tap(el)
        await ctx.resume()
        if (dead) return
        source = node
        processor = ctx.createScriptProcessor(4096, 1, 1)
        const ratio = ctx.sampleRate / RATE
        let slice = []
        let phase = 0
        let sum = 0
        let count = 0
        processor.onaudioprocess = (event) => {
          if (el.paused || el.ended) return
          const input = event.inputBuffer.getChannelData(0)
          for (let i = 0; i < input.length; i += 1) {
            sum += input[i]
            count += 1
            phase += 1
            if (phase >= ratio) {
              slice.push(sum / count)
              sum = 0
              count = 0
              phase -= ratio
            }
          }
          if (slice.length < SLICE) return
          const pcm = new Int16Array(slice.length)
          let peak = 0
          for (let i = 0; i < slice.length; i += 1) {
            const v = Math.max(-1, Math.min(1, slice[i]))
            peak = Math.max(peak, Math.abs(v))
            pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff
          }
          slice = []
          if (peak > SILENCE) send(pcm)
        }
        source.connect(processor)
        processor.connect(ctx.destination)
        setLive({ phase: 'listening', text: '', note: '' })
      } catch (e) {
        if (!dead) setLive({ phase: 'error', text: '', note: errorText(e) })
      }
    }
    run()

    return () => {
      dead = true
      window.clearTimeout(clearTimer)
      if (processor) {
        processor.onaudioprocess = null
        if (source) source.disconnect(processor)
        processor.disconnect()
      }
    }
  }, [api, videoRef, lang])

  return live
}

/** The caption itself, plus a small status chip while the speech model starts or when something fails. */
export function LiveCaption({ live }) {
  if (live.phase === 'off') return null
  return jsxs('div', {
    className: 'sh-cap-layer',
    'aria-live': 'polite',
    children: [
      live.phase === 'preparing'
        ? jsx('div', { className: 'sh-cap-status', children: 'Preparing subtitles. The first time, this downloads the speech model (about 480 MB).' })
        : null,
      live.phase === 'error' ? jsx('div', { className: 'sh-cap-status bad', children: live.note }) : null,
      live.text ? jsx('div', { className: 'sh-cap', children: live.text }) : null,
      live.phase === 'listening' && live.note ? jsx('div', { className: 'sh-cap-note', children: live.note }) : null
    ]
  })
}

/**
 * The CC button and its list. ``value`` is 'off', 't:<lang>' (a subtitle file that came with the
 * video) or 'live:<lang>' (captions made on the fly).
 */
export function CcMenu({ value, onChange, tracks = [], youtube = false, liveAllowed = true }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  const options = [
    { id: 'off', label: 'Off' },
    ...(youtube ? [] : tracks.map((t) => ({ id: `t:${t.lang}`, label: t.label, hint: 'file' }))),
    ...(liveAllowed ? CC_LANGS : []).map(([code, name]) => ({ id: `live:${code}`, label: name, hint: youtube ? 'YouTube captions' : 'live' }))
  ]
  const active = value === 'off' ? 'Off' : value.slice(value.indexOf(':') + 1).toUpperCase()

  return jsxs('span', {
    ref: root,
    children: [
      jsx('button', {
        className: `sh-tool${value !== 'off' ? ' on' : ''}`,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        onClick: () => setOpen((v) => !v),
        children: `CC ${active}`
      }),
      open
        ? jsxs('div', {
            className: 'sh-stage-menu',
            role: 'menu',
            children: [
              jsx('span', { className: 'sh-stage-menu-h', children: 'Subtitles' }),
              ...options.map((o) =>
                jsxs(
                  'button',
                  {
                    className: 'sh-subopt',
                    role: 'menuitemradio',
                    'aria-checked': value === o.id,
                    'aria-current': value === o.id,
                    onClick: () => {
                      onChange(o.id)
                      setOpen(false)
                    },
                    children: [jsx('span', { className: 'sh-subdot' }), jsx('span', { children: o.label }), o.hint ? jsx('span', { className: 'sh-cc-hint', children: o.hint }) : null]
                  },
                  o.id
                )
              )
            ]
          })
        : null
    ]
  })
}

export const SUBTITLE_CSS = `
.sh-cap-layer{position:absolute;inset:0;z-index:3;pointer-events:none;display:flex;flex-direction:column;align-items:center;
  justify-content:flex-end;gap:8px;padding:0 5% 64px}
.sh-cap{max-width:92%;text-align:center;font-size:clamp(14px,1.6vw,22px);font-weight:600;line-height:1.35;color:#fff;
  background:rgba(0,0,0,.68);padding:7px 14px;border-radius:9px;text-shadow:0 1px 2px rgba(0,0,0,.8);animation:sh-up .2s ease-out}
.sh-stage.fs .sh-cap{font-size:clamp(22px,2.3vw,38px);padding:10px 20px}
.sh-stage.fs .sh-cap-layer{padding-bottom:96px}
.sh-cap-status{position:absolute;top:12px;left:12px;max-width:80%;font-size:11.5px;padding:6px 11px;border-radius:999px;
  background:rgba(0,0,0,.72);color:#E6E6E6}
.sh-cap-status.bad{color:#F87171}
.sh-cap-note{font-size:11px;color:#E0B73A;background:rgba(0,0,0,.62);padding:3px 9px;border-radius:999px}
.sh-cc-hint{margin-left:auto;padding-left:14px;font-size:11px;color:#8A8A8A}
@media (prefers-reduced-motion:reduce){.sh-cap{animation:none!important}}
`
