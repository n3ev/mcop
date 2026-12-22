// on phones the URL bar hiding and showing fires `resize` in the middle of a
// scroll. nothing on the page really changed, so listeners here only hear about
// a new width, or a height change too big to be browser chrome.
const CHROME_PX = 160
const touch = () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches

let w = window.innerWidth
let h = window.innerHeight
const subs = new Set()

window.addEventListener('resize', () => {
  const nw = window.innerWidth, nh = window.innerHeight
  if (nw === w && touch() && Math.abs(nh - h) < CHROME_PX) return
  w = nw; h = nh
  subs.forEach(fn => fn())
})

export const stableHeight = () => h
export function onStableResize(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}
