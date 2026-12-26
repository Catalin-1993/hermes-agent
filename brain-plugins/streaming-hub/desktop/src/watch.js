/**
 * Streaming Hub — the watch layout shared by titles and live channels.
 *
 * Like YouTube's watch page: the player on the left with its details underneath, and a vertical
 * list of related items on the right. Pressing play anywhere lands here; the player's own
 * fullscreen button is what goes full screen.
 */
import { useEffect, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

/** True once nothing has moved over ``ref`` for ``ms`` while ``active``. Wakes on pointer or key input. */
export function useIdle(ref, active, ms = 2600) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!active || !el) {
      setIdle(false)
      return undefined
    }
    let timer = 0
    const wake = () => {
      setIdle(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setIdle(true), ms)
    }
    const events = ['pointermove', 'pointerdown', 'keydown']
    wake()
    events.forEach((name) => el.addEventListener(name, wake))
    return () => {
      window.clearTimeout(timer)
      events.forEach((name) => el.removeEventListener(name, wake))
    }
  }, [ref, active, ms])
  return idle
}

/**
 * The right-hand list. ``items`` are ``{id, title, sub, thumb, badge, live, logo}``: ``logo`` fits the
 * picture inside the thumbnail (channel logos) instead of cropping it (film stills).
 */
export function UpNext({ title = 'Up next', items, onPick }) {
  if (!items.length) return null
  return jsxs('aside', {
    className: 'sh-up',
    'aria-label': title,
    children: [
      jsx('h2', { className: 'sh-up-h', children: title }),
      jsx('div', {
        className: 'sh-up-list',
        children: items.map((item, i) =>
          jsxs(
            'button',
            {
              className: 'sh-up-row',
              style: { '--i': Math.min(i, 10) },
              onClick: () => onPick(item.id),
              children: [
                jsxs('span', {
                  className: `sh-up-thumb${item.logo ? ' logo' : ''}`,
                  children: [
                    item.thumb
                      ? jsx('img', { src: item.thumb, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' })
                      : jsx('span', { className: 'sh-up-ini', children: String(item.title || '?').charAt(0).toUpperCase() }),
                    item.badge ? jsx('span', { className: `sh-up-badge${item.live ? ' live' : ''}`, children: item.badge }) : null
                  ]
                }),
                jsxs('span', {
                  className: 'sh-up-text',
                  children: [
                    jsx('span', { className: 'sh-up-title', children: item.title }),
                    item.sub ? jsx('span', { className: 'sh-up-sub', children: item.sub }) : null
                  ]
                })
              ]
            },
            item.id
          )
        )
      })
    ]
  })
}

export const WATCH_CSS = `
.sh-watch{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:24px;width:100%;height:100%;box-sizing:border-box;
  padding:60px 28px 22px;align-items:stretch}
.sh-watch-main{min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px;overflow-y:auto;scrollbar-width:none}
.sh-watch-main::-webkit-scrollbar{display:none}
/* The player is as wide as the screen's height allows, so player and details fit together. */
.sh-watch .sh-stage,.sh-watch .tv-pl-stage{flex:0 0 auto;width:min(100%,calc((100vh - 82px - var(--sh-info,236px)) * 16 / 9))}
.sh-close{position:absolute;top:14px;right:24px;z-index:10;height:38px;padding:0 16px 0 13px;border-radius:999px;display:inline-flex;
  align-items:center;gap:8px;background:rgba(16,16,16,.6);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.14);color:#fff;
  font:inherit;font-size:13px;font-weight:650;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}
.sh-close:hover{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.3);transform:translateY(-1px)}
.sh-close:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-up{display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0;height:100%}
.sh-up-h{font-size:15px;font-weight:700;letter-spacing:-.01em;margin:0}
.sh-up-list{display:flex;flex-direction:column;gap:4px;flex:1;min-height:0;overflow-y:auto;padding-right:6px;scrollbar-width:thin;scrollbar-color:#333 transparent}
.sh-up-row{display:flex;gap:12px;padding:6px;border-radius:12px;border:0;background:none;color:inherit;font:inherit;text-align:left;
  cursor:pointer;transition:background .2s,transform .25s cubic-bezier(.2,.7,.3,1);
  animation:sh-rise .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i)*40ms)}
.sh-up-row:hover{background:rgba(255,255,255,.07);transform:translateX(3px)}
.sh-up-row:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-up-thumb{position:relative;flex:0 0 160px;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#141414;
  display:flex;align-items:center;justify-content:center}
.sh-up-thumb img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s cubic-bezier(.2,.7,.3,1)}
.sh-up-row:hover .sh-up-thumb img{transform:scale(1.06)}
.sh-up-thumb.logo{background:#1A1A1A}
.sh-up-thumb.logo img{object-fit:contain;padding:12px;box-sizing:border-box}
.sh-up-ini{font-size:22px;font-weight:800;color:#6E6E6E}
.sh-up-badge{position:absolute;right:6px;bottom:6px;font-size:10px;font-weight:800;letter-spacing:.04em;padding:2px 6px;border-radius:5px;
  background:rgba(0,0,0,.78);color:#fff}
.sh-up-badge.live{background:#E5484D}
.sh-up-text{display:flex;flex-direction:column;gap:4px;min-width:0;padding-top:2px}
.sh-up-title{font-size:13.5px;font-weight:650;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sh-up-sub{font-size:12px;color:#8A8A8A}
@media (max-width:1000px){
  .sh-dt{overflow:auto}
  .sh-watch{grid-template-columns:minmax(0,1fr);height:auto;padding:64px 18px 24px}
  .sh-watch .sh-stage,.sh-watch .tv-pl-stage{width:100%}
  .sh-up{height:auto}.sh-up-list{overflow:visible}
}
@media (prefers-reduced-motion:reduce){.sh-up-row{animation:none!important;transition:none!important}.sh-up-thumb img{transition:none!important}}
`
