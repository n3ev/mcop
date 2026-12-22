// ?fps in the address: a readout to check how smooth a real device is.
// "worst" is the slowest 5% of frames since the last tap on it.
export function fpsMeter() {
  const el = document.createElement('div')
  el.className = 'fps-meter'
  document.body.appendChild(el)
  let gaps = [], recent = [], last = 0, shown = 0
  el.onclick = () => { gaps = [] }
  const tick = (t) => {
    if (last) { gaps.push(t - last); recent.push(t - last); if (recent.length > 60) recent.shift() }
    last = t
    if (t - shown > 400 && gaps.length > 10) {
      shown = t
      const avg = recent.reduce((a, b) => a + b, 0) / recent.length
      const p95 = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.95)]
      const w = window.__world?.() || {}
      el.textContent = `${Math.round(1000 / avg)} fps, worst ${Math.round(1000 / p95)} (${w.renderer} ${w.width}px x${w.dpr})`
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
