/**
 * Streaming Hub — Desktop plugin (Pluto TV layout).
 *
 * Sidebar page with rows of posters, a full-bleed hero, and an in-page player
 * for free sources (Internet Archive / YouTube). Paid services hand off to
 * their own deep link — DRM means they can never play here.
 *
 * Design follows Pluto TV: pure black canvas, ONE bright yellow accent used
 * only for the primary action, pill buttons, generous whitespace, posters on
 * horizontal rails with the title underneath.
 *
 * Buttons are never duplicated: hero and detail share one primary Play, one
 * circular save, one Trailer. Play and Trailer open the same inline frame in the
 * detail page; that frame's own Fullscreen button is the only way to go full.
 *
 * The agent drives this page: its tools queue play/search commands that this
 * file consumes over ctx.socket with a polling fallback.
 *
 * Plain ESM, no build step.
 */
import {
  Button,
  ROUTES_AREA,
  SIDEBAR_NAV_AREA,
  PALETTE_AREA,
  SearchField,
  Skeleton,
  ErrorState,
  Badge,
  host,
  useQuery,
  queryClient
} from '@hermes/plugin-sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import { jsx, jsxs, Fragment } from 'react/jsx-runtime'
import { TV_CSS, TvView } from './tv.js'
import { Setup, SETUP_CSS } from './setup.js'
import { WebsitesView, WEBSITES_CSS } from './websites.js'
import { UpNext, WATCH_CSS, useIdle } from './watch.js'
import { UPSCALE_CSS, UpscaleLayer, UpscaleMenu, useUpscale } from './upscale.js'
import { useHls, useTrackText } from './stream.js'
import { CcMenu, LiveCaption, SUBTITLE_CSS, errorText, useLiveSubtitles } from './subtitles.js'

export const ROUTE = '/streaming'
const API_VERSION = 5

const LABEL = {
  netflix: 'Netflix',
  prime: 'Prime Video',
  disney: 'Disney+',
  max: 'Max',
  appletv: 'Apple TV+',
  skyshowtime: 'SkyShowtime',
  youtube: 'YouTube',
  tubi: 'Tubi',
  plutotv: 'Pluto TV',
  plex: 'Plex',
  archive: 'Internet Archive',
  custom: 'Your sources',
  jellyfin: 'Jellyfin',
  paramount: 'Paramount+',
  peacock: 'Peacock',
  crunchyroll: 'Crunchyroll',
  mubi: 'MUBI',
  discovery: 'discovery+',
  roku: 'The Roku Channel',
  rakuten: 'Rakuten TV',
  bbciplayer: 'BBC iPlayer',
  itvx: 'ITVX',
  channel4: 'Channel 4',
  ard: 'ARD Mediathek',
  zdf: 'ZDF',
  arte: 'ARTE',
  joyn: 'Joyn',
  wow: 'WOW',
  now: 'NOW'
}

const TINT = {
  netflix: '#E50914',
  prime: '#00A8E1',
  disney: '#113CCF',
  max: '#5B2BE0',
  appletv: '#8A8A8E',
  skyshowtime: '#00B3B0',
  youtube: '#FF0033',
  tubi: '#FA382F',
  plutotv: '#FFD400',
  plex: '#E5A00D',
  archive: '#4C9BE8',
  custom: '#A78BFA',
  jellyfin: '#AA5CC3',
  paramount: '#0064FF',
  peacock: '#F2B100',
  crunchyroll: '#F47521',
  mubi: '#0EA5E9',
  discovery: '#2175D9',
  roku: '#6F1AB1',
  rakuten: '#BF0000',
  bbciplayer: '#FF4E98',
  itvx: '#00B894',
  channel4: '#7C3AED',
  ard: '#2B5BB5',
  zdf: '#FA7D19',
  arte: '#FF6F00',
  joyn: '#FF2D55',
  wow: '#1E90FF',
  now: '#00A3E0'
}

/* ------------------------------------------------------------------ API */

function makeApi(ctx) {
  const call = (path, options) => ctx.rest(path, options)
  return {
    status: () => call('/status'),
    catalog: () => call('/catalog'),
    search: (q, qs = '') => call(`/search?q=${encodeURIComponent(q)}${qs}`),
    saveConfig: (body) => call('/config', { method: 'POST', body }),
    providers: () => call('/providers'),
    titles: (qs) => call(`/titles?${qs}`),
    tvCountries: () => call('/tv/countries'),
    tvCategories: (country) => call(`/tv/categories?country=${encodeURIComponent(country)}`),
    tvChannels: ({ country = '', category = '', q = '', limit = 60 }) =>
      call(`/tv/channels?country=${encodeURIComponent(country)}&category=${encodeURIComponent(category)}&q=${encodeURIComponent(q)}&limit=${limit}`),
    tvCheck: (ids) => call('/tv/check', { method: 'POST', body: { ids } }),
    testKey: (value) => call('/keys/test', { method: 'POST', body: { name: 'tmdb', value } }),
    title: (id) => call(`/title/${encodeURIComponent(id)}`),
    jellyfinConnect: (body) => call('/jellyfin', { method: 'POST', body }),
    jellyfinRemove: () => call('/jellyfin/remove', { method: 'POST', body: {} }),
    jellyfinEpisodes: (series) => call(`/jellyfin/episodes?series=${encodeURIComponent(series)}`),
    jellyfinPlay: (itemId) => call('/jellyfin/play', { method: 'POST', body: { itemId } }),
    play: (titleId) => call('/play', { method: 'POST', body: { titleId, progress: 0.04 } }),
    progress: (titleId, progress) => call('/progress', { method: 'POST', body: { titleId, progress } }),
    save: (titleId) => call('/save', { method: 'POST', body: { titleId } }),
    subtitleStatus: () => call('/subtitles/status'),
    subtitleWarmup: () => call('/subtitles/warmup', { method: 'POST', body: {} }),
    subtitleChunk: (body) => call('/subtitles/chunk', { method: 'POST', body }),
    addSource: (url) => call('/sources', { method: 'POST', body: { url } }),
    removeSource: (id) => call('/sources/remove', { method: 'POST', body: { id } }),
    command: (since) => call(`/command?since=${since}`)
  }
}

/* ------------------------------------------------------------------ helpers */

const isJellyfin = (url) => String(url || '').startsWith('jellyfin://')

/** The backend's details in the words this page uses. */
const withDetails = (title) => ({
  ...title,
  cast: Array.isArray(title.cast) ? title.cast.slice(0, 6).map((c) => c.name).filter(Boolean).join(', ') : title.cast,
  trailerUrl: title.trailerYoutubeId ? `https://www.youtube.com/embed/${title.trailerYoutubeId}` : title.trailerUrl
})

const posterOf = (r) => r?.poster || r?.posterFallback || r?.backdrop || null

function runtimeLabel(min) {
  const m = Number(min) || 0
  if (!m) return ''
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  const rest = m % 60
  return rest ? `${h}h ${rest}m` : `${h}h`
}

// Picture tiers as the sources report them; titles whose size is unknown simply have none.
const QUALITY = { '4k': ['4K', 5], '2160p': ['4K', 5], '1440p': ['1440p', 4], '1080p': ['1080p', 3], '720p': ['720p', 2], sd: ['SD', 1] }
const qualityOf = (row) => QUALITY[String(row?.quality || '').toLowerCase()] || null
const QUALITY_CHIPS = ['4K', '1080p', '720p', 'SD']

function metaBits(row) {
  const out = []
  if (row?.year) out.push(String(row.year))
  const rt = runtimeLabel(row?.runtime)
  if (rt) out.push(rt)
  if (row?.kind === 'show') out.push('Series')
  const q = qualityOf(row)
  if (q) out.push(q[0])
  return out
}

function openExternal(url) {
  if (!url) return
  const bridge = window.hermesDesktop
  if (bridge?.openExternal) return bridge.openExternal(url)
  window.open(url, '_blank', 'noopener')
}

/* ------------------------------------------------------------------ styles */

