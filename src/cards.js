import { $, $$, Flip, gsap, ScrollTrigger, small, still, tr } from './util.js'
import { bots } from './deck.js'

// ---------- the window: the frame scrolls by, the picture behind it almost stands still
if (!still) $$('.view').forEach((v) => {
  const svg = $('svg', v), y = gsap.quickSetter(svg, 'y', 'px')
  const range = () => (small() ? (svg.clientHeight - v.offsetHeight) / 2 : ((innerHeight + v.offsetHeight) / 2) * 0.86)
  gsap.fromTo({ t: -1 }, { t: -1 }, { t: 1, ease: 'none', onUpdate() { y(this.targets()[0].t * range()) }, scrollTrigger: { trigger: v, start: 'top bottom', end: 'bottom top', scrub: true } })
})
// ---------- cards: one is always open
$$('.wall').forEach((w) => {
  const list = $$('.card', w)
  list.forEach((c) => {
    $('h4 button', c).onclick = () => {
      if (c.classList.contains('on')) return
      const top = c.getBoundingClientRect().top, phone = small()
      Flip.killFlipsOf(list, true)
      const before = still ? null : Flip.getState([...list, ...$$('.art', w)])
      list.forEach((o) => { o.classList.toggle('on', o === c); $('h4 button', o).setAttribute('aria-expanded', o === c) })
      // Phone: the card stays under the finger. Desktop: it opens at the top of the row.
      ScrollTrigger.refresh()
      const now = c.getBoundingClientRect().top
      if (phone) scrollBy({ top: now - top, behavior: 'instant' })
      const to = scrollY + now - 104
      if (before) {
        Flip.from(before, { duration: 0.6, ease: 'power3.inOut', nested: true, zIndex: 2 })
        if (!phone && now < 104) { const o = { y: scrollY }; gsap.to(o, { y: to, duration: 0.6, ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y) }) }
        gsap.fromTo($('.deep', c), { opacity: 0 }, { opacity: 1, duration: 0.35, delay: 0.35, clearProps: 'opacity' })
      } else if (!phone && now < 104) scrollTo(0, to)
    }
  })
})
const field = $('#bytes-in'), dots72 = $('.bytes')
dots72.innerHTML = '<i></i>'.repeat(72)
const bytes = () => {
  const n = new TextEncoder().encode(field.value).length
  $$('i', dots72).forEach((d, i) => d.classList.toggle('on', i < n))
  $('#bytes-out').textContent = n > 72 ? tr(`${n} bytes: too long, rejected`, `${n} байт: слишком длинный, отказ`) : tr(`${n} of 72 bytes`, `${n} из 72 байт`)
}
field.oninput = bytes
bytes()
const PART = { h: tr('Signing algorithm: HS256, that is HMAC with SHA-256.', 'Алгоритм подписи: HS256, то есть HMAC с SHA-256.'), p: tr('sub: the user ID. exp: issue time plus 24 hours. No email or roles inside.', 'sub: ID пользователя. exp: время выдачи плюс 24 часа. Ни email, ни ролей в токене нет.'), s: tr('Signed with the app’s secret. Change a single character and the check fails.', 'Подпись секретом приложения. Поменяешь хоть символ, и проверка не пройдёт.') }
$$('.jwt button').forEach((b) => { b.onclick = () => { $$('.jwt button').forEach((o) => o.setAttribute('aria-pressed', o === b)); $('#jwt-out').textContent = PART[b.dataset.j] } })
ScrollTrigger.create({ trigger: '#faizapp', start: 'top 35%', once: true, onEnter: () => setTimeout(() => bots.get($('#faizapp')).send(), 500) })
