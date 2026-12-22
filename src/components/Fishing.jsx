import { useEffect, useRef, useState } from 'react'
import { unlock, HOME } from '../lib/achievements.js'
import { give, ITEM, ITEM_NAME } from '../lib/mining.js'
import { playPop, playSplash, playXp, playError } from '../lib/sound.js'

// something to do in the queue: cast, watch the bobber, reel in when it dips.
// fish go in your count; treasure goes in the hotbar with what you've mined.
const KEY = 'mcop_fish'
const BITE_MS = 1100
const FISH = [
  { id: 'cod', name: 'a cod', w: 46 },
  { id: 'salmon', name: 'a salmon', w: 22 },
  { id: 'pufferfish', name: 'a pufferfish. Careful', w: 10 },
  { id: 'boot', name: 'someone’s old boot', w: 9, junk: true },
  { id: 'treasure', w: 13 },
]
const TREASURE = ['raw_iron', 'gold_nugget', 'lapis_lazuli', 'raw_gold', 'emerald']
const read = () => { try { return Number(localStorage.getItem(KEY)) || 0 } catch { return 0 } }

function pick() {
  let r = Math.random() * 100
  for (const f of FISH) if ((r -= f.w) < 0) return f
  return FISH[0]
}

export default function Fishing() {
  const [state, setState] = useState('idle')   // idle | waiting | bite
  const [note, setNote] = useState('There’s a pond out here. Cast a line while you wait.')
  const [caught, setCaught] = useState(null)   // icon of the last catch
  const [total, setTotal] = useState(read)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const cast = () => {
    setCaught(null)
    setState('waiting')
    setNote('Watch the bobber…')
    playSplash()
    timer.current = setTimeout(() => {
      setState('bite')
      setNote('A bite!')
      playSplash()
      timer.current = setTimeout(() => {
        setState('idle')
        setNote('It got away. Try again.')
      }, BITE_MS)
    }, 2200 + Math.random() * 4800)
  }

  const land = () => {
    const f = pick()
    setState('idle')
    if (f.id === 'treasure') {
      const item = TREASURE[Math.min(TREASURE.length - 1, Math.floor(Math.random() ** 1.5 * TREASURE.length))]
      give({ [item]: 1 }, 2)
      setCaught(ITEM + item + '.png')
      setNote(`Treasure! ${ITEM_NAME[item]}, straight to your hotbar.`)
      playXp()
      return
    }
    setCaught(HOME + f.id + '.png')
    setNote(`You caught ${f.name}.`)
    if (f.junk) { playPop(); return }
    playXp()
    const n = total + 1
    setTotal(n)
    try { localStorage.setItem(KEY, String(n)) } catch { /* private mode */ }
    unlock('gone-fishing')
  }

  const press = () => {
    if (state === 'idle') { cast(); return }
    clearTimeout(timer.current)
    if (state === 'bite') { land(); return }
    setState('idle')
    setNote('Too early. Wait for the bobber to go under.')
    playError()
  }

  return (
    <div className={'pond ' + state}>
      <div className="pond-view" aria-hidden="true">
        <span className="pond-water" />
        {state !== 'idle' && <span className="pond-line" />}
        {state !== 'idle' && <span className="bobber" />}
        {state === 'bite' && <span className="pond-splash" />}
        {caught && <img className="pond-catch" src={caught} alt="" />}
      </div>
      <div className="pond-bar">
        <p className="pond-note" role="status">{note}{total > 0 && state === 'idle' && <span className="pond-total"> {total} fish so far.</span>}</p>
        <button type="button" className={'btn small' + (state === 'bite' ? ' primary' : '')} onClick={press}>
          {state === 'idle' ? 'Cast line' : 'Reel in'}
        </button>
      </div>
    </div>
  )
}