const CSS = `
.sh-page{background:#000;color:#fff;height:100%;overflow-y:auto;padding-bottom:96px;
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}

.sh-top{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;
  padding:12px 22px 12px max(12px,var(--brain-nav-reserve,0px));pointer-events:none}
.sh-top>*{pointer-events:auto}
.sh-nav,.sh-top-search,.sh-top-btn{background:rgba(16,16,16,.5);backdrop-filter:blur(20px) saturate(1.7);
  -webkit-backdrop-filter:blur(20px) saturate(1.7);border:1px solid rgba(255,255,255,.1);box-shadow:0 10px 30px rgba(0,0,0,.35)}
.sh-nav{position:relative;display:flex;gap:2px;padding:4px;border-radius:999px}
.sh-nav-pill{position:absolute;top:4px;bottom:4px;left:0;border-radius:999px;background:#fff;pointer-events:none;opacity:0;
  box-shadow:0 8px 24px -8px rgba(255,255,255,.45);
  transition:transform .45s cubic-bezier(.2,.8,.2,1),width .45s cubic-bezier(.2,.8,.2,1),opacity .3s}
.sh-nav-pill.on{opacity:1}
.sh-nav button{position:relative;z-index:1;display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 14px;border:0;
  border-radius:999px;background:none;color:#A9A9A9;font:inherit;font-size:13px;font-weight:600;cursor:pointer;
  white-space:nowrap;transition:color .25s}
.sh-nav button:hover{color:#fff}
.sh-nav button[aria-current='page']{color:#000}
.sh-nav button:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-banner{margin:16px 40px 0;padding:14px 18px;border-radius:12px;background:#1A1405;border:1px solid #5C4A0E;
  font-size:13.5px;line-height:1.6;color:#F3DC8A}
.sh-banner b{color:#FFD400}
.sh-top-spacer{flex:1}
.sh-top-search{display:flex;align-items:center;height:40px;width:268px;border-radius:999px;overflow:hidden}
.sh-top-search :is(div,label,input){background:transparent!important;border-color:transparent!important;box-shadow:none!important}
.sh-top-search input{height:40px!important}

.sh-hero{position:relative;min-height:560px;display:flex;align-items:flex-end;
  overflow:hidden;margin-bottom:12px}
.sh-hero-img{position:absolute;inset:0;background-size:cover;background-position:center 30%}
.sh-hero-img::after{content:'';position:absolute;inset:0;
  background:linear-gradient(90deg,#000 0%,rgba(0,0,0,.92) 32%,rgba(0,0,0,.34) 62%,rgba(0,0,0,.08) 100%)}
.sh-hero-veil{position:absolute;inset:0;
  background:linear-gradient(0deg,#000 2%,rgba(0,0,0,.55) 26%,transparent 62%)}
.sh-hero-inner{position:relative;padding:0 40px 56px;max-width:720px;display:flex;
  flex-direction:column;gap:15px}
.sh-kicker{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#FFD400}
.sh-hero-title{font-size:58px;line-height:1;font-weight:800;letter-spacing:-.035em;margin:0}
.sh-hero-meta{display:flex;align-items:center;gap:14px;font-size:14px;color:#C9C9C9;flex-wrap:wrap}
.sh-sep{width:3px;height:3px;border-radius:50%;background:#6E6E6E;flex:0 0 auto}
.sh-checks{display:flex;flex-direction:column;gap:7px;font-size:13.5px;color:#EDEDED}
.sh-check{display:flex;align-items:center;gap:8px}
.sh-check svg{flex:0 0 auto;color:#22C55E}
.sh-hero-plot{font-size:14.5px;line-height:1.62;color:#B4B4B4;margin:0;max-width:60ch;
  display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.sh-hero-actions{display:flex;align-items:center;gap:12px;margin-top:6px}

.sh-btn-play{height:46px;padding:0 26px;border-radius:999px;border:0;background:#FFD400;
  color:#000;font-size:14.5px;font-weight:700;cursor:pointer;font-family:inherit;
  display:inline-flex;align-items:center;gap:8px;
  transition:background .16s,transform .2s cubic-bezier(.2,.7,.3,1),box-shadow .2s}
.sh-btn-play:hover{background:#FFE14D;transform:translateY(-2px);box-shadow:0 10px 30px rgba(255,212,0,.3)}
.sh-btn-play:active{transform:scale(.97);box-shadow:none}
.sh-btn-play:focus-visible,.sh-btn-round:focus-visible,.sh-btn-ghostpill:focus-visible{outline:2px solid #FFD400;outline-offset:3px}
.sh-btn-round{width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.5);
  background:rgba(0,0,0,.25);color:#fff;cursor:pointer;display:flex;align-items:center;
  justify-content:center;transition:all .14s;flex:0 0 auto}
.sh-btn-round:hover{background:rgba(255,255,255,.16);border-color:#fff}
.sh-btn-round.saved{border-color:#FFD400;background:rgba(255,212,0,.14);color:#FFD400}
.sh-btn-ghostpill{height:46px;padding:0 20px;border-radius:999px;
  border:1px solid rgba(255,255,255,.28);background:transparent;color:#fff;font-size:13.5px;
  font-weight:600;cursor:pointer;font-family:inherit;transition:all .14s}
.sh-btn-ghostpill:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.5)}
.sh-btn-ghostpill:disabled,.sh-btn-play:disabled{opacity:.45;cursor:default}

.sh-rail{margin-top:44px}
.sh-rail-head{display:flex;align-items:center;gap:10px;padding:0 40px;margin-bottom:16px}
.sh-rail-title{font-size:19px;font-weight:700;letter-spacing:-.015em;margin:0}
.sh-rail-more{color:#8A8A8A;font-size:15px;line-height:1}
.sh-rail-scroll{display:flex;gap:14px;overflow-x:auto;padding:2px 40px 14px;
  scroll-behavior:smooth;scrollbar-width:none}
.sh-rail-scroll::-webkit-scrollbar{display:none}

.sh-card{position:relative;flex:0 0 auto;width:186px;background:none;border:0;padding:0;
  cursor:pointer;text-align:left;color:inherit;font:inherit;border-radius:10px;
  transition:transform .2s cubic-bezier(.2,.7,.3,1)}
.sh-card:hover{transform:scale(1.06);z-index:4}
.sh-card:focus-visible{outline:none}
.sh-card:focus-visible .sh-card-img{box-shadow:0 0 0 2px #FFD400}
.sh-card-img{position:relative;width:100%;aspect-ratio:2/3;border-radius:10px;overflow:hidden;
  background:#141414}
.sh-card-img img{width:100%;height:100%;object-fit:cover;display:block}
.sh-card-noimg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  padding:14px;text-align:center;font-size:13px;font-weight:600;color:#6E6E6E;line-height:1.3}
.sh-card-bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.18)}
.sh-card-bar i{display:block;height:100%;background:#FFD400}
.sh-card-tag{position:absolute;top:8px;left:8px;font-size:9px;font-weight:800;letter-spacing:.06em;
  text-transform:uppercase;padding:3px 8px;border-radius:999px;background:#FFD400;color:#000}
.sh-card-name{margin-top:9px;font-size:13px;font-weight:500;line-height:1.3;color:#EDEDED;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}

.sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));
  gap:26px 16px;padding:26px 40px}
.sh-grid .sh-card{width:100%}
.sh-blank{padding:72px 40px;text-align:center;color:#6E6E6E;font-size:14px}

.sh-scrim{position:fixed;inset:0;background:rgba(0,0,0,.72);z-index:120;
  display:flex;justify-content:flex-end;animation:sh-fade .18s ease-out}
@keyframes sh-fade{from{opacity:0}to{opacity:1}}
@keyframes sh-up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.sh-drawer{width:min(470px,94vw);height:100%;box-sizing:border-box;overflow-y:auto;background:#0B0B0B;
  border-left:1px solid #1F1F1F;padding:26px 24px 40px;display:flex;flex-direction:column;gap:22px}

.sh-overlay{position:fixed;inset:0;background:#000;z-index:80;display:flex;
  align-items:center;justify-content:center;animation:sh-pop .38s cubic-bezier(.2,.8,.2,1) both}

.sh-dt{position:relative;width:100%;height:100%;overflow:hidden;overflow:clip;background:#000;color:#fff;
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}
.sh-dt-bg{position:absolute;inset:-30px;background-size:cover;background-position:center;filter:brightness(.3) saturate(.9) blur(26px);
  animation:sh-kb 1.2s cubic-bezier(.2,.7,.2,1) both}
.sh-dt-bg::after{content:'';position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 0%,transparent,rgba(0,0,0,.6))}
@keyframes sh-kb{from{opacity:0}to{opacity:1}}
@keyframes sh-rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes sh-stage-in{from{opacity:0;transform:translateY(18px) scale(.965)}to{opacity:1;transform:none}}

/* Under the player: what it is, save / trailer, and where to watch. Kept short so it fits the screen. */
.sh-info-top{display:flex;align-items:flex-start;gap:14px}
.sh-info-top>div:first-child{flex:1;min-width:0}
.sh-info-title{font-size:22px;font-weight:800;letter-spacing:-.025em;line-height:1.15;margin:0}
.sh-info-top .sh-hero-meta{font-size:12.5px;gap:10px;margin-top:6px}
.sh-info-act{display:flex;gap:10px;align-items:center;flex:0 0 auto}
.sh-info-act .sh-btn-round{width:40px;height:40px}
.sh-info-act .sh-btn-ghostpill{height:40px;padding:0 18px}
.sh-btn-ghostpill.on{background:#fff;color:#000;border-color:#fff}
.sh-info-plot{margin:0;font-size:13.5px;line-height:1.6;color:#B4B4B4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.sh-info-plot.open{display:block;-webkit-line-clamp:unset}
.sh-info-more{align-self:flex-start;margin-top:-6px;padding:0;border:0;background:none;color:#FFD400;font:inherit;font-size:12.5px;font-weight:650;cursor:pointer}
.sh-info-cast{margin:0;font-size:12.5px;color:#8A8A8A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sh-info-cast b{color:#C9C9C9;font-weight:600}
.sh-wo{display:flex;flex-direction:column;gap:8px;min-width:0}
.sh-wo-head{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:#8A8A8A}
.sh-wo-head b{color:#FFD400}
.sh-wo-row{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:thin;scrollbar-color:#333 transparent}
.sh-wo-chip{--tint:#6E6E6E;flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:7px 14px 7px 8px;border-radius:14px;
  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);color:inherit;font:inherit;text-align:left;cursor:pointer;
  transition:transform .2s,border-color .2s,background .2s,box-shadow .2s}
.sh-wo-chip:hover:not(:disabled){transform:translateY(-2px);background:rgba(255,255,255,.09);
  border-color:color-mix(in srgb,var(--tint) 55%,rgba(255,255,255,.1));box-shadow:0 12px 28px rgba(0,0,0,.45)}
.sh-wo-chip.lead{border-color:rgba(255,212,0,.45);background:rgba(255,212,0,.08)}
.sh-wo-chip:disabled{opacity:.5;cursor:default}
.sh-wo-chip:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-wo-logo{width:30px;height:30px;border-radius:9px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;font-size:14px;
  font-weight:800;color:#fff;background:linear-gradient(145deg,var(--tint),color-mix(in srgb,var(--tint) 52%,#000));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.28)}
.sh-wo-logo.dark{color:#0A0A0A}
.sh-wo-text{display:flex;flex-direction:column;gap:1px;min-width:0}
.sh-wo-name{font-size:13px;font-weight:650;white-space:nowrap}
.sh-wo-kind{font-size:11px;color:#8A8A8A;white-space:nowrap}
.sh-wo-chip svg{color:#9A9A9A;flex:0 0 auto;transition:transform .2s,color .2s}
.sh-wo-chip.lead svg{color:#FFD400}
.sh-wo-chip:hover:not(:disabled) svg{color:#fff;transform:translate(2px,-2px)}
.sh-wo-chip.lead:hover:not(:disabled) svg{transform:translateX(2px)}
.sh-wo-empty{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12.5px;color:#9A9A9A}
.sh-wo-empty .sh-btn-play,.sh-wo-empty .sh-btn-ghostpill{height:34px;padding:0 16px;font-size:12.5px}

/* The player frame: one 16:9 stage in the detail page's right column, with its own control
   bar UNDER the picture so nothing covers the embedded player's buttons. Play and Trailer both
   open here; its Fullscreen button takes the whole frame full screen. */
.sh-stage{position:relative;display:flex;flex-direction:column;border-radius:18px;overflow:hidden;
  background:#050505;outline:none;animation:sh-stage-in .55s cubic-bezier(.2,.8,.2,1) both;
  box-shadow:0 0 0 1px rgba(255,255,255,.1),0 40px 100px rgba(0,0,0,.8),0 0 160px -50px rgba(255,212,0,.25)}
.sh-stage:fullscreen{border-radius:0;box-shadow:none;animation:none;background:#000}
.sh-stage:fullscreen .sh-stage-view{flex:1;aspect-ratio:auto;min-height:0}
.sh-stage.fs .sh-stage-bar{position:absolute;top:0;left:0;right:0;z-index:5;padding:18px 22px 44px;border:0;
  background:linear-gradient(180deg,rgba(0,0,0,.82),transparent);transition:opacity .3s ease,transform .3s ease}
.sh-stage.fs.idle .sh-stage-bar{opacity:0;transform:translateY(-10px);pointer-events:none}
.sh-stage.fs.idle{cursor:none}
.sh-stage-hot{position:absolute;top:0;left:0;right:0;height:72px;z-index:4}
.sh-stage-view{position:relative;flex:0 0 auto;aspect-ratio:16/9;background:#000}
.sh-stage-media{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000;
  object-fit:contain}
.sh-stage video::-webkit-media-controls-fullscreen-button{display:none}
.sh-stage-bar{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:10px 12px 10px 16px;background:linear-gradient(180deg,#101010,#0A0A0A);
  border-top:1px solid rgba(255,255,255,.08)}
.sh-stage-chip{min-width:0;display:flex;align-items:center;gap:9px;font-size:12.5px;font-weight:650;
  letter-spacing:.01em;color:#D6D6D6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sh-stage-live{width:7px;height:7px;border-radius:50%;flex:0 0 auto;background:#FFD400;
  animation:sh-pulse 2.2s ease-out infinite}
@keyframes sh-pulse{0%{box-shadow:0 0 0 0 rgba(255,212,0,.55)}70%,100%{box-shadow:0 0 0 8px rgba(255,212,0,0)}}
.sh-stage-tools{display:flex;align-items:center;gap:8px;position:relative;flex:0 0 auto}
.sh-tool{height:34px;padding:0 14px;border-radius:999px;border:1px solid #2A2A2A;background:#171717;color:#F2F2F2;
  font-size:12.5px;font-weight:650;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;
  justify-content:center;gap:7px;transition:background .15s,border-color .15s,transform .15s,color .15s}
.sh-tool:hover{background:#242424;border-color:#444;transform:translateY(-1px)}
.sh-tool:active{transform:scale(.96)}
.sh-tool:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-tool.on{background:#FFD400;border-color:#FFD400;color:#000}
.sh-tool.icon{width:34px;padding:0}
.sh-stage-menu{position:absolute;right:0;bottom:calc(100% + 10px);min-width:180px;background:rgba(18,18,18,.97);
  backdrop-filter:blur(14px);border:1px solid #2A2A2A;border-radius:12px;padding:7px;display:flex;
  flex-direction:column;gap:2px;box-shadow:0 20px 50px rgba(0,0,0,.7);animation:sh-up .18s ease-out;z-index:3}
.sh-stage-menu-h{font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;
  color:#6E6E6E;padding:6px 10px 4px}
.sh-subopt{display:flex;align-items:center;gap:9px;padding:9px 10px;border-radius:8px;
  background:none;border:0;color:#EDEDED;font-size:12.5px;cursor:pointer;font-family:inherit;
  text-align:left;width:100%}
.sh-subopt:hover{background:#1F1F1F}
.sh-subopt[aria-current='true']{font-weight:600}
.sh-subdot{width:5px;height:5px;border-radius:50%;background:#FFD400;opacity:0;flex:0 0 auto}
.sh-subopt[aria-current='true'] .sh-subdot{opacity:1}
.sh-hand{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:12px;text-align:center;padding:24px 28px;overflow:hidden;isolation:isolate}
.sh-hand-art{position:absolute;inset:-20px;z-index:-2;background-size:cover;background-position:center;
  filter:blur(26px) saturate(1.3) brightness(.5);transform:scale(1.08)}
.sh-hand::before{content:'';position:absolute;inset:0;z-index:-1;
  background:radial-gradient(90% 90% at 50% 40%,rgba(0,0,0,.25),rgba(0,0,0,.82))}
.sh-hand-logo{--tint:#6E6E6E;width:58px;height:58px;border-radius:17px;display:flex;align-items:center;
  justify-content:center;font-size:26px;font-weight:800;color:#fff;
  background:linear-gradient(145deg,var(--tint),color-mix(in srgb,var(--tint) 50%,#000));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 16px 40px -8px color-mix(in srgb,var(--tint) 75%,transparent);
  animation:sh-rise .6s cubic-bezier(.2,.8,.2,1) both}
.sh-hand-logo.dark{color:#0A0A0A}
.sh-hand h3{margin:4px 0 0;font-size:21px;font-weight:800;letter-spacing:-.025em}
.sh-hand p{margin:0;font-size:13px;line-height:1.6;color:#BDBDBD;max-width:46ch}
.sh-hand-btns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px}

.sh-theater{background:rgba(0,0,0,.86);backdrop-filter:blur(8px);padding:32px}
.sh-theater-card{width:min(1100px,100%);display:flex;flex-direction:column;gap:14px}
.sh-theater-card h3{margin:0;font-size:17px;font-weight:700;letter-spacing:-.015em}

.sh-banner-setup{margin:16px 40px 0;display:flex;align-items:center;gap:16px;padding:14px 18px;border-radius:16px;
  border:1px solid rgba(255,212,0,.28);background:linear-gradient(90deg,rgba(255,212,0,.1),rgba(255,212,0,.02) 70%);
  animation:sh-up .5s cubic-bezier(.2,.8,.2,1) both}
.sh-banner-setup b{display:block;font-size:14px;margin-bottom:2px}
.sh-banner-setup span{font-size:12.5px;color:#A9A9A9;line-height:1.5}
.sh-banner-setup .sh-btn-play{height:38px;padding:0 18px;font-size:13px;margin-left:auto;flex:0 0 auto}

@media (prefers-reduced-motion:reduce){
  .sh-dt-bg,.sh-stage,.sh-stage-menu{animation:none!important}
  .sh-wo-chip,.sh-wo-chip svg{transition:none!important}
}

.sh-toast{position:fixed;bottom:30px;left:50%;transform:translateX(-50%);z-index:140;
  padding:12px 20px;border-radius:10px;background:#141414;border:1px solid #262626;
  font-size:13px;box-shadow:0 14px 40px rgba(0,0,0,.6);animation:sh-up .18s ease-out}

/* Home: carousel, shelves, cards, navigation */
@keyframes sh-pop{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}
@keyframes sh-view-in{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes sh-fill{to{transform:scaleX(1)}}
.sh-view{animation:sh-view-in .5s cubic-bezier(.2,.8,.2,1) both}
.sh-chip{height:34px;padding:0 16px;border-radius:999px;border:1px solid #262626;background:transparent;color:#EDEDED;
  font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit;transition:all .18s}
.sh-chip:hover{border-color:#3A3A3A;transform:translateY(-1px)}
.sh-chip.on{background:#FFD400;border-color:#FFD400;color:#000;box-shadow:0 8px 22px -8px rgba(255,212,0,.5)}
.sh-chip:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-top{transition:padding .25s ease}
.sh-top.scrolled{padding-top:8px;padding-bottom:8px}
.sh-top-btn{height:40px;padding:0 16px 0 13px;border-radius:999px;color:#EDEDED;
  font:inherit;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:8px;cursor:pointer;
  transition:background .18s,border-color .18s,transform .18s}
.sh-top-btn:hover{background:rgba(40,40,40,.62);border-color:rgba(255,255,255,.22);transform:translateY(-1px)}
.sh-top-btn:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-top-btn i{width:7px;height:7px;border-radius:50%;background:#FFD400;animation:sh-pulse 2.2s ease-out infinite}

.sh-car{min-height:620px;isolation:isolate;outline:none}
.sh-car:focus-visible{box-shadow:inset 0 0 0 2px rgba(255,212,0,.55)}
.sh-slide{position:absolute;inset:0;display:flex;align-items:flex-end;opacity:0;visibility:hidden;
  transition:opacity .9s ease,visibility 0s linear .9s}
.sh-slide.on{opacity:1;visibility:visible;transition:opacity .9s ease,visibility 0s}
.sh-slide .sh-hero-img{transform:scale(1.09);transition:transform 10s cubic-bezier(.2,.6,.3,1)}
.sh-slide.on .sh-hero-img{transform:none}
.sh-slide .sh-hero-inner{padding-bottom:84px}
.sh-slide.on .sh-hero-inner>*{animation:sh-rise .75s cubic-bezier(.2,.8,.2,1) both}
.sh-slide.on .sh-hero-inner>:nth-child(1){animation-delay:.18s}
.sh-slide.on .sh-hero-inner>:nth-child(2){animation-delay:.26s}
.sh-slide.on .sh-hero-inner>:nth-child(3){animation-delay:.34s}
.sh-slide.on .sh-hero-inner>:nth-child(4){animation-delay:.42s}
.sh-slide.on .sh-hero-inner>:nth-child(5){animation-delay:.5s}
.sh-slide.on .sh-hero-inner>:nth-child(6){animation-delay:.58s}
.sh-car-arrow{position:absolute;top:50%;z-index:6;width:36px;height:36px;margin-top:-18px;border-radius:50%;
  border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.35);backdrop-filter:blur(10px);color:#fff;display:flex;
  align-items:center;justify-content:center;cursor:pointer;opacity:.35;
  transition:opacity .25s,background .2s,transform .2s,border-color .2s}
.sh-car-arrow.prev{left:6px}
.sh-car-arrow.next{right:6px}
.sh-car:hover .sh-car-arrow,.sh-car:focus-within .sh-car-arrow{opacity:.9}
.sh-car-arrow:hover{opacity:1;background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.4)}
.sh-car-arrow.prev:hover{transform:translateX(-2px)}
.sh-car-arrow.next:hover{transform:translateX(2px)}
.sh-car-arrow:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-car-nav{position:absolute;left:40px;right:40px;bottom:26px;z-index:6;display:flex;align-items:center;
  justify-content:space-between;gap:20px;pointer-events:none}
.sh-car-nav>*{pointer-events:auto}
.sh-car-dots{display:flex;gap:7px;align-items:center}
.sh-car-dot{position:relative;width:8px;height:8px;border-radius:99px;border:0;padding:0;background:rgba(255,255,255,.3);
  cursor:pointer;overflow:hidden;transition:width .45s cubic-bezier(.2,.8,.2,1),background .25s}
.sh-car-dot:hover{background:rgba(255,255,255,.6)}
.sh-car-dot.on{width:46px;background:rgba(255,255,255,.28)}
.sh-car-dot:focus-visible{outline:2px solid #FFD400;outline-offset:3px}
.sh-car-dot i{position:absolute;inset:0;background:#FFD400;transform-origin:left}
.sh-car-dot i.run{transform:scaleX(0);animation:sh-fill 9s linear both}
.sh-car.paused .sh-car-dot i.run{animation-play-state:paused}
.sh-car-count{font-size:12px;font-weight:700;letter-spacing:.12em;color:rgba(255,255,255,.6);font-variant-numeric:tabular-nums}

.sh-rail-count{font-size:11px;font-weight:700;color:#8A8A8A;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.07);
  font-variant-numeric:tabular-nums}
.sh-rail-body{position:relative}
.sh-rail-scroll{padding:12px 40px 18px;margin-top:-10px}
.sh-rail-arrow{position:absolute;top:0;bottom:46px;width:68px;z-index:6;border:0;padding:0;cursor:pointer;color:#fff;
  display:flex;align-items:center;opacity:0;transition:opacity .25s}
.sh-rail-arrow.prev{left:0;justify-content:flex-start;padding-left:10px;background:linear-gradient(90deg,rgba(0,0,0,.9),transparent)}
.sh-rail-arrow.next{right:0;justify-content:flex-end;padding-right:10px;background:linear-gradient(270deg,rgba(0,0,0,.9),transparent)}
.sh-rail-arrow span{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:rgba(255,255,255,.14);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.2);
  transition:transform .2s,background .2s,color .2s}
.sh-rail-arrow:hover span{background:#FFD400;color:#000;transform:scale(1.08)}
.sh-rail:hover .sh-rail-arrow:not(.off){opacity:1}
.sh-rail-arrow.off{pointer-events:none}
.sh-rail:not(.in) .sh-card{opacity:0}
.sh-rail.in .sh-card,.sh-grid .sh-card{animation:sh-rise .6s cubic-bezier(.2,.8,.2,1) backwards;
  animation-delay:calc(var(--i,0)*50ms)}

.sh-card{transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .15s ease-out}
.sh-card:hover{transform:perspective(900px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) scale(1.06);z-index:4}
.sh-card-img{transition:box-shadow .25s}
.sh-card-img img{transition:transform .6s cubic-bezier(.2,.7,.3,1),filter .3s}
.sh-card:hover .sh-card-img{box-shadow:0 22px 46px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.16)}
.sh-card:hover .sh-card-img img{transform:scale(1.07);filter:brightness(.8)}
.sh-card-img::after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.84),transparent 58%);
  opacity:0;transition:opacity .25s;pointer-events:none}
.sh-card:hover .sh-card-img::after,.sh-card:focus-visible .sh-card-img::after{opacity:1}
.sh-card-play{position:absolute;left:50%;top:44%;z-index:2;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
  background:#FFD400;color:#000;display:flex;align-items:center;justify-content:center;opacity:0;transform:scale(.6);
  transition:opacity .22s,transform .3s cubic-bezier(.2,.9,.3,1.3);box-shadow:0 10px 30px rgba(255,212,0,.4)}
.sh-card:hover .sh-card-play,.sh-card:focus-visible .sh-card-play{opacity:1;transform:none}
.sh-card-info{position:absolute;left:11px;right:11px;bottom:10px;z-index:2;font-size:11.5px;font-weight:600;color:#E6E6E6;
  opacity:0;transform:translateY(6px);transition:opacity .25s,transform .25s}
.sh-card:hover .sh-card-info{opacity:1;transform:none}
.sh-card-bar,.sh-card-tag{z-index:3}
.sh-card-q{position:absolute;top:8px;right:8px;z-index:3;font-size:9.5px;font-weight:800;letter-spacing:.05em;padding:3px 7px;
  border-radius:6px;background:rgba(0,0,0,.72);color:#fff;border:1px solid rgba(255,255,255,.25);backdrop-filter:blur(6px)}
.sh-card-q.top{background:#FFD400;color:#000;border-color:#FFD400}
.sh-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:6px 40px 0;margin-top:14px}
.sh-toolbar-count{margin-left:auto;font-size:12px;color:#7A7A7A;font-variant-numeric:tabular-nums}
.sh-seg{display:inline-flex;padding:3px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}
.sh-seg button{height:30px;padding:0 15px;border:0;border-radius:999px;background:none;color:#B5B5B5;font:inherit;font-size:12.5px;
  font-weight:650;cursor:pointer;transition:background .25s,color .25s}
.sh-seg button:hover{color:#fff}
.sh-seg button[aria-pressed='true']{background:#fff;color:#000}
.sh-seg button:focus-visible,.sh-fm-btn:focus-visible,.sh-fm-opt:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-fm{position:relative;display:inline-flex;align-items:center}
.sh-fm-btn{height:36px;padding:0 12px 0 15px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.05);
  color:#E8E8E8;font:inherit;font-size:12.5px;font-weight:650;display:inline-flex;align-items:center;gap:8px;cursor:pointer;
  transition:background .2s,border-color .2s,color .2s}
.sh-fm-btn:hover{background:rgba(255,255,255,.1)}
.sh-fm-btn.tog{padding:0 15px}
.sh-fm-btn.tog[aria-pressed='true'],.sh-fm.set .sh-fm-btn{background:rgba(255,212,0,.12);border-color:rgba(255,212,0,.5);color:#FFD400}
.sh-fm.set .sh-fm-btn{padding-right:36px}
.sh-fm-v{font-weight:800}
.sh-fm-btn svg{width:14px;height:14px;transition:transform .25s}
.sh-fm.open .sh-fm-btn svg{transform:rotate(180deg)}
.sh-fm-x{position:absolute;right:7px;top:50%;margin-top:-11px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(255,212,0,.22);
  color:#FFD400;cursor:pointer;font-size:10px;display:flex;align-items:center;justify-content:center}
.sh-fm-x:hover{background:#FFD400;color:#000}
.sh-fm-pop{position:absolute;left:0;top:calc(100% + 8px);z-index:25;min-width:210px;max-height:340px;overflow:auto;padding:6px;border-radius:16px;
  background:rgba(18,18,18,.93);backdrop-filter:blur(22px) saturate(1.6);border:1px solid rgba(255,255,255,.1);
  box-shadow:0 24px 60px rgba(0,0,0,.65);animation:sh-up .18s ease-out;display:grid;gap:2px}
.sh-fm-pop.wide{min-width:360px;grid-template-columns:repeat(2,1fr)}
.sh-fm-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:10px;border:0;background:none;
  color:#E6E6E6;font:inherit;font-size:13px;cursor:pointer;text-align:left}
.sh-fm-opt:hover{background:rgba(255,255,255,.08)}
.sh-fm-opt.on{color:#FFD400;font-weight:700}
.sh-fm-opt.on::after{content:'✓'}
.sh-browse{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:22px 40px 0}

@media (prefers-reduced-motion:reduce){
  .sh-view,.sh-rail.in .sh-card,.sh-grid .sh-card,.sh-slide.on .sh-hero-inner>*,.sh-top-btn i,.sh-overlay{animation:none!important}
  .sh-slide,.sh-slide .sh-hero-img,.sh-card-img img,.sh-nav-pill,.sh-top,.sh-rail-arrow{transition:none!important}
}
`

