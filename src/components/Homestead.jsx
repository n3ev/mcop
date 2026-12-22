import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { unlock } from '../lib/achievements.js'
import { give, ITEM_NAME, ITEM } from '../lib/mining.js'
import { toast } from '../lib/toast.js'
import { playNote, playPop, playPurr, playChest, playError } from '../lib/sound.js'

// the house at the bottom of the title screen, and the things in the yard:
// eight note blocks set into the ground, a bed that skips to morning, and a
// cat asleep on a chest that won't open until it moves.
const TUNES = 'mcop_noteblocks'
const LOOTED = 'mcop_chest_day'
const SCALE = [6, 8, 10, 11, 13, 15, 17, 18]   // a C major scale, counted from F#3 like the game counts
const NAMES = ['F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F']
const SECRET = [0, -5, -5, -3, -5, -1, 0]      // shave and a haircut, two bits: the steps from the first note
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const chat = (text, cls) => window.dispatchEvent(new CustomEvent('mcop:chat', { detail: { text, cls } }))
const today = () => new Date().toDateString()
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* private mode */ } }

// a little shape that floats up from something and is gone
function floatUp(el, cls, { color, dx = 0 } = {}) {
  if (!el || reduced()) return
  const s = document.createElement('span')
  s.className = 'yard-float ' + cls
  s.style.setProperty('--dx', dx + 'px')
  if (color) s.style.background = color
  el.appendChild(s)
  setTimeout(() => s.remove(), 1100)
}

function NoteBlocks() {
  const [pitch, setPitch] = useState(() => {
    const p = read(TUNES, SCALE)
    return Array.isArray(p) && p.length === 8 ? p : SCALE
  })
  const [hit, setHit] = useState(-1)
  const row = useRef(null)
  const heard = useRef([])
  const sound = (i, semi) => {
    playNote(semi)
    setHit(i)
    setTimeout(() => setHit(h => (h === i ? -1 : h)), 120)
    floatUp(row.current?.children[i], 'note', { color: `hsl(${(semi / 24) * 330 + 90} 85% 60%)`, dx: (i % 3) * 6 - 6 })
  }

  const play = (i) => {
    sound(i, pitch[i])
    heard.current = [...heard.current, pitch[i]].slice(-SECRET.length)
    const h = heard.current
    if (h.length === SECRET.length && SECRET.every((s, k) => h[k] - h[0] === s)) {
      heard.current = []
      unlock('in-tune')
      window.dispatchEvent(new Event('mcop:cat-dance'))
      // the blocks answer with a run up the scale
      pitch.forEach((p, k) => setTimeout(() => sound(k, p), 500 + k * 90))
    }
  }
  const tune = (i, by) => {
    const next = pitch.map((p, k) => (k === i ? (p + by + 25) % 25 : p))
    setPitch(next)
    write(TUNES, next)
    sound(i, next[i])
  }

  return (
    <div className="note-row" ref={row} role="group" aria-label="Note blocks">
      {pitch.map((p, i) => (
        <button
          key={i}
          type="button"
          className={'note-block' + (hit === i ? ' hit' : '')}
          aria-label={`Note block, ${NAMES[p % 12]}`}
          title={`${NAMES[p % 12]}. Right-click to tune.`}
          onClick={(e) => { e.stopPropagation(); play(i) }}
          onContextMenu={(e) => { e.preventDefault(); tune(i, 1) }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') { e.preventDefault(); tune(i, 1) }
            if (e.key === 'ArrowDown') { e.preventDefault(); tune(i, -1) }
          }}
        />
      ))}
    </div>
  )
}

// what the chest holds today: enough to be worth the walk, not a shortcut
// past the mining
function rollLoot() {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
  const loot = { coal: r(2, 5), raw_iron: r(1, 2) }
  const extra = Math.random()
  if (extra < 0.08) loot.diamond = 1
  else if (extra < 0.2) loot.emerald = 1
  else if (extra < 0.55) loot.redstone = r(2, 6)
  else loot.lapis_lazuli = r(2, 6)
  return loot
}

function ChestAndCat() {
  const [pets, setPets] = useState(0)
  const [open, setOpen] = useState(false)
  const [dance, setDance] = useState(false)
  const cat = useRef(null)
  const away = pets >= 3

  useEffect(() => {
    let t = 0
    const on = () => { setDance(true); clearTimeout(t); t = setTimeout(() => setDance(false), 2600) }
    window.addEventListener('mcop:cat-dance', on)
    return () => { window.removeEventListener('mcop:cat-dance', on); clearTimeout(t) }
  }, [])

  const pet = () => {
    playPurr()
    floatUp(cat.current, 'px-heart full', { dx: (pets % 3) * 8 - 8 })
    unlock('cat-person')
    setPets(n => n + 1)
  }
  const openChest = () => {
    if (!away) {
      playError()
      chat('The chest won’t open with a cat on it. Pet the cat.', 'muted')
      return
    }
    if (open) { setOpen(false); playChest(); return }
    setOpen(true)
    playChest()
    if (read(LOOTED, '') === today()) { chat('The chest is empty. It fills up again tomorrow.', 'muted'); return }
    write(LOOTED, today())
    const loot = rollLoot()
    give(loot, 3)
    setTimeout(playPop, 160)
    const names = Object.entries(loot).map(([k, n]) => `${n} ${ITEM_NAME[k]}`)
    toast('Found ' + names.slice(0, -1).join(', ') + ' and ' + names.at(-1), ITEM + Object.keys(loot).at(-1) + '.png')
  }

  return (
    <div className="yard-chest">
      <button type="button" className={'yard-item chest' + (open ? ' open' : '')} aria-label={away ? (open ? 'Close the chest' : 'Open the chest') : 'Chest, with a cat on it'} onClick={openChest} />
      <button type="button" ref={cat} className={'yard-item cat' + (away ? ' off' : '') + (dance ? ' dance' : '')} aria-label="Pet the cat" onClick={pet}><span className="strip" /></button>
    </div>
  )
}

function Bed() {
  const [asleep, setAsleep] = useState(false)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const sleep = () => {
    if (document.documentElement.dataset.theme === 'day') { chat('You can sleep only at night'); return }
    if (asleep) return
    setAsleep(true)
    timers.current = [
      setTimeout(() => window.dispatchEvent(new CustomEvent('mcop:set-theme', { detail: 'day' })), 900),
      setTimeout(() => setAsleep(false), 2600),
    ]
  }
  return (
    <>
      <button type="button" className="yard-item bed" aria-label="Sleep until morning" title="Sleep until morning" onClick={sleep} />
      {asleep && <div className="sleep-fade" aria-hidden="true" />}
    </>
  )
}

export default function Homestead() {
  return (
    <div className="homestead">
      <div className="yard">
        <div className="cabin" aria-hidden="true">
          <span className="smoke" /><span className="smoke" /><span className="smoke" />
        </div>
        <div className="yard-items">
          <Link to="/campfire" className="yard-item fire" aria-label="The Campfire: help keep MCOP free" title="The Campfire"><span className="strip" /></Link>
          <ChestAndCat />
          <Bed />
        </div>
      </div>
      <div className="ground"><NoteBlocks /></div>
    </div>
  )
}
