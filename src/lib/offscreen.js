// CSS animations keep costing style work after they've scrolled out of view.
// this marks every big block that's off the screen, and styles.css pauses
// whatever is animating inside it.
const BLOCKS = '.cross-section > section, .pair > .frame, .page > *, .footer, .topbar, .mine-ore'

export function pauseOffscreen() {
  if (!('IntersectionObserver' in window)) return () => {}
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting))
  }, { rootMargin: '80px' })
  const seen = new WeakSet()
  let t = 0
  const scan = () => {
    t = 0
    document.querySelectorAll(BLOCKS).forEach((el) => {
      if (seen.has(el)) return
      seen.add(el)
      io.observe(el)
    })
  }
  scan()
  // pages, veins and lazy content arrive later
  const mo = new MutationObserver(() => { if (!t) t = setTimeout(scan, 300) })
  mo.observe(document.querySelector('.app'), { childList: true, subtree: true })
  return () => { clearTimeout(t); io.disconnect(); mo.disconnect() }
}
