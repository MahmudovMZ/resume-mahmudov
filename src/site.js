import { $, $$, ScrollTrigger, small, still } from './util.js'
import { morph, render } from './deck.js'
import './cards.js'
import { build, pick } from './tech.js'
import './contacts.js'
import './switches.js'

// The first project lives inside the sticky screen, so the browser cannot find its place by itself.
function go(id, behavior) {
  const el = id === '#sso-auth' && morph ? null : ($(id).closest('.arrive') || $(id))
  const top = id === '#top' ? 0 : el ? el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) : $('.open').offsetHeight - $('.stick').offsetHeight
  scrollTo({ top, behavior })
}
$$('a[href^="#"]:not(.skip)').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault()
  go(a.getAttribute('href'), still ? 'instant' : 'smooth')
}))

document.fonts.load('600 40px Geologica', 'Go').then(() => {
  build()
  ScrollTrigger.refresh()
  dispatchEvent(new Event('ready'))
  if (/^#(sso-auth|faizapp|open-source|me|contacts)$/.test(location.hash)) go(location.hash, 'instant')
  ScrollTrigger.create({ trigger: '.tech', start: 'top 55%', once: true, onEnter: () => pick(0) })
  for (const [id, end] of [['#sso-auth', '#open-source'], ['#open-source', '#me'], ['#me', '#contacts'], ['#contacts', null]]) {
    const links = $$('.nav a[href="' + id + '"],.navbar a[href="' + id + '"]')
    ScrollTrigger.create({ trigger: id === '#sso-auth' && morph ? '.open' : id, start: id === '#sso-auth' && morph ? 'bottom bottom+=2' : 'top 50%', endTrigger: end || 'body', end: end ? 'top 50%' : 'bottom top', onToggle: (s) => links.forEach((a) => (s.isActive ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))) })
  }
})
let wide = innerWidth
addEventListener('resize', () => { if (innerWidth >= 1024 !== wide >= 1024) return location.reload(); if (innerWidth !== wide || !small()) { wide = innerWidth; render(); build() } })
