/**
 * Streaming Hub — sharper picture for video smaller than the space it is shown in.
 *
 * Two GPU passes over each frame, drawn on a canvas laid over the <video>: EASU enlarges along edges
 * instead of across them, RCAS sharpens what that softened. Both are ported to WebGL 2 from AMD
 * FidelityFX Super Resolution 1.0 (ffx_fsr1.h, MIT, Copyright (c) 2021 Advanced Micro Devices, Inc.).
 * No model and nothing to download: any integrated GPU keeps up.
 *
 * It works only on frames this page may read. A YouTube frame is another site's page, and a server that
 * sends no CORS header taints its video; both stay as they are.
 */
import { useEffect, useRef, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const STORE = 'streaming-hub.upscale'
export const UPSCALE_MODES = [
  ['off', 'Off', ''],
  ['natural', 'Natural', 'recommended'],
  ['sharp', 'Sharp', 'more contrast']
]
const STRENGTH = { natural: 0.55, sharp: 1 }
const MIN_GAIN = 1.08 // below this the picture already fills its space, pixel for pixel
const MAX_WIDTH = 3840
const FLOOR_WIDTH = 1280
const CHECK_FRAMES = 150
const MAX_MISSED = 0.25
const CONTROLS_MS = 3400 // the native control bar hides about 3 s after the pointer rests

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`

const EASU = `#version 300 es
precision highp float;
uniform sampler2D src;uniform vec2 inSize;uniform vec2 outSize;out vec4 color;
vec3 at(ivec2 p){return texelFetch(src,clamp(p,ivec2(0),ivec2(inSize)-1),0).rgb;}
float lum(vec3 c){return c.g+.5*(c.r+c.b);}
void edge(inout vec2 dir,inout float len,float w,float a,float b,float c,float d,float e){
  float dx=d-b,dy=e-a;dir+=vec2(dx,dy)*w;
  float lx=clamp(abs(dx)/max(max(abs(d-c),abs(c-b)),1e-5),0.,1.),ly=clamp(abs(dy)/max(max(abs(e-c),abs(c-a)),1e-5),0.,1.);
  len+=(lx*lx+ly*ly)*w;}
void tap(inout vec3 sum,inout float weight,vec2 off,vec2 dir,vec2 len,float lob,float clp,vec3 c){
  vec2 v=vec2(dot(off,dir),dot(off,vec2(-dir.y,dir.x)))*len;
  float d=min(dot(v,v),clp),b=.4*d-1.,a=lob*d-1.;b=1.5625*b*b-.5625;float w=b*a*a;sum+=c*w;weight+=w;}
void main(){
  vec2 pp=gl_FragCoord.xy*inSize/outSize-.5,fp=floor(pp);pp-=fp;ivec2 o=ivec2(fp);
  vec3 b=at(o+ivec2(0,-1)),c=at(o+ivec2(1,-1)),e=at(o+ivec2(-1,0)),f=at(o),g=at(o+ivec2(1,0)),h=at(o+ivec2(2,0)),
    i=at(o+ivec2(-1,1)),j=at(o+ivec2(0,1)),k=at(o+ivec2(1,1)),l=at(o+ivec2(2,1)),n=at(o+ivec2(0,2)),m=at(o+ivec2(1,2));
  float bL=lum(b),cL=lum(c),eL=lum(e),fL=lum(f),gL=lum(g),hL=lum(h),iL=lum(i),jL=lum(j),kL=lum(k),lL=lum(l),nL=lum(n),mL=lum(m);
  vec2 dir=vec2(0);float len=0.;
  edge(dir,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL);edge(dir,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL);
  edge(dir,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL);edge(dir,len,pp.x*pp.y,gL,jL,kL,lL,mL);
  float r=dot(dir,dir);dir=r<1./32768.?vec2(1,0):dir*inversesqrt(r);
  len*=.5;len*=len;
  float stretch=1./max(abs(dir.x),abs(dir.y));vec2 len2=vec2(1.+(stretch-1.)*len,1.-.5*len);
  float lob=.5-.29*len,clp=1./lob;vec3 sum=vec3(0);float w=0.;
  tap(sum,w,vec2(0,-1)-pp,dir,len2,lob,clp,b);tap(sum,w,vec2(1,-1)-pp,dir,len2,lob,clp,c);
  tap(sum,w,vec2(-1,0)-pp,dir,len2,lob,clp,e);tap(sum,w,vec2(0,0)-pp,dir,len2,lob,clp,f);
  tap(sum,w,vec2(1,0)-pp,dir,len2,lob,clp,g);tap(sum,w,vec2(2,0)-pp,dir,len2,lob,clp,h);
  tap(sum,w,vec2(-1,1)-pp,dir,len2,lob,clp,i);tap(sum,w,vec2(0,1)-pp,dir,len2,lob,clp,j);
  tap(sum,w,vec2(1,1)-pp,dir,len2,lob,clp,k);tap(sum,w,vec2(2,1)-pp,dir,len2,lob,clp,l);
  tap(sum,w,vec2(0,2)-pp,dir,len2,lob,clp,n);tap(sum,w,vec2(1,2)-pp,dir,len2,lob,clp,m);
  color=vec4(clamp(sum/w,min(min(f,g),min(j,k)),max(max(f,g),max(j,k))),1);}`

// The frame texture starts at its top row and the canvas at its bottom one, so this pass turns it over.
const RCAS = `#version 300 es
precision highp float;
uniform sampler2D src;uniform vec2 outSize;uniform float strength;out vec4 color;
vec3 at(ivec2 p){return texelFetch(src,clamp(p,ivec2(0),ivec2(outSize)-1),0).rgb;}
void main(){
  ivec2 p=ivec2(gl_FragCoord.x,outSize.y-gl_FragCoord.y);
  vec3 b=at(p+ivec2(0,-1)),d=at(p+ivec2(-1,0)),e=at(p),f=at(p+ivec2(1,0)),h=at(p+ivec2(0,1));
  vec3 lo=min(min(b,d),min(f,h)),hi=max(max(b,d),max(f,h));
  vec3 hitLo=min(lo,e)/max(4.*hi,vec3(1e-4)),hitHi=(1.-max(hi,e))/min(4.*lo-4.,vec3(-1e-4));
  vec3 lobes=max(-hitLo,hitHi);
  float lobe=max(-.1875,min(max(lobes.r,max(lobes.g,lobes.b)),0.))*strength;
  color=vec4((lobe*(b+d+f+h)+e)/(4.*lobe+1.),1);}`

function program(gl, fragment) {
  const prog = gl.createProgram()
  for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(prog, shader)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'shader')
  const at = (name) => gl.getUniformLocation(prog, name)
  return { prog, inSize: at('inSize'), outSize: at('outSize'), strength: at('strength') }
}

function texture(gl) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST)
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE)
  return tex
}

/** Draws ``video``'s current frame on ``canvas`` at ``width``×``height``. Throws when the frame may not be read. */
export function makeScaler(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) throw new Error('no webgl2')
  const easu = program(gl, EASU)
  const rcas = program(gl, RCAS)
  const frame = texture(gl)
  const large = texture(gl)
  const target = gl.createFramebuffer()
  let size = ''
  return {
    draw(video, width, height, strength) {
      gl.activeTexture(gl.TEXTURE0)
      if (size !== `${width}x${height}`) {
        size = `${width}x${height}`
        canvas.width = width
        canvas.height = height
        gl.bindTexture(gl.TEXTURE_2D, large)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.bindFramebuffer(gl.FRAMEBUFFER, target)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, large, 0)
      }
      gl.viewport(0, 0, width, height)
      gl.bindTexture(gl.TEXTURE_2D, frame)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, video)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.useProgram(easu.prog)
      gl.uniform2f(easu.inSize, video.videoWidth, video.videoHeight)
      gl.uniform2f(easu.outSize, width, height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.bindTexture(gl.TEXTURE_2D, large)
      gl.useProgram(rcas.prog)
      gl.uniform2f(rcas.outSize, width, height)
      gl.uniform1f(rcas.strength, strength)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    free() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

/** The size to draw at: the picture's own shape, as large as its box in device pixels, never past ``cap``. */
export function outputSize(video, box, ratio, cap) {
  const fit = Math.min(box.width / video.width, box.height / video.height) * ratio
  const gain = Math.min(fit, cap / video.width)
  return { gain, width: Math.round(video.width * gain), height: Math.round(video.height * gain) }
}

const readMode = () => {
  const stored = window.localStorage.getItem(STORE)
  return UPSCALE_MODES.some(([id]) => id === stored) ? stored : 'natural'
}

/**
 * ``source`` names what is playing, so a new <video> is picked up. The state is
 * ``off`` | ``wait`` | ``on`` | ``native`` (already as sharp as the screen) | ``blocked`` | ``failed``.
 */
export function useUpscale({ videoRef, source, enabled = true, readable = true }) {
  const canvasRef = useRef(null)
  const [mode, setMode] = useState(readMode)
  const [view, setView] = useState({ state: 'off', from: 0, to: 0 })
  const strength = useRef(0)
  strength.current = STRENGTH[mode] || 0
  const active = enabled && mode !== 'off'

  const choose = (next) => {
    window.localStorage.setItem(STORE, next)
    setMode(next)
  }

  useEffect(() => {
    const video = videoRef.current
    const host = canvasRef.current
    if (!active || !video || !host || !video.requestVideoFrameCallback) {
      setView({ state: 'off', from: 0, to: 0 })
      return undefined
    }
    if (!readable) {
      setView({ state: 'blocked', from: 0, to: 0 })
      return undefined
    }
    // A canvas gives one context in its life, so each run brings its own.
    const canvas = document.createElement('canvas')
    host.replaceChildren(canvas)
    let scaler = null
    let handle = 0
    let cap = MAX_WIDTH
    let seen = null
    let last = ''
    let over = false

    const show = (state, from = 0, to = 0) => {
      canvas.style.visibility = state === 'on' ? 'visible' : 'hidden'
      const key = `${state}:${from}:${to}`
      if (key !== last) setView({ state, from, to })
      last = key
    }
    const stop = (state) => {
      over = true
      show(state)
    }
    const paint = () => {
      if (over || video.readyState < 2 || !video.videoWidth) return
      const picture = { width: video.videoWidth, height: video.videoHeight }
      const box = { width: video.clientWidth, height: video.clientHeight }
      if (!box.width) return
      const out = outputSize(picture, box, window.devicePixelRatio || 1, cap)
      if (out.gain < MIN_GAIN) return show('native', picture.height)
      try {
        scaler = scaler || makeScaler(canvas)
        scaler.draw(video, out.width, out.height, strength.current)
        show('on', picture.height, out.height)
      } catch (e) {
        stop(e?.name === 'SecurityError' ? 'blocked' : 'failed')
      }
    }
    // Frames the page did not get to draw mean the GPU is behind: draw a smaller picture.
    const pace = (now, count) => {
      if (!seen || now - seen.now > 1000) seen = { count, drawn: 0, now }
      seen.now = now
      seen.drawn += 1
      const shown = count - seen.count + 1
      if (shown < CHECK_FRAMES) return
      if (1 - seen.drawn / shown > MAX_MISSED) cap = Math.max(FLOOR_WIDTH, Math.round(Math.min(cap, canvas.width) * 0.75))
      seen = null
    }
    const tick = (now, meta) => {
      paint()
      pace(now, meta.presentedFrames)
      if (!over) handle = video.requestVideoFrameCallback(tick)
    }

    // The native control bar is part of the <video>, under the canvas: uncover it while it shows.
    let timer = 0
    const uncover = () => {
      host.classList.add('open')
      window.clearTimeout(timer)
      timer = window.setTimeout(() => !video.paused && host.classList.remove('open'), CONTROLS_MS)
    }
    const area = video.parentElement
    const wakes = ['pointermove', 'pointerdown', 'focusin', 'keydown']
    wakes.forEach((name) => area.addEventListener(name, uncover))
    const states = ['pause', 'play', 'seeking']
    states.forEach((name) => video.addEventListener(name, uncover))
    const resized = new ResizeObserver(paint)
    resized.observe(video)

    show('wait')
    uncover()
    handle = video.requestVideoFrameCallback(tick)
    paint()
    return () => {
      over = true
      window.clearTimeout(timer)
      video.cancelVideoFrameCallback(handle)
      resized.disconnect()
      wakes.forEach((name) => area.removeEventListener(name, uncover))
      states.forEach((name) => video.removeEventListener(name, uncover))
      scaler?.free()
      canvas.remove()
    }
  }, [active, mode, source, videoRef])

  return { mode, choose, canvasRef, ...view }
}

/** Where the enlarged picture goes: a sibling right after the <video>. */
export const UpscaleLayer = ({ upscale }) => jsx('div', { ref: upscale.canvasRef, className: 'sh-ups', 'aria-hidden': true })

const NOTE = {
  native: 'This picture already fills its space, so there is nothing to add.',
  blocked: 'The server of this video does not let its picture be processed.',
  failed: 'The graphics card could not run this.'
}

export function UpscaleMenu({ upscale }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const { mode, state, from, to } = upscale

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => {
      if (!root.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  const note = state === 'on' ? `${from}p shown at ${to}p` : NOTE[state]
  return jsxs('span', {
    ref: root,
    children: [
      jsx('button', {
        className: `sh-tool${state === 'on' ? ' on' : ''}`,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        title: note || 'Sharper picture',
        onClick: () => setOpen((v) => !v),
        children: state === 'on' ? `Enhance ${to}p` : 'Enhance'
      }),
      open
        ? jsxs('div', {
            className: 'sh-stage-menu',
            role: 'menu',
            children: [
              jsx('span', { className: 'sh-stage-menu-h', children: 'Enhance picture' }),
              ...UPSCALE_MODES.map(([id, label, hint]) =>
                jsxs(
                  'button',
                  {
                    className: 'sh-subopt',
                    role: 'menuitemradio',
                    'aria-checked': mode === id,
                    'aria-current': mode === id,
                    onClick: () => {
                      upscale.choose(id)
                      setOpen(false)
                    },
                    children: [jsx('span', { className: 'sh-subdot' }), jsx('span', { children: label }), hint ? jsx('span', { className: 'sh-cc-hint', children: hint }) : null]
                  },
                  id
                )
              ),
              note ? jsx('p', { className: 'sh-ups-note', children: note }) : null
            ]
          })
        : null
    ]
  })
}

export const UPSCALE_CSS = `
.sh-ups{position:absolute;inset:0;z-index:2;pointer-events:none}
.sh-ups canvas{width:100%;height:100%;object-fit:contain;display:block}
.sh-ups.open{clip-path:inset(0 0 84px 0)}
.sh-ups-note{margin:6px 0 2px;padding:8px 10px 4px;max-width:220px;font-size:11.5px;line-height:1.45;color:#9A9A9A;border-top:1px solid rgba(255,255,255,.08)}
`
