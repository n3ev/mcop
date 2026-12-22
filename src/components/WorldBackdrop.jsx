import { useEffect, useRef, useState } from 'react'
import { subscribeScroll } from '../lib/scroll.js'
import { createRenderer } from '../lib/nightRenderer.js'
import { onStableResize } from '../lib/stableResize.js'
import NIGHT from '../data/night-layers.json'

// the world itself: Neev's shader renders of a real cross-section, night for
// dusk (default), day when the lever is flipped. scrolling down travels down
// into the world.
//
// the night is Neev's 4K fly-through (best_night.mp4), rebuilt by
// tools/world/build_night_layers.py as the layers it's made of: the cut-away
// cross-section in front, the landscape behind it as bands and objects at their
// own measured parallax speeds (re-made every 150px of camera travel), and the
// stars, which turn with the clip's time. each keyframe's layers are packed in
// one atlas, so the whole scene is a few dozen textured quads on ONE canvas
// (lib/nightRenderer.js) instead of ~150 page elements for the browser to
// juggle. nothing is drawn unless the camera moved.
const DIR = '/assets/world/night'
const FRAME_W = NIGHT.frame.width        // every layer is placed in the recording's own frame (master px)
const FRAME_H = NIGHT.frame.height
const KEYS = NIGHT.keyframes
const LAST = KEYS.length - 1
const STEP = NIGHT.keyStep
const FADE = 0.3                         // share of the way between keyframes spent crossfading
const SPAN = 141                         // the glide's pace: the old 142-frame scrub it was tuned to
const STILLS = 6                         // reduced motion: this many still views on the way down

// camera travel (master px) at u, the clip's time: 0 = deepest, 1 = surface
const travelAt = (u) => {
  const T = NIGHT.travel
  const x = Math.min(1, Math.max(0, u)) * (T.length - 1)
  const i = Math.min(T.length - 2, Math.floor(x))
  return T[i] + (T[i + 1] - T[i]) * (x - i)
}

// where each star is at u: the sky has turned by expm((1 - u) * turn), a
// homography in frame px. the whole clip is a few degrees of turn, so five
// terms of the series are exact to a hundredth of a pixel.
const TURN = NIGHT.stars.turn.flat()
const SPRITES = NIGHT.stars.sprites      // [x, y, w, h, sheet x, sheet y], frame px at the surface
const starQuads = (u) => {
  const s = 1 - u
  let term = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const H = term.slice()
  for (let n = 1; n <= 5; n++) {
    const next = new Array(9)
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        next[r * 3 + c] = ((term[r * 3] * TURN[c] + term[r * 3 + 1] * TURN[3 + c] + term[r * 3 + 2] * TURN[6 + c]) * s) / n
      }
    }
    term = next
    for (let i = 0; i < 9; i++) H[i] += term[i]
  }
  return SPRITES.map(([x, y, w, h, sx, sy]) => {
    const cx = x + w / 2, cy = y + h / 2
    const z = H[6] * cx + H[7] * cy + H[8]
    return [sx, sy, w, h, (H[0] * cx + H[1] * cy + H[2]) / z - w / 2, (H[3] * cx + H[4] * cy + H[5]) / z - h / 2]
  })
}

// how sharp to draw (canvas px per css px). the art is soft, so 1.5x is as good
// as 3x, and small phones and old laptops get 1x. a device that can't keep up
// steps down while it scrolls, and gets the sharp picture back when it stops.
const WEAK = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4
const DENSITIES = [1.5, 1.25, 1, 0.75, 0.5]
const SHARPEN_MS = 180
const SLOW_MS = 24                       // slower than ~42fps...
const SLOW_FRAMES = 20                   // ...for this many frames more than it was fast: step down

const pickWidth = (px, phone) => {
  const fits = NIGHT.widths.filter((w) => w <= (phone ? 1920 : 2560))
  return fits.find((w) => w >= px * 0.9) || fits[fits.length - 1]
}