/* ------------------------------------------------------------------ icons */

const PlayIcon = () =>
  jsx('svg', { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'currentColor', children: jsx('path', { d: 'M8 5v14l11-7z' }) })

const CheckIcon = () =>
  jsxs('svg', {
    width: 15,
    height: 15,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    children: [jsx('path', { d: 'M20 6 9 17l-5-5' })]
  })

const PlusIcon = () =>
  jsxs('svg', {
    width: 17,
    height: 17,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round',
    children: [jsx('path', { d: 'M12 5v14M5 12h14' })]
  })

const Chevron = ({ dir }) =>
  jsx('svg', {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    children: jsx('path', { d: dir === 'left' ? 'M15 5l-7 7 7 7' : dir === 'down' ? 'M6 9l6 6 6-6' : 'M9 5l7 7-7 7' })
  })

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/* ------------------------------------------------------------------ atoms */

function tiltCard(e) {
  const el = e.currentTarget
  const box = el.getBoundingClientRect()
  el.style.setProperty('--ry', `${((e.clientX - box.left) / box.width - 0.5) * 10}deg`)
  el.style.setProperty('--rx', `${((e.clientY - box.top) / box.height - 0.5) * -10}deg`)
}

function settleCard(e) {
  e.currentTarget.style.setProperty('--rx', '0deg')
  e.currentTarget.style.setProperty('--ry', '0deg')
}

