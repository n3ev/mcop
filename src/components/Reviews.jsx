// real quotes players sent in over Instagram. no fabricated testimonials.
export const REVIEWS = [
  {
    handle: '@ayman_alam1',
    text: 'r/minecraftbuddies took 3 days to get one low-effort reply. MCOP matched me in 40 seconds with someone who had the exact same playstyle. We swapped Discords at the end. Still playing together.',
    source: 'via Instagram',
  },
  {
    handle: '@ayman_alam1',
    text: 'Didn\'t think a random matchmaking site would work but here we are. Got matched with someone also into Redstone and we spent the whole hour planning an automatic farm. Rare W, genuinely.',
    source: 'via Instagram',
  },
]

// what players said, on two pages torn from a book
export default function Reviews() {
  return (
    <div className="notes">
      {REVIEWS.map(r => (
        <figure className="note-page" key={r.text}>
          <blockquote>{r.text}</blockquote>
          <figcaption>{r.handle} <span>{r.source}</span></figcaption>
        </figure>
      ))}
    </div>
  )
}
