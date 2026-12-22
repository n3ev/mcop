import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { clearSession } from '../lib/storage.js'
import { fetchActivity } from '../lib/api.js'
import { useAuth } from '../context/AuthContext.jsx'
import Dashboard from './Dashboard.jsx'
import Logo from '../components/Logo.jsx'
import SplashText from '../components/SplashText.jsx'
import Reviews from '../components/Reviews.jsx'
import ServerStatus from '../components/ServerStatus.jsx'
import ChatReplay from '../components/ChatReplay.jsx'
import Ico from '../components/Ico.jsx'
import MatchNight from '../components/MatchNight.jsx'
import Homestead from '../components/Homestead.jsx'
import HourChest from '../components/HourChest.jsx'

const reduced = () =>
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function ActivityTicker() {
  const [stats, setStats] = useState(null)
  useEffect(() => {
    let on = true
    const load = () => fetchActivity().then(s => { if (on) setStats(s) })
    load()
    const t = setInterval(load, 12000)
    return () => { on = false; clearInterval(t) }
  }, [])
  if (!stats) return null
  const bits = []
  if (stats.online > 0) bits.push(`${stats.online} online now`)
  if (stats.matchesToday > 0) bits.push(`${stats.matchesToday} matched today`)
  if (bits.length === 0) return null
  return (
    <div className="activity-ticker">
      <span className="activity-dot" />
      {bits.join(', ')}
    </div>
  )
}

// drifting campfire embers rising through the hero
function Embers() {
  if (reduced()) return null
  return (
    <div className="embers" aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className="ember"
          style={{
            '--x': (8 + (i * 83) % 88) + '%',
            '--dur': (6 + (i * 137) % 50 / 10) + 's',
            '--delay': -((i * 211) % 70 / 10) + 's',
            '--drift': (((i * 53) % 40) - 20) + 'px',
          }}
        />
      ))}
    </div>
  )
}

// fireflies wandering the surface at dusk
function Fireflies() {
  if (reduced()) return null
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <span
          key={i}
          className="firefly"
          aria-hidden="true"
          style={{
            '--x': (6 + (i * 157) % 86) + '%',
            '--y': (18 + (i * 97) % 60) + '%',
            '--dur': (9 + (i * 41) % 60 / 10) + 's',
            '--delay': -((i * 173) % 80 / 10) + 's',
            '--wx': (((i * 67) % 120) - 60) + 'px',
            '--wy': (((i * 43) % 70) - 35) + 'px',
          }}
        />
      ))}
    </>
  )
}

// a typical hour, as two pages of a book
const HOUR = [
  ['0:00', 'Answer a few questions', 'How you play, what you’re into, how long you’ve got. Under a minute, no account needed.'],
  ['0:01', 'Meet your buddy', 'We pair you with someone whose answers line up with yours, and show you exactly where you match.'],
  ['0:02', 'Hop into a private world', 'A fresh server that only lets the two of you in. Copy the address, paste it into Multiplayer, join.'],
  ['0:05', 'Pick what to play', 'Your starting kit drops in, and once you’re both there a menu opens. You choose together.'],
  ['0:30', 'Need longer?', 'Deep in a build and the clock’s running low? One click adds half an hour, if nobody’s waiting.'],
  ['1:00', 'Save it, stay in touch', 'Download the world to keep, rate your buddy, and swap Discords only if you both want to.'],
]
const Page = ({ from, to }) => (
  <ol className="book-page">
    {HOUR.slice(from, to).map(([t, title, text]) => (
      <li key={t}>
        <span className="book-time">{t}</span>
        <h3>{title}</h3>
        <p>{text}</p>
      </li>
    ))}
  </ol>
)

export default function Landing() {
  const nav = useNavigate()
  const { user, loading } = useAuth()
  const how = useRef(null)
  const start = () => {
    clearSession()
    nav('/questionnaire')
  }
  const toHow = () => how.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' })

  return (
    <div className="cross-section landing">
      <h1 className="sr-only">MCOP: get matched with a random Minecraft buddy and play together for an hour</h1>

      {/* ── the title screen, with the homestead along the bottom ── */}
      <section className="stratum-sky hero">
        <Embers />
        {!reduced() && <span className="shooting-star" aria-hidden="true" />}

        <div className="title-col">
          <div className="title-screen">
            <Logo size={88} />
            <SplashText />
          </div>
          <p className="hero-sub">
            {user
              ? `Welcome back, ${user.displayName || 'player'}.`
              : 'Answer a few questions and play Minecraft with someone who plays like you do. Your own private server, for an hour, free.'}
          </p>
          {loading ? null : user ? <Dashboard /> : (
            <div className="menu">
              <button className="btn primary big" onClick={start}>Find a buddy</button>
              <Link to="/invite" className="btn big">Play with a friend</Link>
              <button className="btn" onClick={toHow}>How it works</button>
              <Link to="/campfire" className="btn">The Campfire</Link>
            </div>
          )}
          <ActivityTicker />
        </div>

        <Homestead />
      </section>

      {/* ── ground level: how the hour goes ── */}
      <section className="stratum-surface" ref={how}>
        <Fireflies />
        <div className="wrap">
          <MatchNight className="hero-night" />
          <div className="frame book">
            <h2>How your hour goes</h2>
            <div className="book-spread">
              <Page from={0} to={3} />
              <Page from={3} to={6} />
            </div>
          </div>
        </div>
      </section>

      <section className="stratum-surface">
        <div className="wrap"><HourChest /></div>
      </section>

      {/* ── the mine: the live server, and what the hour reads like ── */}
      <section className="stratum-stone">
        <div className="wrap mp-screen">
          <h2>Play Multiplayer</h2>
          <ServerStatus />
          <div className="mp-split">
            <ChatReplay />
            <Reviews />
          </div>
          <p className="mp-more"><Link to="/about" className="inline-link">The story, and how matching really works</Link></p>
        </div>
      </section>

      {/* ── the bottom of the world: two more ways in, and the ask ── */}
      <section className="stratum-mineshaft">
        {!reduced() && Array.from({ length: 5 }, (_, i) => (
          <span
            key={'o' + i}
            className="xp-orb"
            aria-hidden="true"
            style={{
              '--x': (10 + (i * 173) % 82) + '%',
              '--dur': (8 + (i * 61) % 40 / 10) + 's',
              '--delay': -((i * 227) % 90 / 10) + 's',
              '--drift': (((i * 37) % 30) - 15) + 'px',
            }}
          />
        ))}
        <div className="boards wrap">
          <div className="board">
            <Ico name="lead" className="board-ico" />
            <h2>Already got someone?</h2>
            <p>Send them an invite link. Same private server, same hour, no questions and no queue.</p>
            <Link to="/invite" className="btn">Make an invite link</Link>
          </div>
          <div className="board">
            <Ico name="campfire" className="board-ico" />
            <h2>Free, and staying that way</h2>
            <p>Every hour is a real server switched on for you two. Campfire members chip in to keep them running, and get longer hours and a spot first in line.</p>
            <Link to="/campfire" className="btn">Pull up a log</Link>
          </div>
        </div>
        <div className="wrap last-ask">
          <h2>Grab a pickaxe. Find your buddy.</h2>
          <button className="btn primary big" onClick={start}>Find a buddy</button>
          <div className="end-links">
            <Link to="/about" className="inline-link">The story</Link>
            <Link to="/help" className="inline-link">Questions</Link>
            <Link to="/contact" className="inline-link">Say hi</Link>
            <Link to="/games" className="inline-link">Vote for the next game</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
