import { Link } from 'react-router-dom'
import Reviews from '../components/Reviews.jsx'
import BedrockWaitlist from '../components/BedrockWaitlist.jsx'
import Ico from '../components/Ico.jsx'

// the story layer: why this exists, how it really works, where it's going
export default function About() {
  return (
    <div className="cross-section">
      <h1 className="sr-only">About MCOP: the story, the machinery, and the roadmap</h1>

      {/* ── the story + the quest board ── */}
      <section className="stratum-surface">
        <div className="pair">
          <div className="frame how-section">
            <h2 className="sec">Why MCOP exists</h2>
            <div className="story-copy">
              <p>I'm a uni student in Sydney who kept hitting the same wall: a world of your own gets old fast, and finding someone to share one with was miserable. Forum posts that died in silence. Discord servers full of strangers talking past each other. Friends who "totally would" but never log on.</p>
              <p>So I built the thing I wanted: press one button, get a real person who plays like you do, and be punching trees together inside a minute. No small talk required. The game is the small talk.</p>
              <p className="story-sign">Neev, somewhere in a mineshaft</p>
            </div>
          </div>

          <div className="frame how-section">
            <h2 className="sec">What you do for the hour</h2>
            <p className="muted" style={{ margin: '0 auto 18px' }}>
              Once you're both in, a menu opens and you pick together. Change it any time with /hour.
            </p>
            <div className="chip-row" style={{ justifyContent: 'center' }}>
              <span className="chip quest-chip"><Ico name="writable_book" /> Survival Quests: tame a wolf each, both reach the Nether, two cows in one boat</span>
              <span className="chip quest-chip"><Ico name="block:planks" /> Build Battle: a secret theme, a plot each, then rate each other</span>
              <span className="chip quest-chip"><Ico name="redstone" /> Redstone Lab: 12 puzzle rooms that test your circuit</span>
              <span className="chip quest-chip"><Ico name="block:grass-side" /> One Block: one block in the void, nine phases deep</span>
              <span className="chip quest-chip"><Ico name="spyglass" /> Copycat: build in secret, then copy each other's build, scored by the server</span>
              <span className="chip quest-chip"><Ico name="campfire" /> Or just play survival</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── how the matching actually works ── */}
      <section className="stratum-surface">
        <div className="pair">
          <div className="frame how-section">
            <h2 className="sec">What we ask</h2>
            <ul className="ask-list">
              <li><strong>Game mode</strong>: survival, creative, or somewhere in between.</li>
              <li><strong>Playstyle</strong>: builder, explorer, redstone brain, fighter, or just chilling.</li>
              <li><strong>Experience</strong>: first week or thousand-hour veteran.</li>
              <li><strong>Vibe</strong>: chatty and social, or heads-down and building.</li>
              <li><strong>How long you've got</strong>: matched right now, or notified when someone shows up.</li>
            </ul>
            <p className="muted small" style={{ marginTop: 16 }}>
              No account needed to answer. Sign up and we remember it for next time.
            </p>
          </div>

          <div className="frame how-section">
            <h2 className="sec">How the match is scored</h2>
            <div className="score-steps">
              <div className="score-step"><span className="score-num">1</span><p>Every answer you share adds to a compatibility score between you and everyone else in the queue.</p></div>
              <div className="score-step"><span className="score-num">2</span><p>The questions that matter most, like game mode and playstyle, count double. The lighter ones count once.</p></div>
              <div className="score-step"><span className="score-num">3</span><p>When people are waiting, we compare every possible pairing and take the highest-scoring one, not just the first two in line.</p></div>
              <div className="score-step"><span className="score-num">4</span><p>Blocked someone, or bailed on a session? You two will never land in the same match again.</p></div>
            </div>
          </div>
        </div>
      </section>

      {/* ── the machinery + the players ── */}
      <section className="stratum-stone">
        <div className="pair">
          <div className="frame how-section">
            <h2 className="sec">Under the hood</h2>
            <div className="hour-grid">
              <div className="hour-card">
                <span className="hour-icon"><Ico name="clock_00" /></span>
                <h3 className="hour-title">Patience tiers</h3>
                <p className="hour-desc">"Right now" matches fastest. Willing to wait? We hold your spot and email you.</p>
              </div>
              <div className="hour-card">
                <span className="hour-icon"><Ico name="comparator" /></span>
                <h3 className="hour-title">Weighted answers</h3>
                <p className="hour-desc">Core questions weigh double. A chatty builder won't get a silent speedrunner.</p>
              </div>
              <div className="hour-card">
                <span className="hour-icon"><Ico name="trial_key" /></span>
                <h3 className="hour-title">Whitelist, not luck</h3>
                <p className="hour-desc">The server only admits the two exact usernames in your match.</p>
              </div>
              <div className="hour-card">
                <span className="hour-icon"><Ico name="wheat_seeds" /></span>
                <h3 className="hour-title">Fresh worlds</h3>
                <p className="hour-desc">Every session spawns a clean world, unless you save yours and download it, free.</p>
              </div>
            </div>
          </div>

          <div className="frame reviews-section">
            <h2 className="sec">What players say</h2>
            <Reviews />
          </div>
        </div>
      </section>

      {/* ── the roadmap ── */}
      <section className="stratum-mineshaft">
        <div className="wrap frame" style={{ maxWidth: 860 }}>
          <h2 className="sec">Mining next</h2>
          <div className="hour-grid">
            <div className="hour-card">
              <span className="mc-badge">digging now</span>
              <h3 className="hour-title" style={{ marginTop: 10 }}>Play again</h3>
              <p className="hour-desc">Reconnect with a past buddy from your friends list.</p>
            </div>
            <div className="hour-card">
              <span className="mc-badge">surveyed</span>
              <h3 className="hour-title" style={{ marginTop: 10 }}>Bedrock support</h3>
              <p className="hour-desc">Java only for now. On Bedrock? Leave your email and you'll be first to know.</p>
              <BedrockWaitlist />
            </div>
          </div>
          <ul className="patch-list shipped-list">
            <li><span className="patch-date">Dec 2026</span> A house to come home to: note blocks, a cat with opinions, a chest that refills every day, and fishing in the queue. And the world behind the page runs a lot smoother.</li>
            <li><span className="patch-date">Oct 2026</span> Play with a friend: one invite link, your own server for the hour. Download any saved world as a singleplayer save. The Campfire, for anyone who wants to help keep MCOP free. And a vote on which game gets a buddy button next.</li>
            <li><span className="patch-date">Oct 2026</span> The ores are real now: mine them, craft better pickaxes, earn 29 advancements. And a smoother world.</li>
            <li><span className="patch-date">Jul 2026</span> Smarter matchmaking, no-show requeue, saved worlds page, email verification.</li>
            <li><span className="patch-date">Jul 2026</span> World saves, buddy ratings and reports went live.</li>
            <li><span className="patch-date">Jul 2026</span> The big redesign: the world you're scrolling through.</li>
            <li><span className="patch-date">Jun 2026</span> Loadouts, social swap, friends, account linking, accounts.</li>
            <li><span className="patch-date">Always</span> Removed Herobrine.</li>
          </ul>
        </div>

        <Link to="/help" className="descend-link">Keep descending: questions and house rules</Link>
      </section>
    </div>
  )
}
