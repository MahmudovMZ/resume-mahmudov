import { $, $$, clamp, gsap, mixN, ScrollTrigger, smooth, still } from './util.js'
import { route } from './sso-auth.js'
import { photos } from './faizapp.js'
import { branches } from './opensource.js'

// ---------- the deck ----------
const main = $('#sso-auth')
const covers = $$('.cover'), tabs = $$('.tabs button')
const routes = new Map($$('.sso').map((r) => [r, route(r)]))
export const bots = new Map($$('.faiz').map((r) => [r, photos(r)]))
$$('.os').forEach(branches)
export const morph = !still && innerWidth >= 1024
document.documentElement.classList.toggle('morph', morph)
const cards = morph ? [main, covers[1], covers[2]] : covers
const state = { p: 0, tx: 0, ty: 0 }
const slot = cards.map((_, i) => ({ s: i, away: 0 }))
let front = 0, shown = false

export function render() {
  const W = innerWidth, H = $('.stick').offsetHeight, e = smooth(clamp((state.p - 0.08) / 0.84)), side = smooth(clamp(state.p / 0.5))
  cards.forEach((c, i) => {
    const { s, away } = slot[i]
    if (!morph) {
      const w = c.offsetWidth
      gsap.set(c, { x: s * 20 - away * w * 1.3, y: -s * 24, scale: 1 - s * 0.05, rotation: -2.5 + s * 2.5 - away * 14, transformOrigin: '50% 50%', zIndex: 10 - Math.round(s * 2) })
      return
    }
    const grow = i === 0 ? e : 0
    const off = i === 0 ? 0 : side
    gsap.set(c, {
      transformPerspective: 1600,
      transformOrigin: '50% 50%',
      x: mixN(W * (0.178 + 0.036 * s) - away * W * 0.85, 0, grow) + off * W * (0.45 + 0.25 * s),
      y: mixN(H * (0.012 - 0.092 * s), 0, grow) - off * H * 0.12 * s,
      scale: mixN(0.47 - 0.03 * s, 1, grow),
      rotationY: mixN(-15 + state.tx, 0, grow),
      rotationX: mixN(7 + state.ty, 0, grow),
      rotationZ: mixN(-2.5 - away * 16, 0, grow) + off * 10,
      zIndex: 10 - Math.round(s * 2),
      autoAlpha: off > 0.98 ? 0 : 1,
    })
  })
  if (morph) {
    main.style.setProperty('--e', e)
    main.classList.toggle('card', e < 0.6)
    gsap.set('.intro', { x: -side * W * 0.5, autoAlpha: 1 - side })
    gsap.set('.tabs', { autoAlpha: 1 - clamp(state.p * 5) })
  }
}
function order(next, quick) {
  if (next === front) return
  if (next === 1 && !shown) { shown = true; setTimeout(() => bots.get(covers[1]).send(), 900) } // the card explains itself once
  const old = slot[front], n = cards.length
  front = next
  tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === front))
  cards.forEach((c, i) => { const inner = $('.in', c); if (inner) inner.inert = i !== front })
  const place = (t) => slot.forEach((o, i) => gsap.to(o, { s: (i - front + n) % n, duration: t, ease: 'power3.inOut', onUpdate: render }))
  gsap.killTweensOf(slot)
  if (still) { slot.forEach((o, i) => { o.s = (i - front + n) % n; o.away = 0 }); render(); return }
  if (quick) { place(0.3); gsap.to(slot, { away: 0, duration: 0.2, onUpdate: render }); return }
  // The top card flies off to the left and comes back at the bottom of the deck.
  gsap.timeline({ onUpdate: render })
    .to(old, { away: 1, duration: 0.34, ease: 'power2.in' })
    .add(() => place(0.6))
    .to(old, { away: 0, duration: 0.6, ease: 'power3.out' }, '+=0.02')
}
tabs.forEach((b, i) => { b.onclick = () => order(i) })
cards.forEach((c, i) => {
  $('.in', c).inert = i !== 0
  c.addEventListener('click', () => { if (i !== front && state.p < 0.05) order(i) })
  if (morph) return
  let x0 = null
  c.addEventListener('pointerdown', (e) => { x0 = e.clientX })
  c.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) order((front + (e.clientX < x0 ? 1 : cards.length - 1)) % cards.length); x0 = null })
})
render()

if (morph) {
  let opened = false
  gsap.to(state, {
    p: 1, ease: 'none',
    scrollTrigger: { trigger: '.open', start: 'top top+=80', end: 'bottom bottom', scrub: 0.35 },
    onUpdate() {
      if (state.p > 0.01 && front !== 0) order(0, true)
      if (state.p > 0.93 && !opened) { opened = true; routes.get(main).send() }
      if (state.p < 0.5) opened = false
      render()
    },
  })
  const tx = gsap.quickTo(state, 'tx', { duration: 0.7, ease: 'power3', onUpdate: render }), ty = gsap.quickTo(state, 'ty', { duration: 0.7, ease: 'power3' })
  $('.stick').addEventListener('pointermove', (e) => { if (state.p < 0.05) { tx((e.clientX / innerWidth - 0.5) * 14); ty((0.5 - e.clientY / innerHeight) * 9) } })
  // The next projects arrive as tilted cards and open into full screens.
  $$('.arrive>.panel').forEach((p) => gsap.fromTo(p,
    { scale: 0.46, rotationY: -18, rotationX: 10, rotationZ: -5, x: () => innerWidth * 0.16, transformPerspective: 1600 },
    { scale: 1, rotationY: 0, rotationX: 0, rotationZ: 0, x: 0, ease: 'power1.inOut', scrollTrigger: { trigger: p.parentNode, start: 'top 95%', end: 'top top+=80', scrub: 0.35, invalidateOnRefresh: true } }))
}
routes.get(morph ? main : covers[0]).send('ok')
if (!morph) ScrollTrigger.create({ trigger: main, start: 'top 60%', once: true, onEnter: () => routes.get(main).send('ok') })