async function fetchBitmap(url) {
  const blob = await (await fetch(url)).blob()
  try { return await createImageBitmap(blob, { premultiplyAlpha: 'premultiply' }) } catch {
    const img = new Image()
    img.src = URL.createObjectURL(blob)
    await img.decode()
    URL.revokeObjectURL(img.src)
    return img
  }
}

// day and the Nether are one picture each, only fetched once you go there
const PLACES = {
  day: { aspect: 1.1024, wFactor: 0.91 },
  nether: { aspect: 0.9457, wFactor: 1.06 },
}
const isOn = (place) => {
  const d = document.documentElement.dataset
  return place === 'day' ? d.theme === 'day' : d.dimension === 'nether'
}

export default function WorldBackdrop() {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const imgs = { day: useRef(null), nether: useRef(null) }
  const [visited, setVisited] = useState({ day: false, nether: false })

  useEffect(() => {
    const check = () => setVisited((v) => {
      const next = { day: v.day || isOn('day'), nether: v.nether || isOn('nether') }
      return next.day === v.day && next.nether === v.nether ? v : next
    })
    check()
    const mo = new MutationObserver(check)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-dimension'] })
    return () => mo.disconnect()
  }, [])

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const force = new URLSearchParams(window.location.search).get('backdrop')
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let r = createRenderer(canvas, force)
    let raf = 0, cur = 1, target = 1, primed = false, disposed = false
    const sharp = Math.min(window.devicePixelRatio || 1, WEAK ? 1 : DENSITIES[0])
    let moving = sharp, dpr = sharp, sharpenT = 0
    let vw = 1, vh = 1, scale = 1, ox = 0, oy = 0, width = 0
    let gen = 0, tex = {}, busy = 0, slow = 0, lastTick = 0, dirty = true
    let shownT = NaN, shownJ = -1, shownA = 0

    // ── textures: fetched nearest first, two at a time, and only the
    //    keyframes around the camera kept in memory ──
    const files = { top: NIGHT.near.top.file, body: NIGHT.near.body.file, stars: NIGHT.stars.file }
    KEYS.forEach((k, g) => { files[g] = k.file })
    const size = (id) => (id === 'stars' ? [NIGHT.stars.width, NIGHT.stars.height]
      : id === 'top' || id === 'body' ? [FRAME_W, NIGHT.near[id].height] : [KEYS[id].width, KEYS[id].height])
    // just what's near until the first scroll, so opening the page stays light
    const reach = () => (target === 1 && cur === 1 ? 1 : width <= 1280 ? LAST : 3)
    const nearestKey = () => Math.min(LAST, Math.round(travelAt(cur) / STEP))
    const wanted = () => {
      const c = nearestKey()
      const keys = KEYS.map((_, g) => g).filter((g) => Math.abs(g - c) <= reach()).sort((p, q) => Math.abs(p - c) - Math.abs(q - c))
      return ['top', keys[0], 'body', 'stars', ...keys.slice(1)]
    }
    const hidden = () => ['day', 'nether'].some((p) => isOn(p) && imgs[p].current?.classList.contains('is-in'))
    const pump = () => {
      if (disposed || !r) return
      const c = nearestKey()
      for (let g = 0; g <= LAST; g++) {
        if (tex[g]?.ready && Math.abs(g - c) > reach() + 1) { r.free(tex[g].ready); delete tex[g] }
      }
      if (hidden()) return
      for (const id of wanted()) {
        if (busy >= 2) return
        if (tex[id]) continue
        const slot = (tex[id] = {}), myGen = gen
        busy++
        fetchBitmap(`${DIR}/${files[id]}-${width}.webp`).then((bitmap) => {
          if (disposed || myGen !== gen) { bitmap.close?.(); return }
          slot.ready = r.upload(bitmap, ...size(id))
          // redraw only if it's part of what's on screen now
          if (['top', 'body', 'stars'].includes(id) || Math.abs(id - nearestKey()) <= 1) { dirty = true; ensure() }
        }, () => { setTimeout(() => { if (tex[id] === slot) delete tex[id]; pump() }, 4000) })
          .finally(() => { if (myGen === gen) { busy--; pump() } })
      }
    }
    const loaded = (g) => tex[g]?.ready
    const nearestLoaded = (j) => {
      for (let d = 0; d <= LAST; d++) {
        if (loaded(j - d)) return j - d
        if (loaded(j + d)) return j + d
      }
      return -1
    }

    // ── one frame ──
    const drawKey = (g, t) => {
      const list = KEYS[g].layers.map((l) => [l.atlasX, l.atlasY, l.width, l.height, l.left, l.top - l.speed * t])
      const sky = KEYS[g].layers[0].kind === 'sky' ? 1 : 0
      if (sky) {
        r.quads(loaded(g), list.slice(0, 1))
        if (loaded('stars')) r.quads(loaded('stars'), starQuads(cur))
      }
      r.quads(loaded(g), list.slice(sky))
    }
    const place = () => {
      if (!r) return
      const t = travelAt(cur)
      let j = Math.min(LAST, Math.max(0, Math.floor(t / STEP)))
      let a = Math.min(1, Math.max(0, ((t - KEYS[j].w) / STEP - (1 - FADE) / 2) / FADE))
      if (t >= KEYS[LAST].w) { j = -1; a = 0 }   // past here the cut face covers the whole screen
      else if (!loaded(j) || (a > 0 && j < LAST && !loaded(j + 1))) { j = nearestLoaded(j); a = 0 }
      if (!dirty && t === shownT && j === shownJ && a === shownA) return
      const bodyTop = NIGHT.near.body.y - t
      // at the very top the rest of the cut face is still just below the screen
      if (!loaded('top') || (!loaded('body') && t > 0) || (j < 0 && t < KEYS[LAST].w)) return
      r.begin(scale, ox, oy)
      if (j >= 0) {
        if (loaded('body')) r.clip(oy + bodyTop * scale + 1)
        if (a < 1) drawKey(j, t)
        if (a > 0) r.group(a, () => drawKey(j + 1, t))
        r.clip(Infinity)
      }
      // the cut face: the transparent-edged top first, then the solid rest
      const { top, body } = NIGHT.near
      if (top.y + top.height - t > 0) r.quads(loaded('top'), [[0, 0, FRAME_W, top.height, 0, top.y - t]])
      if (loaded('body')) r.quads(loaded('body'), [[0, 0, FRAME_W, body.height, 0, bodyTop]], true)
      dirty = false
      shownT = t; shownJ = j; shownA = a
      root.classList.add('is-ready')
    }

    // the day and Nether pictures pan by the same eased camera
    const pan = () => {
      for (const p in PLACES) {
        const el = imgs[p].current
        if (!el) continue
        const { aspect, wFactor } = PLACES[p]
        const travel = Math.min(0, vh - aspect * Math.max(vw, wFactor * vh))
        el.style.transform = `translate3d(-50%,${(1 - cur) * travel}px,0)`
      }
    }
    const show = () => {
      if (!hidden() || root.dataset.fading) place()
      pan()
    }

    // glide toward the scroll position, at the same pace whatever the screen's
    // refresh rate: a wheel notch catches up in ~3 frames at 60Hz
    const advance = (dt) => {
      const n = dt / 16.67
      const d = (target - cur) * SPAN
      if (Math.abs(d) < 0.01) { cur = target; return true }
      const step = Math.max(n, Math.abs(d) * (1 - 0.7 ** n))
      cur += (Math.sign(d) * Math.min(Math.abs(d), step)) / SPAN
      return false
    }
    const tick = (ts) => {
      raf = 0
      const gap = ts - lastTick
      const running = lastTick && gap < 200     // not the first frame after a rest
      lastTick = ts
      const settled = advance(running ? gap : 16.67)
      if (running && !document.hidden) {
        slow = Math.max(0, slow + (gap > SLOW_MS ? 1 : -1))
        const lower = DENSITIES.find((d) => d < moving)
        if (slow >= SLOW_FRAMES && lower) { moving = lower; slow = 0 }
      }
      clearTimeout(sharpenT)
      if (!settled) setDensity(moving)
      else if (dpr !== sharp) sharpenT = setTimeout(() => { setDensity(sharp); show() }, SHARPEN_MS)
      show()
      if (settled) { lastTick = 0; pump() } else { if (nearestKey() !== shownJ) pump(); ensure() }
    }
    const ensure = () => { if (!raf && !disposed) raf = requestAnimationFrame(tick) }

    const unsub = subscribeScroll((p) => {
      const first = !primed
      primed = true
      if (still) {
        // reduced motion: the world never slides. it holds a still view and
        // fades to the next one further down.
        const at = 1 - Math.round(p * (STILLS - 1)) / (STILLS - 1)
        if (at === target && !first) return
        target = cur = at
        if (!first) canvas.animate([{ opacity: 0 }, { opacity: 1 }], 400)
      } else {
        target = 1 - p
        if (first) cur = target
      }
      pump()
      ensure()
    })

    const setDensity = (d) => { if (d !== dpr) { dpr = d; sizeCanvas() } }
    const sizeCanvas = () => {
      canvas.width = Math.round(vw * dpr)
      canvas.height = Math.round(vh * dpr)
      scale = Math.max(vw / FRAME_W, vh / FRAME_H) * dpr   // cover, centred, like the video
      ox = (canvas.width - FRAME_W * scale) / 2
      oy = (canvas.height - FRAME_H * scale) / 2
      dirty = true
    }
    const dropTextures = () => {
      gen++
      busy = 0
      for (const id in tex) if (tex[id].ready) r?.free(tex[id].ready)
      tex = {}
    }
    const resize = () => {
      vw = root.clientWidth
      vh = root.clientHeight
      dpr = sharp
      sizeCanvas()
      const w = pickWidth(FRAME_W * scale, vw < 768)
      if (w > width) { width = w; dropTextures(); pump() }
      show()
    }

    // a phone may take the GPU away from a tab in the background
    const lost = (e) => { e.preventDefault(); gen++; busy = 0; tex = {}; r = null; cancelAnimationFrame(raf); raf = 0 }
    const restored = () => { r = createRenderer(canvas, force); dirty = true; pump() }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)

    // back from day or the Nether: draw where we are now
    let fadeT = 0
    const mo = new MutationObserver(() => {
      root.dataset.fading = '1'
      clearTimeout(fadeT)
      fadeT = setTimeout(() => { delete root.dataset.fading }, 2200)
      pump()
      ensure()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-dimension'] })

    resize()
    const unresize = onStableResize(resize)
    // read-only state probe (dev tooling + automated verification)
    window.__world = () => ({
      ready: !!r && wanted().every(loaded), cur, target, t: travelAt(cur), kf: shownJ, fade: shownA, width, dpr, moving, renderer: r?.kind,
    })
    return () => {
      disposed = true
      unsub(); unresize(); mo.disconnect()
      cancelAnimationFrame(raf)
      clearTimeout(fadeT)
      clearTimeout(sharpenT)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      dropTextures()
      delete window.__world
    }
  }, [])

  // fade a picture in once it's decoded, never while it's still arriving
  const arrived = (place) => (e) => {
    const el = e.currentTarget
    const done = () => { el.classList.add('is-in'); rootRef.current?.classList.add(place + '-in') }
    el.decode().then(done, done)
  }
  const picture = (place) => visited[place] && (
    <img
      ref={imgs[place]}
      className={'world-img world-' + place}
      src={`/assets/world/${place}-1600.webp`}
      srcSet={[1080, 1600, 2560].map((w) => `/assets/world/${place}-${w}.webp ${w}w`).join(', ')}
      sizes="100vw"
      decoding="async"
      alt=""
      onLoad={arrived(place)}
    />
  )
  return (
    <div className="world-bg" ref={rootRef} aria-hidden="true">
      <img className="world-poster" src="/assets/world/night-poster.webp" alt="" decoding="async" />
      <canvas ref={canvasRef} className="world-night" />
      {picture('day')}
      {picture('nether')}
      <div className="world-tint" />
    </div>
  )
}
