import { useState } from 'react'
import Ico from './Ico.jsx'

// what's in the hour, laid out as the chest you'd find it in. every slot is a
// button; the item you point at is described underneath, so nothing hides in a
// tooltip a phone can't open.
const ITEMS = [
  { at: 1, icon: 'writable_book', name: 'Survival Quests', text: 'The server hands you quests and keeps track: tame a wolf each, both reach the Nether, two cows in one boat.' },
  { at: 2, icon: 'block:planks', name: 'Build Battle', text: 'A secret theme and a plot each. When time’s up you rate each other’s build.' },
  { at: 3, icon: 'redstone', name: 'Redstone Lab', text: 'Twelve puzzle rooms that test your circuit before they let you through.' },
  { at: 4, icon: 'block:grass-side', name: 'One Block', text: 'One block in the void. Break it, it comes back as something else, nine phases deep.' },
  { at: 5, icon: 'spyglass', name: 'Copycat', text: 'Build something in secret, then try to copy each other’s. The server scores how close you got.' },
  { at: 6, icon: 'oak_boat', name: 'Just survival', text: 'Skip the menu and play the world however you two like. You can switch any time with /hour.' },
  { at: 11, icon: 'iron_sword', name: 'Starting loadouts', text: 'Vanilla, iron kit, elytra or creative. Pick how you start in your profile.' },
  { at: 12, icon: 'compass_00', name: 'In-game controls', text: 'Set the time to day, clear the weather, or teleport straight to your buddy.' },
  { at: 13, icon: 'clock_00', name: 'Another half hour', text: 'Mid-build when the timer runs low? Add 30 minutes, as long as nobody’s waiting for the server.' },
  { at: 14, icon: 'filled_map', name: 'Your world, to keep', text: 'Save it at the end and download it as a singleplayer world. Free.' },
  { at: 15, icon: 'name_tag', name: 'Swap Discords', text: 'Only at the end, and only if you both say yes.' },
]
const BY_SLOT = Object.fromEntries(ITEMS.map(i => [i.at, i]))

export default function HourChest() {
  const [sel, setSel] = useState(ITEMS[0])
  return (
    <div className="chest-gui card">
      <h2>What’s in your hour</h2>
      <p className="muted">A menu opens once you’re both in, and you pick together. Every match comes with all of it.</p>
      <div className="slots">
        {Array.from({ length: 18 }, (_, i) => {
          const it = BY_SLOT[i]
          if (!it) return <span key={i} className="slot" />
          return (
            <button
              key={i}
              type="button"
              className={'slot' + (it === sel ? ' on' : '')}
              aria-label={it.name}
              aria-pressed={it === sel}
              onMouseEnter={() => setSel(it)}
              onFocus={() => setSel(it)}
              onClick={() => setSel(it)}
            ><Ico name={it.icon} /></button>
          )
        })}
      </div>
      <div className="slot-tip" aria-live="polite">
        <strong>{sel.name}</strong>
        <p>{sel.text}</p>
      </div>
    </div>
  )
}
