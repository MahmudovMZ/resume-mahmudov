import { $, $$, gsap, still, tr } from './util.js'

// ---------- sso-auth: a login request travels through the library ----------
const ROUTES = {
  wide: {
    box: '0 0 1440 828', w: 44, from: 700, to: 860, W: 1440,
    ok: 'M-700 640H600C720 640 740 610 800 540C890 435 940 400 1060 400C1190 400 1230 380 1230 310C1230 220 1290 190 1500 190H2300',
    wrong: 'M-700 640H600C720 640 740 610 800 540C890 435 940 400 1040 400C1140 400 1160 490 1160 580C1160 690 1140 740 1050 740H980',
    unknown: 'M-700 640H600C680 640 670 740 750 740H980',
    empty: 'M-700 640H270C350 640 330 740 410 740H450',
    st: [[90, 640, tr('Request', 'Запрос'), -40, 66], [262, 640, tr('Validation', 'Проверка'), -46, -44], [585, 640, tr('Database lookup', 'Поиск в базе'), -110, -44], [1010, 402, 'bcrypt', -30, 66], [1230, 310, tr('24-hour JWT', 'JWT на 24 часа'), -214, -14]],
    end: { invalid: [980, 740, tr('Invalid credentials', 'Неверные данные'), -110, -50], input: [450, 740, tr('Input error', 'Ошибка ввода'), -66, -44] },
  },
  phone: {
    box: '0 0 390 440', w: 27, from: 500, to: 500, W: 390,
    ok: 'M-500 60H250C330 60 340 100 340 140S330 220 250 220H140C60 220 50 260 50 300S60 380 140 380H890',
    wrong: 'M-500 60H250C330 60 340 100 340 140S330 220 250 220H235C170 220 160 300 215 300H230',
    unknown: 'M-500 60H250C330 60 340 100 340 140V240C340 285 325 300 285 300H230',
    empty: 'M-500 60H140C215 60 215 140 140 140H80',
    st: [[50, 60, tr('Request', 'Запрос'), -34, -30], [140, 60, tr('Validation', 'Проверка'), -30, -30], [340, 140, tr('DB', 'База'), -72, 6], [235, 220, 'bcrypt', -36, -26], [330, 380, 'JWT', -4, -28]],
    end: { invalid: [230, 300, tr('Invalid credentials', 'Неверные данные'), -78, 48], input: [80, 140, tr('Input error', 'Ошибка ввода'), -48, 46] },
  },
}
// Both refusals after the validation end in one place: the library returns one error.
const FINAL = { wrong: 'invalid', unknown: 'invalid', empty: 'input' }
const RESULT = {
  ok: tr('The JWT is signed and valid for 24 hours.', 'JWT подписан и действует 24 часа.'),
  wrong: tr('The hash did not match. Response: invalid credentials.', 'Хеш не совпал. Ответ: неверные данные.'),
  unknown: tr('The same response as for a wrong password.', 'Ответ тот же, что и при неверном пароле.'),
  empty: tr('The request never reached the database.', 'До базы запрос не дошёл.'),
}
const bad = (e) => `token = ""\nerr   = models.\n        <b>${e}</b>`
const REPLY = { ok: 'token = "<b>eyJhbGciOi...</b>"\nerr   = nil\n', wrong: bad('ErrInvalidCredentials'), unknown: bad('ErrInvalidCredentials'), empty: bad('ErrEmptyEmail') }
export function route(root) {
  const svgs = $$('.route', root).map((svg) => {
    const R = ROUTES[svg.classList.contains('wide') ? 'wide' : 'phone']
    svg.setAttribute('viewBox', R.box)
    svg.setAttribute('preserveAspectRatio', svg.classList.contains('wide') ? 'xMidYMax meet' : 'xMidYMid meet')
    svg.innerHTML = ['ok', 'wrong', 'unknown', 'empty'].map((c) => `<path class="track" stroke-width="${R.w}" d="${R[c]}"/>`).join('')
      + `<path class="live" stroke-width="${R.w}" d="${R.ok}"/>`
      + Object.entries(R.end).map(([k, [x, y]]) => `<g class="end" data-end="${k}"><circle cx="${x}" cy="${y}" r="${R.w * 0.8}"/><path stroke-width="${R.w * 0.16}" d="M${x - R.w * 0.24} ${y - R.w * 0.24}l${R.w * 0.48} ${R.w * 0.48}m0 ${-R.w * 0.48}l${-R.w * 0.48} ${R.w * 0.48}"/></g>`).join('')
      + R.st.map(([x, y]) => `<circle class="st" cx="${x}" cy="${y}" r="${R.w * 0.25}"/>`).join('')
      + '<g class="lbs">' + [...R.st, ...Object.values(R.end)].map(([x, y, t, dx, dy]) => `<text class="lb" x="${x + dx}" y="${y + dy}" style="font-size:${R.w === 44 ? 25 : 17}px">${t}</text>`).join('') + '</g>'
      + `<circle class="ball" r="${R.w * 0.68}"/>`
    return { svg, R, live: $('.live', svg), ball: $('.ball', svg), lb: $$('.lb', svg), ends: $$('.end', svg), st: $$('.st', svg), cache: {} }
  })
  // Where each station sits along the current path; null when the request never gets there.
  const stops = (s, c) => s.cache[c] ||= (() => {
    const n = s.live.getTotalLength()
    const pts = Array.from({ length: 801 }, (_, i) => s.live.getPointAtLength((n * i) / 800))
    return s.R.st.map(([x, y]) => {
      let best = 0, d = 1e9
      pts.forEach((p, i) => { const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; best = i } })
      return d < 14 ? best / 800 : null
    })
  })()
  const res = $('.res', root), reply = $('.reply code', root)
  let run, now = 'ok'
  function send(c = now) {
    now = c
    $$('[data-c]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === c))
    run?.kill()
    run = gsap.timeline()
    if (res) gsap.to(res, { opacity: 0, duration: 0.15 })
    if (reply) reply.textContent = tr('waiting...', 'ждём ответ...')
    for (const s of svgs) {
      s.live.setAttribute('d', s.R[c])
      const at = stops(s, c), seen = new Set(), fin = Object.keys(s.R.end).indexOf(FINAL[c])
      // Skip the part of the line that lies outside the screen.
      const box = s.svg.viewBox.baseVal, cs = getComputedStyle(s.svg), k = Math.min(parseFloat(cs.width) / box.width, parseFloat(cs.height) / box.height) || 1
      const gap = Math.max(0, (parseFloat(cs.width) / k - s.R.W) / 2) || 0, len = s.live.getTotalLength()
      const a0 = Math.max(0, s.R.from - gap - 60) / len, b0 = c === 'ok' ? 1 - Math.max(0, s.R.to - gap - 60) / len : 1
      s.ends.forEach((g) => { gsap.killTweensOf(g); g.classList.remove('on'); gsap.set(g, { scale: 1, transformOrigin: '50% 50%' }) })
      const put = (q) => { const o = s.live.getPointAtLength(len * q); s.ball.setAttribute('cx', o.x); s.ball.setAttribute('cy', o.y) }
      put(a0)
      gsap.set(s.ball, { opacity: 1 })
      const finish = () => {
        if (fin < 0) { gsap.to(s.ball, { opacity: 0, duration: 0.2 }); return }
        const g = s.ends[fin], t = s.lb[s.R.st.length + fin]
        g.classList.add('on')
        if (still) return gsap.set(t, { opacity: 1, y: 0, overwrite: true })
        gsap.set(s.ball, { opacity: 0 })
        gsap.fromTo(g, { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' })
        gsap.fromTo(t, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', overwrite: true })
      }
      gsap.killTweensOf([...s.lb, ...s.st])
      gsap.set(s.st, { scale: 1, transformOrigin: '50% 50%' })
      gsap.to(s.lb, { opacity: 0, duration: still ? 0 : 0.18 })
      // A name fades in only after the ball has passed its station.
      const pass = (q) => at.forEach((a, i) => {
        if (a === null || seen.has(i) || q < Math.min(0.99, a + 0.014)) return
        seen.add(i)
        if (still) return gsap.set(s.lb[i], { opacity: 1, y: 0, overwrite: true })
        gsap.fromTo(s.lb[i], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', overwrite: true })
        gsap.fromTo(s.st[i], { scale: 1 }, { scale: 1.6, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' })
      })
      const t = { duration: still ? 0.01 : { ok: 2.9, wrong: 2.6, unknown: 1.9, empty: 1.4 }[c], ease: 'power2.inOut' }
      run.fromTo(s.live, { drawSVG: `${a0 * 100}% ${a0 * 100}%` }, { drawSVG: `${a0 * 100}% ${b0 * 100}%`, ...t, onUpdate() { const q = a0 + (b0 - a0) * this.ratio; put(q); pass(q) }, onComplete() { pass(b0); finish() } }, 0)
    }
    if (res) run.add(() => { res.textContent = RESULT[c]; if (reply) reply.innerHTML = REPLY[c] }).to(res, { opacity: 1, duration: 0.3 })
  }
  $$('[data-c]', root).forEach((b) => { b.onclick = () => send(b.dataset.c) })
  return { send }
}