function Card({ row, onOpen, showBar, order = 0 }) {
  const p = posterOf(row)
  const inApp = Boolean(row.playInApp && row.playUrl)
  const bits = metaBits(row).slice(0, 2).join(' · ')
  const quality = qualityOf(row)
  return jsxs('button', {
    className: 'sh-card',
    style: { '--i': Math.min(order, 12) },
    onPointerMove: tiltCard,
    onPointerLeave: settleCard,
    onClick: () => onOpen(row),
    title: row.overview || row.title,
    children: [
      jsxs('div', {
        className: 'sh-card-img',
        children: [
          p ? jsx('img', { src: p, alt: '', loading: 'lazy' }) : jsx('div', { className: 'sh-card-noimg', children: row.title }),
          inApp ? jsx('span', { className: 'sh-card-tag', children: 'Play here' }) : null,
          quality ? jsx('span', { className: `sh-card-q${quality[1] >= 4 ? ' top' : ''}`, children: quality[0] }) : null,
          jsx('span', { className: 'sh-card-play', 'aria-hidden': true, children: jsx(PlayIcon, {}) }),
          bits ? jsx('span', { className: 'sh-card-info', children: bits }) : null,
          showBar && row.progress
            ? jsxs('div', {
                className: 'sh-card-bar',
                children: [jsx('i', { style: { width: `${Math.round(row.progress * 100)}%` } })]
              })
            : null
        ]
      }),
      jsx('div', { className: 'sh-card-name', children: row.title })
    ]
  })
}

// A shelf of posters: arrows scroll it, and its cards rise in once when it first comes into view.
function Rail({ title, items, onOpen, showBar }) {
  const root = useRef(null)
  const scroller = useRef(null)
  const [seen, setSeen] = useState(false)
  const [edge, setEdge] = useState({ start: true, end: false })

  useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSeen(true)
      return undefined
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: 0.05 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const sync = useCallback(() => {
    const el = scroller.current
    if (!el) return
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }, [])

  useEffect(() => {
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [items.length, sync])

  const nudge = (dir) => {
    const el = scroller.current
    if (el) el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.8), behavior: 'smooth' })
  }

  return jsxs('section', {
    ref: root,
    className: `sh-rail${seen ? ' in' : ''}`,
    children: [
      jsxs('div', {
        className: 'sh-rail-head',
        children: [
          jsx('h3', { className: 'sh-rail-title', children: title }),
          jsx('span', { className: 'sh-rail-count', children: items.length })
        ]
      }),
      jsxs('div', {
        className: 'sh-rail-body',
        children: [
          jsx('button', {
            className: `sh-rail-arrow prev${edge.start ? ' off' : ''}`,
            'aria-label': `Scroll ${title} left`,
            tabIndex: -1,
            onClick: () => nudge(-1),
            children: jsx('span', { children: jsx(Chevron, { dir: 'left' }) })
          }),
          jsx('div', {
            ref: scroller,
            className: 'sh-rail-scroll',
            onScroll: sync,
            children: items.map((row, i) => jsx(Card, { row, onOpen, showBar, order: i }, row.id))
          }),
          jsx('button', {
            className: `sh-rail-arrow next${edge.end ? ' off' : ''}`,
            'aria-label': `Scroll ${title} right`,
            tabIndex: -1,
            onClick: () => nudge(1),
            children: jsx('span', { children: jsx(Chevron, { dir: 'right' }) })
          })
        ]
      })
    ]
  })
}

function MetaRow({ bits }) {
  return jsxs('div', {
    className: 'sh-hero-meta',
    children: bits.flatMap((b, i) =>
      i === 0
        ? [jsx('span', { children: b }, `v${i}`)]
        : [jsx('span', { className: 'sh-sep' }, `s${i}`), jsx('span', { children: b }, `v${i}`)]
    )
  })
}

const HERO_COUNT = 10

// The featured title first, then the rest taken round-robin from every shelf so ten picks are not one genre.
function pickHeroes(hero, groups) {
  const seen = new Set()
  const out = []
  const add = (row) => {
    if (row && row.id && row.backdrop && !seen.has(row.id) && out.length < HERO_COUNT) {
      seen.add(row.id)
      out.push(row)
    }
  }
  add(hero)
  const lists = groups.map((g) => g.items || [])
  for (let i = 0; out.length < HERO_COUNT && lists.some((l) => i < l.length); i += 1) lists.forEach((l) => add(l[i]))
  return out.length ? out : hero ? [hero] : []
}

// Everything the Home page can browse by: genres the backend already grouped, and the picture tiers present.
function browseOptions(groups, cont) {
  const seen = new Set()
  const rows = []
  ;[...groups.flatMap((g) => g.items || []), ...cont].forEach((r) => {
    if (r && r.id && !seen.has(r.id)) {
      seen.add(r.id)
      rows.push(r)
    }
  })
  const best = rows
    .filter((r) => qualityOf(r))
    .sort((a, b) => qualityOf(b)[1] - qualityOf(a)[1] || Number(b.rankRating || 0) - Number(a.rankRating || 0))
  const tiers = [...new Set(best.map((r) => qualityOf(r)[0]))]
  const genres = groups.filter((g) => String(g.key).startsWith('genre:')).map((g) => g.title)
  return { best: best.slice(0, 30), tiers, genres, rows }
}

