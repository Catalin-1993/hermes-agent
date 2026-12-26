/**
 * Streaming Hub — Websites tab.
 *
 * A curated shelf of free, licensed sites to watch from, sorted by the country chosen in Setup so
 * the page works out of the box: what you can actually open comes first. Each site opens in the
 * user's browser; the hub never scrapes or embeds them. Only services that hold the rights to what
 * they show belong here: sites that host films without a licence are deliberately not listed.
 *
 * `in` lists the hub countries (RO, DE, GB, US) where the site is offered, or `*` for everywhere.
 * `search` is a URL template, present only where the site's own search URL is documented.
 */
import { useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const CATS = [
  ['all', 'All'],
  ['movies', 'Movies'],
  ['series', 'Series'],
  ['live', 'Live TV'],
  ['docs', 'Documentaries'],
  ['guide', 'Guides']
]

const COUNTRY = { RO: 'Romania', DE: 'Germany', GB: 'the United Kingdom', US: 'the United States' }

const CC = { GB: 'uk' }
const ccOf = (region) => CC[region] || String(region || 'RO').toLowerCase()

export const SITES = [
  { id: 'justwatch', name: 'JustWatch', url: 'https://www.justwatch.com/{cc}', search: 'https://www.justwatch.com/{cc}/search?q={q}', tint: '#FBC500', cats: ['guide', 'movies', 'series'], in: ['*'], region: 'Worldwide, set to your country', blurb: 'Not a streaming site: a guide that shows which services carry a title, and whether it is free. Streaming already uses the same data.' },
  { id: 'plex', name: 'Plex', url: 'https://watch.plex.tv', search: 'https://watch.plex.tv/search?q={q}', tint: '#E5A00D', cats: ['movies', 'series', 'live'], in: ['*'], region: 'Worldwide', blurb: 'Free ad-supported films, series and live channels.' },
  { id: 'archive', name: 'Internet Archive', url: 'https://archive.org/details/feature_films', search: 'https://archive.org/search?query={q}', tint: '#4C9BE8', cats: ['movies', 'docs'], in: ['*'], region: 'Worldwide', blurb: 'Public-domain classics and openly licensed films.' },
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com', search: 'https://www.youtube.com/results?search_query={q}', tint: '#FF0033', cats: ['movies', 'series', 'docs'], in: ['*'], region: 'Worldwide', blurb: 'Official full films and series uploaded by studios and channels.' },
  { id: 'viki', name: 'Viki', url: 'https://www.viki.com', tint: '#00C2A8', cats: ['series', 'movies'], in: ['*'], region: 'Worldwide, some titles limited', blurb: 'Asian dramas and films with subtitles, free with ads.' },
  { id: 'kanopy', name: 'Kanopy', url: 'https://www.kanopy.com', tint: '#0EA5A5', cats: ['movies', 'docs'], in: ['*'], region: 'Needs a library or university card', blurb: 'Arthouse, classic and documentary films, free through your library.' },
  { id: 'tvrplus', name: 'TVR+', url: 'https://www.tvrplus.ro', tint: '#1E6FD9', cats: ['series', 'docs', 'live'], in: ['RO'], region: 'Romania', blurb: 'The Romanian public broadcaster’s live channels and on-demand library.' },
  { id: 'tubi', name: 'Tubi', url: 'https://tubitv.com', search: 'https://tubitv.com/search/{q}', tint: '#FA382F', cats: ['movies', 'series'], in: ['US', 'GB'], region: 'US, UK, Canada, Australia', blurb: 'Thousands of free films and series, paid for by ads.' },
  { id: 'plutotv', name: 'Pluto TV', url: 'https://pluto.tv', tint: '#FFD400', cats: ['live', 'movies', 'series'], in: ['US', 'GB', 'DE'], region: 'US, UK, Germany and more', blurb: 'Free live channels plus an on-demand library, with ads.' },
  { id: 'roku', name: 'The Roku Channel', url: 'https://therokuchannel.roku.com', tint: '#6F1AB1', cats: ['movies', 'series', 'live'], in: ['US', 'GB'], region: 'US, UK', blurb: 'Free films, series and channels with ads.' },
  { id: 'crackle', name: 'Crackle', url: 'https://www.crackle.com', tint: '#F05A28', cats: ['movies', 'series'], in: ['US'], region: 'US', blurb: 'Free films and series with ads.' },
  { id: 'xumo', name: 'Xumo Play', url: 'https://play.xumo.com', tint: '#4F46E5', cats: ['live', 'movies', 'series'], in: ['US'], region: 'US', blurb: 'Free live channels and on-demand titles.' },
  { id: 'hoopla', name: 'Hoopla', url: 'https://www.hoopladigital.com', tint: '#EC4899', cats: ['movies', 'series', 'docs'], in: ['US', 'GB'], region: 'Needs a participating library card', blurb: 'Films, series and more, free through your public library.' },
  { id: 'ard', name: 'ARD Mediathek', url: 'https://www.ardmediathek.de', search: 'https://www.ardmediathek.de/suche/{q}', tint: '#2B5BB5', cats: ['movies', 'series', 'docs', 'live'], in: ['DE'], region: 'Germany, partly EU', blurb: 'The German public broadcaster’s on-demand library and live channels.' },
  { id: 'zdf', name: 'ZDF', url: 'https://www.zdf.de', tint: '#FA7D19', cats: ['movies', 'series', 'docs', 'live'], in: ['DE'], region: 'Germany, partly EU', blurb: 'ZDF’s library and live stream, free to watch.' },
  { id: 'arte', name: 'ARTE', url: 'https://www.arte.tv', tint: '#FF6F00', cats: ['docs', 'movies', 'series', 'live'], in: ['DE'], region: 'Europe, some titles geo-limited', blurb: 'Documentaries, films and concerts from the culture channel.' },
  { id: 'joyn', name: 'Joyn', url: 'https://www.joyn.de', tint: '#FF2D55', cats: ['movies', 'series', 'live'], in: ['DE'], region: 'Germany', blurb: 'Free streaming and live TV, with a paid tier.' },
  { id: 'rakuten', name: 'Rakuten TV', url: 'https://www.rakuten.tv', tint: '#BF0000', cats: ['movies', 'series'], in: ['DE', 'GB'], region: 'Europe', blurb: 'A free ad-supported section next to rentals and purchases.' },
  { id: 'bbciplayer', name: 'BBC iPlayer', url: 'https://www.bbc.co.uk/iplayer', search: 'https://www.bbc.co.uk/iplayer/search?q={q}', tint: '#FF4E98', cats: ['series', 'docs', 'live'], in: ['GB'], region: 'UK only, TV licence required', blurb: 'The BBC’s on-demand library and live channels.' },
  { id: 'itvx', name: 'ITVX', url: 'https://www.itv.com', tint: '#00B894', cats: ['series', 'movies', 'live'], in: ['GB'], region: 'UK only', blurb: 'ITV’s free, ad-supported library and live channels.' },
  { id: 'channel4', name: 'Channel 4', url: 'https://www.channel4.com', tint: '#7C3AED', cats: ['series', 'docs', 'live'], in: ['GB'], region: 'UK only', blurb: 'Channel 4’s free, ad-supported library and live channels.' },
  { id: 'rtve', name: 'RTVE Play', url: 'https://www.rtve.es/play', tint: '#D9232D', cats: ['series', 'movies', 'docs', 'live'], in: ['ES'], region: 'Spain, partly worldwide', blurb: 'Spain’s public broadcaster: series, films and live channels.' },
  { id: 'francetv', name: 'France.tv', url: 'https://www.france.tv', tint: '#2563EB', cats: ['series', 'movies', 'docs', 'live'], in: ['FR'], region: 'France', blurb: 'The French public broadcasters’ free library and live channels.' },
  { id: 'raiplay', name: 'RaiPlay', url: 'https://www.raiplay.it', tint: '#0EA5E9', cats: ['series', 'movies', 'docs', 'live'], in: ['IT'], region: 'Italy', blurb: 'RAI’s free on-demand library and live channels.' },
  { id: 'cbcgem', name: 'CBC Gem', url: 'https://gem.cbc.ca', tint: '#E11D2E', cats: ['series', 'movies', 'docs', 'live'], in: ['CA'], region: 'Canada', blurb: 'Canada’s public broadcaster, free with a paid tier.' },
  { id: 'sbs', name: 'SBS On Demand', url: 'https://www.sbs.com.au/ondemand', tint: '#0F766E', cats: ['movies', 'series', 'docs'], in: ['AU'], region: 'Australia', blurb: 'World movies and series, free in Australia.' }
]

export const WEBSITES_CSS = `
.sh-ws{padding:34px 40px 96px}
.sh-ws-h{font-size:34px;font-weight:800;letter-spacing:-.035em;margin:0}
.sh-ws-sub{font-size:14px;color:#8A8A8A;margin:8px 0 0;max-width:62ch;line-height:1.6}
.sh-ws-bar{display:flex;gap:8px;flex-wrap:wrap;margin:22px 0 6px;align-items:center}
.sh-ws-hint{font-size:12.5px;color:#FFD400;margin-left:6px}
.sh-ws-group{margin-top:30px}
.sh-ws-gh{display:flex;align-items:center;gap:10px;font-size:11px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:#8A8A8A}
.sh-ws-gh::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,#1C1C1C,transparent)}
.sh-ws-gh b{font-weight:700;color:#FFD400}
.sh-ws-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;margin-top:14px;perspective:1100px}
.sh-site{--tint:#6E6E6E;position:relative;overflow:hidden;display:flex;flex-direction:column;gap:14px;padding:18px;
  border-radius:18px;background:#0E0E0E;border:1px solid #1C1C1C;animation:sh-rise .55s cubic-bezier(.2,.8,.2,1) backwards;
  animation-delay:calc(var(--i,0)*40ms);transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));
  transition:transform .2s ease-out,border-color .2s,box-shadow .25s}
.sh-site::before{content:'';position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;
  background:radial-gradient(280px circle at var(--mx,20%) var(--my,0%),color-mix(in srgb,var(--tint) 26%,transparent),transparent 65%)}
.sh-site:hover{border-color:color-mix(in srgb,var(--tint) 50%,#1C1C1C);box-shadow:0 22px 50px rgba(0,0,0,.6)}
.sh-site:hover::before{opacity:1}
.sh-site-top{position:relative;display:flex;align-items:center;gap:13px}
.sh-site-logo{width:46px;height:46px;border-radius:13px;flex:0 0 auto;display:flex;align-items:center;justify-content:center;
  font-size:20px;font-weight:800;color:#fff;background:linear-gradient(145deg,var(--tint),color-mix(in srgb,var(--tint) 52%,#000));
  box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 8px 20px -6px color-mix(in srgb,var(--tint) 70%,transparent)}
.sh-site-logo.dark{color:#0A0A0A}
.sh-site-name{font-size:15.5px;font-weight:700;letter-spacing:-.01em}
.sh-site-region{font-size:11.5px;color:#767676;margin-top:2px}
.sh-site-blurb{position:relative;margin:0;font-size:13px;line-height:1.6;color:#A0A0A0}
.sh-site-tags{position:relative;display:flex;gap:6px;flex-wrap:wrap}
.sh-site-tag{font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:3px 9px;border-radius:999px;
  background:rgba(255,255,255,.06);color:#B5B5B5}
.sh-site-act{position:relative;display:flex;gap:8px;flex-wrap:wrap;margin-top:auto}
.sh-site-btn{height:34px;padding:0 15px;border-radius:999px;border:1px solid #2C2C2C;background:#151515;color:#F0F0F0;font:inherit;
  font-size:12.5px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;gap:6px;
  transition:background .15s,border-color .15s,color .15s,transform .15s}
.sh-site-btn:hover{background:#fff;border-color:#fff;color:#000;transform:translateY(-1px)}
.sh-site-btn.primary{background:#FFD400;border-color:#FFD400;color:#000}
.sh-site-btn.primary:hover{background:#FFE14D;border-color:#FFE14D}
.sh-site-btn:focus-visible{outline:2px solid #FFD400;outline-offset:2px}
.sh-ws-note{margin:34px 0 0;font-size:12px;line-height:1.6;color:#6E6E6E;max-width:70ch}
@media (prefers-reduced-motion:reduce){.sh-site{animation:none!important;transition:none!important;transform:none!important}}
`

const isLight = (hex) => {
  const n = parseInt(String(hex).slice(1), 16)
  return !Number.isNaN(n) && 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160
}

// Spotlight follows the pointer and the card leans toward it, a few degrees at most.
const lean = (e) => {
  const el = e.currentTarget
  const box = el.getBoundingClientRect()
  const x = e.clientX - box.left
  const y = e.clientY - box.top
  el.style.setProperty('--mx', `${x}px`)
  el.style.setProperty('--my', `${y}px`)
  el.style.setProperty('--ry', `${((x / box.width) - 0.5) * 7}deg`)
  el.style.setProperty('--rx', `${((y / box.height) - 0.5) * -7}deg`)
}
const settle = (e) => {
  e.currentTarget.style.setProperty('--rx', '0deg')
  e.currentTarget.style.setProperty('--ry', '0deg')
}

const TAG = Object.fromEntries(CATS)

function SiteCard({ site, query, order, region, openExternal }) {
  const q = query.trim()
  const link = (url) => url.replace('{cc}', ccOf(region))
  return jsxs('article', {
    className: 'sh-site',
    style: { '--tint': site.tint, '--i': Math.min(order, 14) },
    onPointerMove: lean,
    onPointerLeave: settle,
    children: [
      jsxs('div', {
        className: 'sh-site-top',
        children: [
          jsx('span', { className: `sh-site-logo${isLight(site.tint) ? ' dark' : ''}`, 'aria-hidden': true, children: site.name.charAt(0) }),
          jsxs('div', {
            children: [
              jsx('div', { className: 'sh-site-name', children: site.name }),
              jsx('div', { className: 'sh-site-region', children: site.region })
            ]
          })
        ]
      }),
      jsx('p', { className: 'sh-site-blurb', children: site.blurb }),
      jsx('div', { className: 'sh-site-tags', children: site.cats.map((c) => jsx('span', { className: 'sh-site-tag', children: TAG[c] }, c)) }),
      jsxs('div', {
        className: 'sh-site-act',
        children: [
          jsx('button', { className: 'sh-site-btn primary', onClick: () => openExternal(link(site.url)), children: 'Open site ↗' }),
          q && site.search
            ? jsx('button', {
                className: 'sh-site-btn',
                onClick: () => openExternal(link(site.search).replace('{q}', encodeURIComponent(q))),
                children: `Search “${q.length > 18 ? `${q.slice(0, 18)}…` : q}” ↗`
              })
            : null
        ]
      })
    ]
  })
}

// Where a site can be opened from the chosen country: here, everywhere, or elsewhere.
const placeOf = (site, region) => (site.in.includes(region) ? 'here' : site.in.includes('*') ? 'world' : 'other')

export function WebsitesView({ query, region, openExternal }) {
  const [cat, setCat] = useState('all')
  const q = query.trim()
  const shown = SITES.filter((s) => cat === 'all' || s.cats.includes(cat))
  const country = COUNTRY[region] || region
  const groups = [
    ['here', `Available in ${country}`],
    ['world', 'Worldwide'],
    ['other', 'Other countries']
  ]
    .map(([key, title]) => ({ key, title, sites: shown.filter((s) => placeOf(s, region) === key) }))
    .filter((g) => g.sites.length)
  let order = 0

  return jsxs('div', {
    className: 'sh-ws',
    children: [
      jsx('h1', { className: 'sh-ws-h', children: 'Websites' }),
      jsx('p', {
        className: 'sh-ws-sub',
        children: `Free, licensed sites you can watch from, sorted for ${country}. They open in your browser, and what is available depends on where you are.`
      }),
      jsxs('div', {
        className: 'sh-ws-bar',
        children: [
          ...CATS.map(([id, label]) =>
            jsx('button', { className: `sh-chip${cat === id ? ' on' : ''}`, 'aria-pressed': cat === id, onClick: () => setCat(id), children: label }, id)
          ),
          q ? jsx('span', { className: 'sh-ws-hint', children: 'Use “Search” on a card to look it up there.' }) : null
        ]
      }),
      ...groups.map((g) =>
        jsxs(
          'section',
          {
            className: 'sh-ws-group',
            children: [
              jsxs('div', { className: 'sh-ws-gh', children: [jsx('span', { children: g.title }), jsx('b', { children: g.sites.length })] }),
              jsx('div', {
                className: 'sh-ws-grid',
                children: g.sites.map((site) => {
                  const card = jsx(SiteCard, { site, query, order, region, openExternal }, `${cat}:${site.id}`)
                  order += 1
                  return card
                })
              })
            ]
          },
          g.key
        )
      ),
      jsx('p', {
        className: 'sh-ws-note',
        children:
          'Only services that hold the rights to what they show are listed. Sites that host films without a licence are not included.'
      })
    ]
  })
}
