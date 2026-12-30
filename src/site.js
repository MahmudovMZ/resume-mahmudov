import { gsap } from 'gsap'
import { scheduler } from './scheduler.js'

const still = matchMedia('(prefers-reduced-motion: reduce)')

const hero = document.getElementById('scheduler')
if (hero) scheduler(hero, still)

// Technologies: hover, tap or focus shows where a technology is used.
const info = document.getElementById('tech-info')
if (info) {
  const buttons = [...document.querySelectorAll('.tiles button')]
  const pick = (button) => {
    if (button.getAttribute('aria-pressed') === 'true') return
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === button))
    info.replaceChildren(...button.nextElementSibling.cloneNode(true).childNodes)
  }
  for (const b of buttons) {
    b.addEventListener('click', () => pick(b))
    b.addEventListener('focus', () => pick(b))
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(b) })
  }
  pick(buttons[0])
}

// Menu: the bars of the button spread into rows.
const menu = document.getElementById('menu')
const opener = document.getElementById('menu-open')
const rows = [...menu.querySelectorAll('li a')]
const bars = menu.querySelectorAll('.stack i')
opener.setAttribute('role', 'button')
opener.setAttribute('aria-haspopup', 'dialog')

let spread
function openMenu() {
  if (menu.open) return
  menu.showModal()
  document.documentElement.style.overflow = 'hidden'
  spread?.kill()
  spread = gsap.timeline({ defaults: { duration: 0.42, ease: 'power3.out' }, onReverseComplete: closed })
  const from = opener.getBoundingClientRect()
  rows.forEach((row, i) => {
    const to = row.getBoundingClientRect()
    spread.from(row, {
      transformOrigin: '100% 0',
      x: from.right - 12 - to.right,
      y: from.top + 16 + i * 6.6 - to.top,
      scaleX: 32 / to.width,
      scaleY: 4 / to.height,
      clearProps: 'transform',
    }, i * 0.03)
    spread.from(row.firstElementChild, { opacity: 0, duration: 0.2 }, 0.26 + i * 0.03)
  })
  spread.from('.menu-foot', { opacity: 0, duration: 0.2 }, 0.3)
  // The stack turns into a cross.
  spread.to(bars[0], { opacity: 0, duration: 0.15 }, 0)
    .to(bars[3], { opacity: 0, duration: 0.15 }, 0)
    .to(bars[1], { y: 3.4, rotation: 45, duration: 0.25 }, 0)
    .to(bars[2], { y: -3.3, rotation: -45, duration: 0.25 }, 0)
  if (still.matches) spread.progress(1)
}
function closed() {
  menu.close()
  document.documentElement.style.overflow = ''
  opener.focus({ preventScroll: true })
}
function closeMenu() {
  if (still.matches) { spread.progress(0).kill(); closed() } else spread.timeScale(1.6).reverse()
}
opener.addEventListener('click', (e) => { e.preventDefault(); openMenu() })
opener.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); openMenu() } })
document.getElementById('menu-close').addEventListener('click', closeMenu)
menu.addEventListener('cancel', (e) => { e.preventDefault(); closeMenu() })