// "Up next": same kind and shared genres first, then better picture and rating.
function similarTo(row, rows, limit = 14) {
  const mine = new Set(row.genres || [])
  return rows
    .filter((r) => r.id !== row.id)
    .map((r) => ({
      r,
      score:
        (r.genres || []).filter((g) => mine.has(g)).length * 3 +
        (r.kind === row.kind ? 2 : 0) +
        (qualityOf(r)?.[1] || 0) * 0.2 +
        Number(r.rankRating || 0) * 0.05
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.r)
}

function upNextItem(r) {
  return {
    id: r.id,
    title: r.title,
    sub: metaBits(r).slice(0, 2).join(' · '),
    thumb: r.backdrop || posterOf(r),
    badge: qualityOf(r)?.[0] || (r.playInApp ? 'Play here' : null)
  }
}

function BrowseStrip({ genres, tiers, onPick }) {
  if (!genres.length && !tiers.length) return null
  return jsxs('div', {
    className: 'sh-browse',
    children: [
      tiers.length ? jsx(FilterMenu, { label: 'Quality', value: '', options: tiers, onChange: (v) => v && onPick({ quality: v }) }) : null,
      genres.length ? jsx(FilterMenu, { label: 'Genre', value: '', options: genres, onChange: (v) => v && onPick({ genre: v }) }) : null
    ]
  })
}

function HeroSlide({ row, on, onOpen }) {
  const bg = row.backdrop || posterOf(row)
  return jsxs('div', {
    className: `sh-slide${on ? ' on' : ''}`,
    'aria-hidden': !on,
    children: [
      bg ? jsx('div', { className: 'sh-hero-img', style: { backgroundImage: `url(${bg})` } }) : null,
      jsx('div', { className: 'sh-hero-veil' }),
      jsxs('div', {
        className: 'sh-hero-inner',
        children: [
          jsx('span', { className: 'sh-kicker', children: 'Recommended today' }),
          jsx('h1', { className: 'sh-hero-title', children: row.title }),
          jsx(MetaRow, { bits: metaBits(row) }),
          jsxs('div', {
            className: 'sh-checks',
            children: [
              jsxs('span', {
                className: 'sh-check',
                children: [
                  jsx(CheckIcon, {}),
                  jsx('span', { children: row.playInApp ? 'Watch free, right here' : 'Watch on your subscription' })
                ]
              }),
              jsxs('span', {
                className: 'sh-check',
                children: [jsx(CheckIcon, {}), jsx('span', { children: 'Stream anytime, anywhere' })]
              })
            ]
          }),
          row.overview ? jsx('p', { className: 'sh-hero-plot', children: row.overview }) : null,
          jsxs('div', {
            className: 'sh-hero-actions',
            children: [
              jsxs('button', {
                className: 'sh-btn-play',
                onClick: () => onOpen(row),
                children: [jsx(PlayIcon, {}), jsx('span', { children: 'Play Now' })]
              }),
              jsx('button', {
                className: 'sh-btn-round',
                'aria-label': 'More details',
                onClick: () => onOpen(row),
                children: jsx(PlusIcon, {})
              })
            ]
          })
        ]
      })
    ]
  })
}

// Ten recommendations, one at a time. The progress bar of the active dot IS the autoplay timer:
// when its animation ends the next slide shows, and hovering or focusing pauses both together.
function HeroCarousel({ rows, onOpen }) {
  const n = rows.length
  const [cur, setCur] = useState(0)
  const [paused, setPaused] = useState(false)
  const step = useCallback((d) => setCur((v) => (v + d + n) % n), [n])
  const auto = n > 1 && !prefersReducedMotion()
  if (!n) return null
  const at = cur % n

  return jsxs('section', {
    className: `sh-hero sh-car${paused ? ' paused' : ''}`,
    role: 'region',
    'aria-roledescription': 'carousel',
    'aria-label': 'Recommended today',
    tabIndex: 0,
    onMouseEnter: () => setPaused(true),
    onMouseLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: () => setPaused(false),
    onKeyDown: (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        step(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        step(-1)
      }
    },
    children: [
      // Only the slide on screen and its two neighbours exist, so ten backdrops are not fetched up front.
      ...rows.map((row, k) => {
        const gap = Math.min((k - at + n) % n, (at - k + n) % n)
        return gap > 1 ? null : jsx(HeroSlide, { row, on: k === at, onOpen }, row.id)
      }),
      n > 1
        ? jsx('button', { className: 'sh-car-arrow prev', 'aria-label': 'Previous recommendation', onClick: () => step(-1), children: jsx(Chevron, { dir: 'left' }) })
        : null,
      n > 1
        ? jsx('button', { className: 'sh-car-arrow next', 'aria-label': 'Next recommendation', onClick: () => step(1), children: jsx(Chevron, { dir: 'right' }) })
        : null,
      n > 1
        ? jsxs('div', {
            className: 'sh-car-nav',
            children: [
              jsx('div', {
                className: 'sh-car-dots',
                children: rows.map((row, k) =>
                  jsx(
                    'button',
                    {
                      className: `sh-car-dot${k === at ? ' on' : ''}`,
                      'aria-label': `Show ${row.title}`,
                      'aria-current': k === at,
                      onClick: () => setCur(k),
                      children: k === at ? jsx('i', { className: auto ? 'run' : '', onAnimationEnd: () => step(1) }, `${row.id}:${at}`) : null
                    },
                    row.id
                  )
                )
              }),
              jsx('span', { className: 'sh-car-count', children: `${String(at + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}` })
            ]
          })
        : null
    ]
  })
}

/* ------------------------------------------------------------------ stage */

const strokeIcon = (d, size = 14, w = 2.2) => () =>
  jsx('svg', {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: w,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    children: jsx('path', { d })
  })

const ExpandIcon = strokeIcon('M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5')
const CompressIcon = strokeIcon('M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5')
const CloseIcon = strokeIcon('M6 6l12 12M18 6 6 18')
const ArrowIcon = strokeIcon('M7 17 17 7M8 7h9v9', 13, 2.4)

const withParams = (url, extra) => `${url}${url.includes('?') ? '&' : '?'}${extra}`

// JustWatch is the fallback when we do not know a title's services: it is the same data TMDB shows.
const JW_PATH = { GB: 'uk' }
const searchOnline = (title, region) =>
  openExternal(`https://www.justwatch.com/${JW_PATH[region] || String(region || 'RO').toLowerCase()}/search?q=${encodeURIComponent(title)}`)

/**
 * The one player frame: a 16:9 picture with its control bar UNDER it, never over it, so the
 * embedded player's own buttons (YouTube's title, share, logo) stay clear. The Fullscreen button
 * takes the whole frame, bar included, to real full screen.
 */
function Stage({ label, onClose, canFullscreen = true, live = true, framed = false, tools = null, children }) {
  const ref = useRef(null)
  const [fs, setFs] = useState(false)
  // Full screen hides the bar and the cursor after a moment, and any movement brings them back.
  const idle = useIdle(ref, fs)

  useEffect(() => {
    const sync = () => setFs(document.fullscreenElement === ref.current)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const toggleFs = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else ref.current?.requestFullscreen?.()
  }, [])

  return jsxs('div', {
    className: `sh-stage${fs ? ' fs' : ''}${idle ? ' idle' : ''}`,
    ref,
    tabIndex: -1,
    onKeyDown: (e) => {
      if (canFullscreen && (e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        toggleFs()
      }
    },
    children: [
      jsx('div', { className: 'sh-stage-view', children }),
      // An embedded player swallows pointer events, so a thin strip at the top is what wakes the bar over it.
      framed && fs ? jsx('div', { className: 'sh-stage-hot', 'aria-hidden': true }) : null,
      jsxs('div', {
        className: 'sh-stage-bar',
        children: [
          jsxs('span', {
            className: 'sh-stage-chip',
            children: [live ? jsx('span', { className: 'sh-stage-live', 'aria-hidden': true }) : null, label]
          }),
          jsxs('div', {
            className: 'sh-stage-tools',
            children: [
              tools,
              canFullscreen
                ? jsxs('button', {
                    className: 'sh-tool',
                    onClick: toggleFs,
                    title: fs ? 'Exit fullscreen (F)' : 'Fullscreen (F)',
                    children: [jsx(fs ? CompressIcon : ExpandIcon, {}), fs ? 'Exit' : 'Fullscreen']
                  })
                : null,
              onClose
                ? jsx('button', { className: 'sh-tool icon', onClick: onClose, 'aria-label': 'Close player', title: 'Close', children: jsx(CloseIcon, {}) })
                : null
            ]
          })
        ]
      })
    ]
  })
}

function Trailer({ row, onClose, setup }) {
  const [cc, setCc] = useState('off')
  if (!row.trailerUrl) {
    return jsx(Stage, {
      label: 'Trailer',
      onClose,
      canFullscreen: false,
      live: false,
      children: jsxs('div', {
        className: 'sh-hand',
        children: [
          jsx('h3', { children: 'No trailer yet' }),
          jsx('p', {
            children: setup.keySet
              ? 'TMDB has no verified trailer for this title.'
              : 'Add a free TMDB key and trailers appear for every title.'
          }),
          setup.keySet ? null : jsx('button', { className: 'sh-btn-play', onClick: setup.open, children: 'Set up in 1 minute' })
        ]
      })
    })
  }
  return jsx(Stage, {
    label: 'Trailer',
    onClose,
    framed: true,
    tools: jsx(CcMenu, { value: cc, onChange: setCc, youtube: true }),
    children: jsx('iframe', {
      key: cc,
      className: 'sh-stage-media',
      src: withParams(row.trailerUrl, `autoplay=1&fs=0&rel=0&modestbranding=1${cc.startsWith('live:') ? `&cc_load_policy=1&cc_lang_pref=${cc.slice(5)}&hl=${cc.slice(5)}` : ''}`),
      title: `Trailer ${row.title}`,
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      allowFullScreen: true
    })
  })
}

/* ------------------------------------------------------------------ detail */

function Detail({ api, row, playback, setup, related = [], onClose, onPlay, onWatch, onEpisode, onProgress, onSave, saved }) {
  const [trailer, setTrailer] = useState(false)
  const [more, setMore] = useState(false)

  // A title picked from "Up next" starts with its film, not the previous trailer.
  useEffect(() => {
    setTrailer(false)
    setMore(false)
  }, [row?.id])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const series = row?.kind === 'show' ? row.ids?.jellyfin : null
  const episodesQ = useQuery({
    queryKey: ['streaming', 'jellyfin', 'episodes', series],
    queryFn: () => api.jellyfinEpisodes(series),
    enabled: Boolean(series),
    staleTime: 60000
  })
  const episodes = (series && episodesQ.data?.items) || []

  if (!row) return null
  const bg = row.backdrop || posterOf(row)
  const playing = Boolean(playback && playback.titleId === row.id)
  const stage = trailer
    ? jsx(Trailer, { row, setup })
    : playing
      ? jsx(Player, { api, playback, setup, onProgress }, `${playback.titleId}:${playback.itemId || ''}`)
      : null
  const bits = [...metaBits(row), ...(row.genres || []).slice(0, 3)]
  const longPlot = (row.overview || '').length > 190

  return jsxs('div', {
    className: 'sh-dt',
    children: [
      bg ? jsx('div', { className: 'sh-dt-bg', style: { backgroundImage: `url(${bg})` } }) : null,
      jsxs('button', { className: 'sh-close', onClick: onClose, 'aria-label': 'Close', title: 'Close (Esc)', children: [jsx(CloseIcon, {}), 'Close'] }),
      jsxs('div', {
        className: 'sh-watch',
        children: [
          jsxs('div', {
            className: 'sh-watch-main',
            children: [
              stage,
              jsxs('div', {
                className: 'sh-info-top',
                children: [
                  jsxs('div', { children: [jsx('h1', { className: 'sh-info-title', children: row.title }), jsx(MetaRow, { bits })] }),
                  jsxs('div', {
                    className: 'sh-info-act',
                    children: [
                      jsx('button', {
                        className: `sh-btn-round${saved ? ' saved' : ''}`,
                        'aria-label': saved ? 'Remove from list' : 'Add to list',
                        title: saved ? 'Remove from list' : 'Add to list',
                        onClick: () => onSave(row),
                        children: saved ? jsx(CheckIcon, {}) : jsx(PlusIcon, {})
                      }),
                      jsx('button', {
                        className: `sh-btn-ghostpill${trailer ? ' on' : ''}`,
                        'aria-pressed': trailer,
                        onClick: () => setTrailer((v) => !v),
                        children: trailer ? 'Back to film' : 'Trailer'
                      })
                    ]
                  })
                ]
              }),
              row.overview ? jsx('p', { className: `sh-info-plot${more ? ' open' : ''}`, children: row.overview }) : null,
              row.overview && longPlot
                ? jsx('button', { className: 'sh-info-more', onClick: () => setMore((v) => !v), children: more ? 'Show less' : 'Show more' })
                : null,
              row.cast ? jsxs('p', { className: 'sh-info-cast', children: [jsx('b', { children: 'Starring: ' }), row.cast] }) : null,
              jsx(OffersStrip, { row, playing, setup, onPlay })
            ]
          }),
          episodes.length
            ? jsx(UpNext, {
                title: 'Episodes',
                items: episodes.map((e) => ({
                  id: e.id,
                  title: e.title,
                  sub: [e.season == null ? null : `Season ${e.season}`, e.episode == null ? null : `Episode ${e.episode}`].filter(Boolean).join(' · '),
                  thumb: e.thumb,
                  badge: playing && playback.itemId === e.id ? 'Playing' : e.played ? 'Watched' : null
                })),
                onPick: (id) => {
                  setTrailer(false)
                  onEpisode(row, episodes.find((e) => e.id === id))
                }
              })
            : jsx(UpNext, {
            title: 'Up next',
            items: related.map(upNextItem),
            onPick: (id) => {
              const next = related.find((r) => r.id === id)
              if (next) onWatch(next)
            }
          })
        ]
      })
    ]
  })
}

/* ------------------------------------------------------------------ where to watch */

const KIND_LABEL = { flatrate: 'Subscription', free: 'Free', ads: 'With ads', rent: 'Rent', buy: 'Buy' }
const KIND_ORDER = { free: 0, ads: 1, flatrate: 2, rent: 3, buy: 4 }

// Light brand tints (Pluto yellow, Plex amber) need dark lettering on the tile.
function isLightTint(hex) {
  const n = parseInt(String(hex).slice(1), 16)
  if (Number.isNaN(n)) return false
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160
}

function OfferChip({ row, offer, lead, playing, onPlay }) {
  const name = offer.label || LABEL[offer.provider] || offer.provider
  const tint = TINT[offer.provider] || '#6E6E6E'
  const kind = lead ? (playing ? 'Playing here' : 'In this window') : `${KIND_LABEL[offer.kind] || offer.kind}${offer.free && offer.kind !== 'free' ? ' · Free' : ''}`
  return jsxs('button', {
    className: `sh-wo-chip${lead ? ' lead' : ''}`,
    style: { '--tint': tint },
    disabled: !lead && !offer.url,
    title: lead ? 'Plays in this window' : `Open ${name}`,
    onClick: () => (lead ? onPlay(row) : openExternal(offer.url)),
    children: [
      jsx('span', { className: `sh-wo-logo${isLightTint(tint) ? ' dark' : ''}`, 'aria-hidden': true, children: String(name).charAt(0).toUpperCase() }),
      jsxs('span', { className: 'sh-wo-text', children: [jsx('span', { className: 'sh-wo-name', children: name }), jsx('span', { className: 'sh-wo-kind', children: kind })] }),
      lead ? jsx(PlayIcon, {}) : jsx(ArrowIcon, {})
    ]
  })
}

// One row under the player: free first, the service that plays here highlighted.
function OffersStrip({ row, playing, setup, onPlay }) {
  const offers = (row.offers || [])
    .map((offer, index) => ({ offer, index }))
    .sort((a, b) => (KIND_ORDER[a.offer.kind] ?? 5) - (KIND_ORDER[b.offer.kind] ?? 5) || a.index - b.index)
  const needsKey = !setup.keySet
  return jsxs('section', {
    className: 'sh-wo',
    'aria-label': 'Where to watch',
    children: [
      jsxs('div', { className: 'sh-wo-head', children: ['Where to watch', offers.length ? jsx('b', { children: offers.length }) : null] }),
      offers.length
        ? jsx('div', {
            className: 'sh-wo-row',
            children: offers.map(({ offer, index }) =>
              jsx(OfferChip, { row, offer, lead: Boolean(row.playInApp && index === 0), playing, onPlay }, `${offer.provider}:${offer.kind}:${index}`)
            )
          })
        : jsxs('div', {
            className: 'sh-wo-empty',
            children: [
              jsx('span', { children: needsKey ? 'Add a free TMDB key to see which services carry this title.' : 'None of your services carry it right now.' }),
              jsx('button', { className: needsKey ? 'sh-btn-play' : 'sh-btn-ghostpill', onClick: setup.open, children: needsKey ? 'Set up' : 'Open setup' }),
              jsx('button', { className: 'sh-btn-ghostpill', onClick: () => searchOnline(row.title, setup.region), children: 'Search online ↗' })
            ]
          })
    ]
  })
}

/* ------------------------------------------------------------------ player */

// Subscription services cannot be embedded (no DRM module here, and they forbid framing), so the
// frame says so plainly and opens the service itself — or, when no service is known, says why.
function HandOff({ playback, setup }) {
  const known = Boolean(playback.provider)
  const name = LABEL[playback.provider] || playback.provider
  const tint = TINT[playback.provider] || '#6E6E6E'
  const needsKey = !setup.keySet
  return jsxs('div', {
    className: 'sh-hand',
    children: [
      playback.art ? jsx('div', { className: 'sh-hand-art', style: { backgroundImage: `url(${playback.art})` } }) : null,
      jsx('span', {
        className: `sh-hand-logo${isLightTint(tint) ? ' dark' : ''}`,
        style: { '--tint': tint },
        'aria-hidden': true,
        children: known ? String(name).charAt(0).toUpperCase() : '?'
      }),
      jsx('h3', { children: known ? `Watch on ${name}` : 'Where does this stream?' }),
      jsx('p', {
        children: known
          ? `${name} only plays in its own site or app because of copy protection. We open it there${playback.resumeAt ? ' and you pick up where you left off' : ''}.`
          : needsKey
            ? 'Add a free TMDB key and Streaming shows every service that carries this title in your country.'
            : 'None of your services carry this title right now. You can look it up online or switch more services on.'
      }),
      jsxs('div', {
        className: 'sh-hand-btns',
        children: [
          known && playback.externalUrl
            ? jsx('button', { className: 'sh-btn-play', onClick: () => openExternal(playback.externalUrl), children: `Open ${name} ↗` })
            : null,
          !known && needsKey
            ? jsx('button', { className: 'sh-btn-play', onClick: setup.open, children: 'Set up in 1 minute' })
            : null,
          !known
            ? jsx('button', { className: 'sh-btn-ghostpill', onClick: () => searchOnline(playback.title, setup.region), children: 'Search online ↗' })
            : null
        ]
      })
    ]
  })
}

function Player({ api, playback, setup, onClose, onProgress }) {
  const [pct, setPct] = useState(0)
  const [cc, setCc] = useState('off') // 'off' | 't:<lang>' (a file) | 'live:<lang>' (made on the fly)
  const [failed, setFailed] = useState(false)
  // Asked with CORS first, which the sharper picture and the live captions need. A server that does not
  // allow it still plays, without them.
  const [open, setOpen] = useState(true)
  const videoRef = useRef(null)
  const reported = useRef(0)

  const report = useCallback(
    (value) => {
      if (!playback?.titleId) return
      if (Math.abs(value - reported.current) < 0.02) return
      reported.current = value
      onProgress?.(playback.titleId, value)
    },
    [playback, onProgress]
  )

  const subs = Array.isArray(playback.subtitles) ? playback.subtitles : []
  const isYouTube = /youtube\.com\/embed|youtu\.be/.test(playback.playUrl || '')
  const name = LABEL[playback.provider] || 'Streaming'
  const wanted = cc.startsWith('live:') ? cc.slice(5) : ''
  // A YouTube frame is closed to this page, so there the choice goes to YouTube's own captions.
  const live = useLiveSubtitles({ api, videoRef, lang: isYouTube || !open ? '' : wanted })
  const upscale = useUpscale({ videoRef, source: `${playback.playUrl}:${open}`, enabled: !isYouTube, readable: open })
  const words = useTrackText({ videoRef, lang: cc.startsWith('t:') ? cc.slice(2) : '', overlay: upscale.state === 'on', source: `${playback.playUrl}:${open}` })
  useHls({ videoRef, url: playback.hls ? playback.playUrl : '', onFail: () => setFailed(true) })

  if (playback.loading || playback.error || failed) {
    return jsx(Stage, {
      label: name,
      onClose,
      canFullscreen: false,
      live: false,
      children: jsxs('div', {
        className: 'sh-hand',
        role: 'status',
        children: [
          jsx('h3', { children: playback.loading ? 'Opening…' : 'This could not be played' }),
          playback.loading ? null : jsx('p', { children: playback.error || 'The file did not open. Its server may be offline, or the format is not one Brain can play.' })
        ]
      })
    })
  }

  if (!playback.inApp || !playback.playUrl) {
    return jsx(Stage, {
      label: playback.provider ? name : 'Streaming',
      onClose,
      canFullscreen: false,
      live: false,
      children: jsx(HandOff, { playback, setup })
    })
  }

  const ccTool = jsxs(Fragment, {
    children: [
      isYouTube ? null : jsx(UpscaleMenu, { upscale }),
      jsx(CcMenu, { value: cc, onChange: setCc, tracks: subs, youtube: isYouTube, liveAllowed: open })
    ]
  })

  return jsx(Stage, {
    label: `${name}${playback.provider === 'archive' && pct ? ` · ${Math.round(pct * 100)}% watched` : ''}`,
    onClose,
    framed: isYouTube,
    tools: ccTool,
    children: isYouTube
      ? jsx('iframe', {
          key: wanted,
          className: 'sh-stage-media',
          src: withParams(playback.playUrl, `autoplay=1&fs=0&rel=0&modestbranding=1${wanted ? `&cc_load_policy=1&cc_lang_pref=${wanted}&hl=${wanted}` : ''}`),
          title: playback.title,
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen',
          allowFullScreen: true
        })
      : jsxs(Fragment, {
          children: [
            jsx(
          'video',
          {
            ref: videoRef,
            className: 'sh-stage-media',
            src: playback.hls ? undefined : playback.playUrl,
            onError: () => {
              if (playback.hls) return
              if (open) setOpen(false)
              else setFailed(true)
            },
            controls: true,
            controlsList: 'nofullscreen',
            autoPlay: true,
            playsInline: true,
            crossOrigin: open ? 'anonymous' : undefined,
            onTimeUpdate: (e) => {
              const el = e.currentTarget
              if (!el.duration) return
              setPct(el.currentTime / el.duration)
              report(el.currentTime / el.duration)
            },
            onEnded: () => report(1),
            onLoadedMetadata: (e) => {
              const el = e.currentTarget
              if (playback.resumeAt > 0.02 && el.duration) {
                el.currentTime = Math.min(playback.resumeAt * el.duration, el.duration - 5)
              }
            },
            children: subs.map((t) =>
              jsx('track', { kind: 'subtitles', src: t.url, srcLang: t.lang, label: t.label, default: false }, t.lang)
            )
          },
          `${playback.playUrl}:${open}`
        ),
            jsx(UpscaleLayer, { upscale }),
            words ? jsx('div', { className: 'sh-cap-layer', children: jsx('div', { className: 'sh-cap', style: { whiteSpace: 'pre-line' }, children: words }) }) : null,
            jsx(LiveCaption, { live })
          ]
        })
  })
}

/* ------------------------------------------------------------------ movies / shows */

// A pill that opens a short list: one control instead of a row of chips.
function FilterMenu({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false)
    }
    const esc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const pick = (v) => {
    onChange(v)
    setOpen(false)
  }

  return jsxs('div', {
    ref: root,
    className: `sh-fm${open ? ' open' : ''}${value ? ' set' : ''}`,
    children: [
      jsxs('button', {
        className: 'sh-fm-btn',
        'aria-haspopup': 'listbox',
        'aria-expanded': open,
        onClick: () => setOpen((v) => !v),
        children: [jsx('span', { children: label }), value ? jsx('span', { className: 'sh-fm-v', children: value }) : null, jsx(Chevron, { dir: 'down' })]
      }),
      value ? jsx('button', { className: 'sh-fm-x', 'aria-label': `Clear ${label}`, onClick: () => onChange(''), children: '✕' }) : null,
      open
        ? jsxs('div', {
            className: `sh-fm-pop${options.length > 8 ? ' wide' : ''}`,
            role: 'listbox',
            children: [
              jsx('button', { className: `sh-fm-opt${value ? '' : ' on'}`, role: 'option', 'aria-selected': !value, onClick: () => pick(''), children: `Any ${label.toLowerCase()}` }),
              ...options.map((o) =>
                jsx('button', { className: `sh-fm-opt${value === o ? ' on' : ''}`, role: 'option', 'aria-selected': value === o, onClick: () => pick(o), children: o }, o)
              )
            ]
          })
        : null
    ]
  })
}

const SORTS = [
  ['rank', 'Top rated'],
  ['new', 'Newest'],
  ['title', 'A–Z']
]

function TitleGrid({ api, kind, seed, onOpen, tmdbKeySet }) {
  const [sort, setSort] = useState('rank')
  const [playable, setPlayable] = useState(false)
  const [pages, setPages] = useState(1)
  const [genre, setGenre] = useState('')
  const [quality, setQuality] = useState('')
  const label = kind === 'movie' ? 'Movies' : 'Shows'

  useEffect(() => setPages(1), [kind, sort, playable, quality])
  useEffect(() => {
    setGenre('')
    setQuality('')
  }, [kind])
  // Arriving from a Home chip applies that filter.
  useEffect(() => {
    if (!seed?.n) return
    setGenre(seed.genre || '')
    setQuality(seed.quality || '')
  }, [seed?.n])

  const q = useQuery({
    queryKey: ['streaming', 'titles', kind, sort, playable || Boolean(quality), pages],
    // A picture tier is only known for titles that play here, so asking for one asks for those.
    queryFn: () => api.titles(`kind=${kind}&sort=${sort}&playable=${playable || Boolean(quality)}&limit=${40 * pages}`),
    placeholderData: (prev) => prev
  })
  const all = q.data?.items || []
  const total = q.data?.total || 0
  const counts = new Map()
  all.forEach((r) => (r.genres || []).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1)))
  const genres = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([g]) => g)
  const items = all.filter((r) => (!genre || (r.genres || []).includes(genre)) && (!quality || qualityOf(r)?.[0] === quality))

  return jsxs(Fragment, {
    children: [
      jsxs('div', {
        className: 'tv-wrap',
        style: { paddingBottom: 0 },
        children: [
          jsx('h1', { className: 'tv-h1', children: label }),
          jsx('p', {
            className: 'tv-sub',
            children:
              kind === 'show' && !tmdbKeySet
                ? 'Series from TVmaze. Add a free TMDB key in Setup to see where each one streams in your country.'
                : `${total} in the catalog.`
          })
        ]
      }),
      jsxs('div', {
        className: 'sh-toolbar',
        children: [
          jsx('div', {
            className: 'sh-seg',
            role: 'group',
            'aria-label': 'Sort',
            children: SORTS.map(([id, text]) => jsx('button', { 'aria-pressed': sort === id, onClick: () => setSort(id), children: text }, id))
          }),
          genres.length ? jsx(FilterMenu, { label: 'Genre', value: genre, options: genres, onChange: setGenre }) : null,
          jsx(FilterMenu, { label: 'Quality', value: quality, options: QUALITY_CHIPS, onChange: setQuality }),
          jsx('button', { className: 'sh-fm-btn tog', 'aria-pressed': playable, onClick: () => setPlayable((v) => !v), children: 'Plays here' }),
          jsx('span', { className: 'sh-toolbar-count', children: `${items.length} ${items.length === 1 ? 'title' : 'titles'}` })
        ]
      }),
      q.isError
        ? jsx('div', { className: 'sh-blank', role: 'alert', children: `Could not load ${label.toLowerCase()}.` })
        : q.isLoading
          ? jsx('div', { className: 'sh-grid', children: jsx(Skeleton, { style: { height: 270, gridColumn: '1 / -1' } }) })
          : items.length
            ? jsxs(Fragment, {
                children: [
                  jsx('div', { className: 'sh-grid', children: items.map((row, i) => jsx(Card, { row, onOpen, order: i }, row.id)) }),
                  !genre && !quality && items.length < total
                    ? jsx('div', {
                        className: 'tv-more',
                        children: jsx('button', { className: 'sh-btn-ghostpill', onClick: () => setPages((n) => n + 1), children: `Show more (${total - items.length} left)` })
                      })
                    : null
                ]
              })
            : jsx('div', { className: 'sh-blank', children: 'Nothing here with these filters.' })
    ]
  })
}

