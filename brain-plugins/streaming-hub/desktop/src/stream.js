/**
 * Streaming Hub — opening a file or an HLS address in a <video>, and the captions drawn over it.
 */
import { useEffect, useState } from 'react'
import Hls from '../vendor/hls.light.min.mjs'

/** Plays an HLS ``url`` on the video. A plain file goes through the element's own ``src``. */
export function useHls({ videoRef, url, onFail }) {
  useEffect(() => {
    const el = videoRef.current
    if (!url || !el) return undefined
    if (!Hls.isSupported()) {
      onFail()
      return undefined
    }
    const hls = new Hls({ enableWorker: false, maxBufferLength: 30 })
    let recovered = false
    hls.on(Hls.Events.MANIFEST_PARSED, () => el.play().catch(() => {}))
    hls.on(Hls.Events.ERROR, (_e, d) => {
      if (!d.fatal) return
      if (d.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
        recovered = true
        hls.recoverMediaError()
      } else onFail()
    })
    hls.loadSource(url)
    hls.attachMedia(el)
    return () => hls.destroy()
  }, [url])
}

/**
 * Shows the subtitle file in ``lang``. The browser draws captions inside the <video>, where the enlarged
 * picture would cover them, so with ``overlay`` the words are returned for the page to draw instead.
 */
export function useTrackText({ videoRef, lang, overlay, source }) {
  const [text, setText] = useState('')
  useEffect(() => {
    const tracks = [...(videoRef.current?.textTracks || [])]
    let chosen = null
    for (const track of tracks) {
      const on = Boolean(lang) && !chosen && track.language === lang
      if (on) chosen = track
      track.mode = !on ? 'disabled' : overlay ? 'hidden' : 'showing'
    }
    if (!chosen || !overlay) {
      setText('')
      return undefined
    }
    const read = () => setText([...(chosen.activeCues || [])].map((cue) => (cue.getCueAsHTML ? cue.getCueAsHTML().textContent : cue.text)).join('\n'))
    read()
    chosen.addEventListener('cuechange', read)
    return () => chosen.removeEventListener('cuechange', read)
  }, [lang, overlay, source])
  return text
}
