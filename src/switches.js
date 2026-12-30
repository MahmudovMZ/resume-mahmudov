import { $, $$, still } from './util.js'

// ---------- day and night, Russian and English: a ball on a short line
{
  const root = document.documentElement, theme = $('.theme'), lang = $('.lang'), bar = $('meta[name=theme-color]')
  const sync = () => {
    theme.setAttribute('aria-checked', root.dataset.theme === 'night')
    bar.content = getComputedStyle(root).getPropertyValue('--bg').trim()
  }
  // Until the visitor chooses, the page follows the device.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let chosen
    try { chosen = localStorage.theme } catch {}
    if (chosen || e.matches === (root.dataset.theme === 'night')) return
    paint(night = e.matches)
  })
  let night = root.dataset.theme === 'night', last
  const paint = (dark) => {
    if (dark) root.dataset.theme = 'night'
    else delete root.dataset.theme
    sync()
    dispatchEvent(new Event('theme'))
  }
  theme.onclick = async () => {
    const back = night, dark = night = !night
    try { localStorage.theme = dark ? 'night' : 'day' } catch {}
    if (still || !document.startViewTransition) return paint(dark)
    // Night spreads from the sun, day calls it back to the same point.
    const sun = $('.s', theme).getBoundingClientRect(), b = theme.getBoundingClientRect()
    root.classList.add('turning')
    root.classList.toggle('back', back)
    let wave
    const v = last = document.startViewTransition(() => paint(dark))
    // A finished wave keeps its last frame and would hide the page in the next change, so it is removed.
    // After a quick second click the classes already belong to the newer change.
    v.finished.finally(() => {
      wave?.cancel()
      if (v === last) root.classList.remove('turning', 'back')
    })
    try { await v.ready } catch { return }
    // On phones the transition is drawn from the top of the screen, under the address bar, and the page starts lower.
    // So the place of the switch is taken from the transition itself.
    const box = (name) => getComputedStyle(root, `::view-transition-group(${name})`)
    const at = new DOMMatrix(box('theme').transform), all = box('root')
    const x = at.e + sun.left - b.left + sun.width / 2, y = at.f + sun.top - b.top + sun.height / 2
    const w = parseFloat(all.width) || innerWidth, h = parseFloat(all.height) || innerHeight
    const r = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))
    const path = [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`]
    wave = root.animate({ clipPath: back ? path.reverse() : path }, { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both', pseudoElement: `::view-transition-${back ? 'old' : 'new'}(root)` })
  }
  sync()
  // The other language opens at the same place of the page.
  const marks = () => [...$$('.open,.more,.arrive,.me,.tech,.contacts')]
  lang.onclick = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    const m = marks(), i = Math.max(0, m.findLastIndex((s) => s.getBoundingClientRect().top <= innerHeight * 0.3)), b = m[i].getBoundingClientRect()
    try { sessionStorage.place = JSON.stringify([i, -b.top / b.height]) } catch {}
    try { localStorage.lang = lang.hreflang } catch {}
    lang.classList.add('go')
    setTimeout(() => { location.href = lang.href }, still ? 0 : 320)
  }
  addEventListener('ready', () => {
    try {
      const [i, q] = JSON.parse(sessionStorage.place), b = marks()[i].getBoundingClientRect()
      delete sessionStorage.place
      scrollTo({ top: b.top + scrollY + q * b.height, behavior: 'instant' })
    } catch {}
  }, { once: true })
}