/* ------------------------------------------------------------------ top bar */

const SlidersIcon = strokeIcon('M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', 14, 2)
const NAV = [
  ['home', 'Home', 'M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10'],
  ['movies', 'Movies', 'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4'],
  ['shows', 'Shows', 'M4 7h16v11H4zM9 3l3 4 3-4'],
  ['tv', 'TV Channels', 'M12 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 19a10 10 0 0 1 0-14M19.1 5a10 10 0 0 1 0 14'],
  ['websites', 'Websites', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18']
].map(([id, label, d]) => [id, label, strokeIcon(d, 15, 2)])

// Sections as a segmented control; one pill glides under the active one.
function NavBar({ view, onChange }) {
  const refs = useRef({})
  const [pill, setPill] = useState({ x: 0, w: 0, ready: false })

  const measure = useCallback(() => {
    const el = refs.current[view]
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth, ready: true })
  }, [view])

  useEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  return jsxs('nav', {
    className: 'sh-nav',
    'aria-label': 'Sections',
    children: [
      jsx('span', { className: `sh-nav-pill${pill.ready ? ' on' : ''}`, style: { width: pill.w, transform: `translateX(${pill.x}px)` } }),
      ...NAV.map(([id, label, Icon]) =>
        jsxs(
          'button',
          {
            ref: (el) => {
              refs.current[id] = el
            },
            'aria-current': view === id ? 'page' : undefined,
            onClick: () => onChange(id),
            children: [jsx(Icon, {}), label]
          },
          id
        )
      )
    ]
  })
}

