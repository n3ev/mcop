// audio: Neev's real Minecraft lever click + the jukebox record, and a set of
// small quiet effects made on the spot with Web Audio (no files). everything
// goes quiet with the Sound lever in the footer.
let ctx
let muted = localStorage.getItem('mcop_muted') === '1'

export const isMuted = () => muted
export function setMuted(m) {
  muted = m
  localStorage.setItem('mcop_muted', m ? '1' : '0')
  if (musicEl) musicEl.muted = m
}

function ac() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

// ── lever flip: Neev's real Minecraft click sample ──────────────────
// the raw bytes are fetched up front; we decode into the audio context on the
// first user gesture, then fire the click as throwaway buffer sources so rapid
// flips never stack. if the first flip lands before the decode finishes, it's
// queued and plays the moment the buffer is ready.
let leverBytes = null
let leverBuf = null
let leverDecoding = false
let leverPending = false
if (typeof fetch !== 'undefined') {
  fetch('/assets/audio/lever.mp3').then(r => r.arrayBuffer()).then(b => { leverBytes = b }).catch(() => {})
}
function decodeLever() {
  if (leverBuf || leverDecoding || !leverBytes) return
  leverDecoding = true
  try {
    ac().decodeAudioData(leverBytes.slice(0)).then(b => {
      leverBuf = b
      if (leverPending) { leverPending = false; playLever() }
    }).catch(() => { leverDecoding = false })
  } catch { leverDecoding = false }
}
// prime the context + decode on the first pointer press anywhere
if (typeof window !== 'undefined') {
  const prime = () => { decodeLever(); window.removeEventListener('pointerdown', prime) }
  window.addEventListener('pointerdown', prime)
}

export function playLever() {
  if (muted) return
  try {
    const c = ac()
    if (!leverBuf) { leverPending = true; decodeLever(); return }
    const src = c.createBufferSource()
    const g = c.createGain()
    g.gain.value = 0.6
    src.buffer = leverBuf
    src.connect(g).connect(c.destination)
    src.start()
  } catch { /* audio not available */ }
}

// ── rare achievement sting: plays /assets/audio/rare.mp3 if present ──
// (Neev will drop the file in; until then the fetch 404s and this stays silent)
let rareBytes = null, rareBuf = null, rareDecoding = false, rarePending = false
if (typeof fetch !== 'undefined') {
  fetch('/assets/audio/rare.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => { if (b) rareBytes = b }).catch(() => {})
}
function decodeRare() {
  if (rareBuf || rareDecoding || !rareBytes) return
  rareDecoding = true
  try {
    ac().decodeAudioData(rareBytes.slice(0)).then(b => {
      rareBuf = b
      if (rarePending) { rarePending = false; playRare() }
    }).catch(() => { rareDecoding = false })
  } catch { rareDecoding = false }
}
export function playRare() {
  if (muted) return
  try {
    const c = ac()
    if (!rareBuf) { rarePending = true; decodeRare(); return }
    const src = c.createBufferSource()
    const g = c.createGain()
    g.gain.value = 0.8
    src.buffer = rareBuf
    src.connect(g).connect(c.destination)
    src.start()
  } catch { /* */ }
}

// ── small effects, made on the spot ─────────────────────────────────
// one note: a pitch that can slide, with a quick attack and a fade
function tone(freq, { to = freq, dur = 0.12, type = 'sine', vol = 0.1, at = 0 } = {}) {
  const c = ac()
  const t = c.currentTime + at
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

// a puff of filtered noise: clicks, splashes, fuses
let noiseBuf = null
function noise({ dur = 0.05, freq = 1800, to = freq, q = 1, filter = 'bandpass', vol = 0.1, at = 0 } = {}) {
  const c = ac()
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t = c.currentTime + at
  const src = c.createBufferSource()
  const f = c.createBiquadFilter()
  const g = c.createGain()
  src.buffer = noiseBuf
  src.loop = true
  f.type = filter
  f.Q.value = q
  f.frequency.setValueAtTime(freq, t)
  if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(c.destination)
  src.start(t)
  src.stop(t + dur + 0.02)
}

const fx = (make) => (...args) => {
  if (muted) return
  try { make(...args) } catch { /* audio not available */ }
}

export const playClick = fx(() => { noise({ dur: 0.035, freq: 1500, q: 1.4, vol: 0.16 }); tone(210, { to: 130, dur: 0.05, type: 'triangle', vol: 0.09 }) })
export const playPop = fx(() => tone(320 + Math.random() * 120, { to: 900, dur: 0.07, vol: 0.09 }))
export const playXp = fx(() => { const f = 880 * (1 + Math.random() * 0.25); tone(f, { dur: 0.16, vol: 0.06 }); tone(f * 1.5, { dur: 0.22, vol: 0.05, at: 0.07 }) })
export const playError = fx(() => { tone(196, { dur: 0.12, type: 'triangle', vol: 0.09 }); tone(147, { dur: 0.2, type: 'triangle', vol: 0.09, at: 0.1 }) })
export const playFirework = fx(() => { noise({ dur: 0.45, freq: 900, to: 120, filter: 'lowpass', vol: 0.16 }); noise({ dur: 0.5, freq: 5200, vol: 0.025, at: 0.12 }) })
export const playHissBoom = fx(() => { noise({ dur: 1.2, freq: 4200, to: 6500, filter: 'highpass', vol: 0.05 }); noise({ dur: 0.9, freq: 600, to: 50, filter: 'lowpass', vol: 0.4, at: 1.25 }) })
export const playSplash = fx(() => { noise({ dur: 0.28, freq: 900, to: 2400, q: 0.7, vol: 0.12 }); tone(420, { to: 180, dur: 0.12, vol: 0.05 }) })
export const playPurr = fx(() => { for (let i = 0; i < 9; i++) noise({ dur: 0.045, freq: 170, q: 2, vol: 0.3, at: i * 0.055 }) })
export const playChest = fx(() => { noise({ dur: 0.16, freq: 420, to: 260, q: 5, vol: 0.3 }); tone(120, { to: 90, dur: 0.14, type: 'triangle', vol: 0.1, at: 0.1 }) })
// hovering stays silent: a tick on every link gets old fast
export function playTick() {}

// a note block: semitones 0 to 24 from F#3, like the game's
export const playNote = fx((semi, at = 0) => {
  const f = 185 * 2 ** (semi / 12)
  tone(f, { dur: 0.55, type: 'triangle', vol: 0.2, at })
  tone(f * 2, { dur: 0.22, vol: 0.05, at })
  tone(f * 4, { dur: 0.05, vol: 0.03, at })
})

/* ── jukebox: Neev's note block record (90210 cover), looped quietly.
   */
let musicEl = null

function ensureMusic() {
  if (!musicEl) {
    musicEl = new Audio('/assets/audio/jukebox.mp3')
    musicEl.preload = 'auto'
    musicEl.loop = true
    musicEl.volume = 0.38
  }
  return musicEl
}

// it's a 4MB record: only fetched when someone reaches for the lever
export const warmMusic = () => { ensureMusic() }

export const isMusicOn = () => !!musicEl && !musicEl.paused

export function startMusic() {
  const el = ensureMusic()
  el.muted = muted
  el.play().catch(() => { /* browser said no; the lever stays honest */ })
}

export function stopMusic() {
  if (musicEl) musicEl.pause()
}