/* ------------------------------------------------------------------ page */

function Page({ api }) {
  const [query, setQuery] = useState('')
  const [playback, setPlayback] = useState(null)
  const [detail, setDetail] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [view, setView] = useState('home')
  const [scrolled, setScrolled] = useState(false)
  const [seed, setSeed] = useState({ n: 0 })
  const pageRef = useRef(null)
  const cursor = useRef(0)

  const statusQ = useQuery({
    queryKey: ['streaming', 'status'],
    queryFn: () => api.status(),
    refetchInterval: 60000
  })
  const catalogQ = useQuery({ queryKey: ['streaming', 'catalog'], queryFn: () => api.catalog() })
  const searchQ = useQuery({
    queryKey: ['streaming', 'search', query],
    queryFn: () => api.search(query),
    enabled: query.trim().length > 0
  })

  // A new section starts at the top.
  useEffect(() => {
    pageRef.current?.scrollTo({ top: 0 })
  }, [view])

  const showToast = useCallback((msg) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 3200)
  }, [])

  // A Jellyfin address carries the server's key, so it is asked for when something is about to play.
  const openJellyfin = useCallback((titleId, ask) => {
    ask
      .then((res) => ({ playUrl: res.playUrl, hls: res.hls, subtitles: res.subtitles || [], itemId: res.itemId }))
      .catch((e) => ({ error: errorText(e) }))
      .then((patch) => setPlayback((prev) => (prev && prev.titleId === titleId ? { ...prev, loading: false, ...patch } : prev)))
  }, [])

  const startPlayback = useCallback(
    async (row) => {
      if (!row) return
      const opened = api.play(row.id)
      const own = isJellyfin(row.playUrl)
      if (own) openJellyfin(row.id, opened)
      else opened.catch(() => {})
      const offer = (row.offers || [])[0] || {}
      setPlayback({
        loading: own,
        titleId: row.id,
        title: row.title,
        playUrl: row.playUrl,
        inApp: Boolean(row.playInApp && row.playUrl),
        externalUrl: offer.url,
        provider: offer.provider,
        art: row.backdrop || posterOf(row),
        resumeAt: row.progress || 0,
        subtitles: row.subtitles || []
      })
      queryClient.invalidateQueries({ queryKey: ['streaming', 'catalog'] })
    },
    [api, openJellyfin]
  )

  const playEpisode = useCallback(
    (row, episode) => {
      if (!episode) return
      setPlayback({
        titleId: row.id,
        itemId: episode.id,
        title: `${row.title}: ${episode.title}`,
        loading: true,
        inApp: true,
        provider: 'jellyfin',
        art: row.backdrop || posterOf(row),
        resumeAt: 0,
        subtitles: []
      })
      openJellyfin(row.id, api.jellyfinPlay(episode.id))
    },
    [api, openJellyfin]
  )

  // Opening a title goes straight to watching it: there is no page in between.
  const openDetail = useCallback(
    (row) => {
      if (!row) return
      setDetail(row)
      startPlayback(row)
      // The list knows a title's name and poster; its trailer, cast and services come now.
      api
        .title(row.id)
        .then(({ title }) => {
          const full = withDetails(title)
          setDetail((prev) => (prev && prev.id === row.id ? { ...prev, ...full } : prev))
          const offer = (full.offers || [])[0]
          if (offer) setPlayback((prev) => (prev && prev.titleId === row.id && !prev.inApp ? { ...prev, provider: offer.provider, externalUrl: offer.url } : prev))
        })
        .catch(() => {})
    },
    [api, startPlayback]
  )

  const toggleSave = useCallback(
    async (row) => {
      if (!row) return
      try {
        const res = await api.save(row.id)
        showToast(res.isSaved ? `Saved: ${row.title}` : `Removed: ${row.title}`)
        queryClient.invalidateQueries({ queryKey: ['streaming'] })
        setDetail((prev) => (prev && prev.id === row.id ? { ...prev, saved: res.isSaved } : prev))
      } catch {
        showToast('Could not save that title.')
      }
    },
    [api, showToast]
  )

  const onProgress = useCallback((id, p) => api.progress(id, p).catch(() => {}), [api])

  /* agent commands — socket wake-ups, polling as the fallback */
  useEffect(() => {
    let stop = null
    let timer = null
    let dead = false

    const handle = (items) => {
      for (const item of items || []) {
        cursor.current = Math.max(cursor.current, Number(item.seq) || 0)
        if (item.kind === 'play') {
          const p = item.payload || {}
          setDetail((prev) => (prev && prev.id === p.titleId ? prev : null))
          const own = isJellyfin(p.playUrl)
          if (own) openJellyfin(p.titleId, api.play(p.titleId))
          setPlayback({
            loading: own,
            titleId: p.titleId,
            title: p.title,
            playUrl: p.playUrl,
            inApp: Boolean(p.inApp),
            externalUrl: p.externalUrl,
            provider: p.provider,
            resumeAt: p.resumeAt || 0,
            subtitles: p.subtitles || []
          })
          queryClient.invalidateQueries({ queryKey: ['streaming'] })
        } else if (item.kind === 'search') {
          setQuery(item.payload?.query || '')
        }
      }
    }

    const poll = async () => {
      try {
        const res = await api.command(cursor.current)
        cursor.current = res.seq || cursor.current
        if (res.items?.length) handle(res.items)
      } catch {
        /* offline — keep polling */
      }
      if (!dead) timer = window.setTimeout(poll, 3000)
    }

    ;(async () => {
      try {
        const st = await api.status()
        cursor.current = st.latestCommandSeq || 0
      } catch {
        /* ignore */
      }
      if (dead) return
      stop = socketStream ? socketStream(handle, () => cursor.current) : null
      poll()
    })()

    return () => {
      dead = true
      if (timer) window.clearTimeout(timer)
      if (stop) stop()
    }
  }, [api, openJellyfin])

  if (statusQ.isError) {
    return jsx('div', {
      className: 'sh-page',
      children: jsx(ErrorState, {
        title: 'Streaming Hub is not responding',
        description: 'The plugin backend is not running. Check Settings → Plugins.',
        children: jsx(Button, { variant: 'outline', onClick: () => statusQ.refetch(), children: 'Retry' })
      })
    })
  }

  // A failed /catalog used to render as an empty black page with no hint why.
  // Surface the actual error instead of pretending the catalogue is empty.
  if (catalogQ.isError) {
    return jsxs('div', {
      className: 'sh-page',
      children: [
        jsx(ErrorState, {
          title: 'Could not load the catalogue',
          description: String(catalogQ.error?.message || catalogQ.error || 'Unknown error'),
          children: jsx(Button, { variant: 'outline', onClick: () => catalogQ.refetch(), children: 'Retry' })
        })
      ]
    })
  }

  const hero = catalogQ.data?.hero
  const heroes = pickHeroes(hero, catalogQ.data?.groups || [])
  const browse = browseOptions(catalogQ.data?.groups || [], catalogQ.data?.continue || [])
  const pickBrowse = (p) => {
    setSeed({ ...p, n: Date.now() })
    setView('movies')
  }
  const setup = {
    keySet: Boolean(statusQ.data?.config?.keysSet?.tmdb),
    region: statusQ.data?.config?.activeRegion || 'RO',
    open: () => setSettingsOpen(true)
  }
  const groups = catalogQ.data?.groups || []
  const cont = catalogQ.data?.continue || []
  const searching = query.trim().length > 0
  const results = searchQ.data?.items || []

  return jsxs(Fragment, {
    children: [
      jsx('style', { children: CSS + TV_CSS + SETUP_CSS + WEBSITES_CSS + WATCH_CSS + SUBTITLE_CSS + UPSCALE_CSS }),
      jsxs('div', {
        className: 'sh-page',
        ref: pageRef,
        onScroll: (e) => setScrolled(e.currentTarget.scrollTop > 12),
        children: [
          jsxs('div', {
            className: `sh-top${scrolled ? ' scrolled' : ''}`,
            children: [
              jsx(NavBar, { view, onChange: setView }),
              jsx('div', { className: 'sh-top-spacer' }),
              jsx('div', { className: 'sh-top-search', children: jsx(SearchField, {
                variant: 'box',
                placeholder: view === 'tv' ? 'Search channels…' : view === 'websites' ? 'Title to look up on a site…' : 'Search movies, shows, genres…',
                containerClassName: 'w-full',
                value: query,
                onChange: setQuery
              }) }),
              jsxs('button', {
                className: 'sh-top-btn',
                onClick: () => setSettingsOpen(true),
                children: [!setup.keySet && statusQ.data ? jsx('i', { 'aria-hidden': true }) : jsx(SlidersIcon, {}), 'Setup']
              })
            ]
          }),
          statusQ.data && statusQ.data.apiVersion !== API_VERSION
            ? jsxs('div', {
                className: 'sh-banner',
                role: 'alert',
                children: [
                  jsx('b', { children: 'Streaming was updated, but its backend is still the old version. ' }),
                  'Nothing can load until the Brain gateway is restarted: run ',
                  jsx('code', { children: 'hermes gateway restart' }),
                  ' in a terminal, then reopen this page.'
                ]
              })
            : null,
          statusQ.data && statusQ.data.apiVersion === API_VERSION && !setup.keySet && view !== 'tv' && view !== 'websites'
            ? jsxs('div', {
                className: 'sh-banner-setup',
                children: [
                  jsxs('div', {
                    children: [
                      jsx('b', { children: 'Finish setup in one minute' }),
                      jsx('span', { children: 'Add a free TMDB key to see which services carry each title, and to watch trailers.' })
                    ]
                  }),
                  jsx('button', { className: 'sh-btn-play', onClick: setup.open, children: 'Set up' })
                ]
              })
            : null,
          jsx('div', {
            className: 'sh-view',
            children:
          view === 'tv'
            ? jsx(TvView, { api, query })
            : view === 'websites'
              ? jsx(WebsitesView, { query, region: setup.region, openExternal })
            : searching
              ? jsx('div', {
                  className: 'sh-grid',
                  children: searchQ.isLoading
                    ? jsx(Skeleton, { style: { height: 270, gridColumn: '1 / -1' } })
                    : results.length
                      ? results.map((row, i) => jsx(Card, { row, onOpen: openDetail, order: i }, row.id))
                      : jsx('div', {
                          className: 'sh-blank',
                          children: `Nothing found for “${query}”.`
                        })
                })
              : view === 'movies' || view === 'shows'
                ? jsx(
                    TitleGrid,
                    { api, kind: view === 'movies' ? 'movie' : 'show', seed, onOpen: openDetail, tmdbKeySet: Boolean(statusQ.data?.config?.keysSet?.tmdb) },
                    view
                  )
                : [
                catalogQ.isLoading
                  ? jsx(Skeleton, { style: { height: 480, margin: '0 40px', borderRadius: 12 } }, 'sk')
                  : jsx(HeroCarousel, { rows: heroes, onOpen: openDetail }, 'hero'),
                jsx(BrowseStrip, { genres: browse.genres, tiers: browse.tiers, onPick: pickBrowse }, 'browse'),
                cont.length
                  ? jsx(Rail, { title: 'Continue watching', items: cont, onOpen: openDetail, showBar: true }, 'cont')
                  : null,
                browse.best.length >= 2 ? jsx(Rail, { title: 'Best picture quality', items: browse.best, onOpen: openDetail }, 'quality') : null,
                ...groups.map((g) => jsx(Rail, { title: g.title, items: g.items, onOpen: openDetail }, g.key))
              ]
          }, view + (searching && view !== 'tv' && view !== 'websites' ? ':search' : ''))
        ]
      }),
      detail
        ? jsx('div', {
            className: 'sh-overlay',
            children: jsx(Detail, {
              api,
              row: detail,
              playback,
              setup,
              related: similarTo(detail, browse.rows),
              onWatch: openDetail,
              onEpisode: playEpisode,
              saved: Boolean(detail.saved),
              onClose: () => {
                setDetail(null)
                setPlayback(null)
              },
              onPlay: startPlayback,
              onProgress,
              onSave: toggleSave
            })
          })
        : null,
      // The agent can start a title the user is not looking at: centre it in a
      // dimmed theater. Titles started from a detail page play inside that page.
      playback && !(detail && detail.id === playback.titleId)
        ? jsx('div', {
            className: 'sh-overlay sh-theater',
            onClick: () => setPlayback(null),
            children: jsxs('div', {
              className: 'sh-theater-card',
              onClick: (e) => e.stopPropagation(),
              children: [
                jsx(Player, { api, playback, setup, onClose: () => setPlayback(null), onProgress }, `${playback.titleId}:${playback.itemId || ''}`),
                jsx('h3', { children: playback.title })
              ]
            })
          })
        : null,
      jsx(Setup, {
        open: settingsOpen,
        onClose: () => setSettingsOpen(false),
        status: statusQ.data,
        api,
        tint: TINT,
        openExternal,
        onSaved: async () => {
          await statusQ.refetch()
          await queryClient.invalidateQueries({ queryKey: ['streaming'] })
        }
      }),
      toast ? jsx('div', { className: 'sh-toast', children: toast }) : null
    ]
  })
}

let socketStream = null

export default {
  id: 'streaming-hub',
  name: 'Streaming Hub',
  defaultEnabled: true,
  register(ctx) {
    const api = makeApi(ctx)
    // One socket for the plugin's lifetime. It only carries wake-ups: every
    // message triggers a cheap /command?since= pull, which keeps ordering and
    // the cursor simple and means a missed frame never loses a play.
    socketStream = (onItems, getCursor) => {
      const frames = []
      const stop = ctx.socket('/events', (data) => frames.push(data))
      let running = true
      const pump = async () => {
        while (running) {
          if (frames.length) {
            frames.length = 0
            try {
              const res = await api.command(getCursor())
              onItems(res.items || [])
            } catch {
              /* browser offline */
            }
          }
          await new Promise((r) => window.setTimeout(r, 350))
        }
      }
      pump()
      return () => {
        running = false
        stop()
      }
    }

    ctx.registerMany([
      { id: 'page', area: ROUTES_AREA, title: 'Streaming', data: { path: ROUTE }, render: () => jsx(Page, { api }) },
      { id: 'nav', area: SIDEBAR_NAV_AREA, data: { codicon: 'play-circle', label: 'Streaming', path: ROUTE } },
      {
        id: 'open',
        area: PALETTE_AREA,
        data: {
          id: 'streaming.open',
          label: 'Open Streaming Hub',
          keywords: ['streaming', 'movies', 'netflix', 'shows', 'film', 'pluto'],
          run: () => host.navigate(ROUTE)
        }
      }
    ])
  }
}
