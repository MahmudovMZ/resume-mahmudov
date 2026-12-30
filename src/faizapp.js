import { $, $$, gsap, still, tr } from './util.js'

// ---------- faizapp: photos are counted, duplicates bounce back ----------
const PHOTOS = [
  ['--bg', '<circle cx="70" cy="30" r="13" fill="var(--accent)"/><path d="M0 100V74L34 40L62 70L76 56L100 80V100Z" fill="var(--ink)"/>'],
  ['--accent', '<path d="M16 100V34H52V100ZM58 100V56H86V100Z" fill="var(--bg)"/><path d="M24 44H32V54H24ZM36 44H44V54H36ZM24 62H32V72H24ZM36 62H44V72H36Z" fill="var(--accent)"/>'],
  ['--ink', '<circle cx="50" cy="38" r="17" fill="var(--accent)"/><path d="M14 100C14 72 30 62 50 62S86 72 86 100Z" fill="var(--plane)"/>'],
  ['--plane', '<path d="M18 40L50 24L82 40V80L50 94L18 80Z" fill="var(--on)"/><path d="M18 40L50 56L82 40M50 56V94" fill="none" stroke="var(--plane)" stroke-width="5"/>'],
]
const photo = (i) => {
  const [bg, art] = PHOTOS[i % PHOTOS.length]
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="var(${bg})"/>${art}</svg>`
}
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
export function photos(root) {
  const flow = $('.flow', root), msgs = $('.msgs', root), slots = $$('.slots i', root), crew = $$('.crew i', root)
  const count = $('.count', root), dups = $('.dups', root), res = $('.res', root)
  let total = 0, twice = 0, next = 0, last = 0
  const say = (t) => { if (res) res.textContent = t }
  // Offsets instead of screen rects: the card may be tilted and scaled.
  const place = (el) => { let x = 0, y = 0, e = el; while (e && e !== flow) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent } return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight } }
  async function fly(i, from, to, end = {}) {
    if (still) return
    const g = document.createElement('div')
    g.className = 'fly'
    g.innerHTML = photo(i)
    flow.append(g)
    await gsap.fromTo(g, place(from), { ...place(to), duration: 0.75, ease: 'power2.inOut', ...end })
    g.remove()
  }
  function message(i, status) {
    const m = document.createElement('div')
    m.className = 'msg'
    m.innerHTML = `<div class="pic">${photo(i)}</div><p><b>${tr('Team', 'Команда')} ${(i % 3) + 1}</b><span>${status}</span></p>`
    msgs.append(m)
    while (msgs.childElementCount > 5) msgs.firstChild.remove()
    if (!still) gsap.from(m, { y: 40, opacity: 0, duration: 0.35, ease: 'power2.out' })
    return m
  }
  const free = () => crew.find((w) => !w.dataset.busy)
  async function send(kind = 'add') {
    const slot = slots.find((q) => !q.dataset.busy)
    if (!slot) return say(tr('The demo queue is full, wait a couple of seconds.', 'Очередь в демо заполнена, подождите пару секунд.'))
    slot.dataset.busy = 1
    const dup = kind === 'dup', i = dup ? last : next++
    if (!dup) last = i
    const m = message(i, tr('sent', 'отправлено')), mark = (t, cls) => { $('span', m).textContent = t; if (cls) m.classList.add(cls) }
    say(dup ? tr('The same picture was sent twice.', 'Тот же снимок прислали второй раз.') : tr('A team sent a photo to the group.', 'Команда прислала фото в группу.'))
    await wait(500)
    await fly(i, $('.pic', m), slot)
    slot.innerHTML = photo(i)
    mark(tr('queued', 'в очереди'))
    say(tr('The photo is saved to the database. It cannot get lost now.', 'Фото записано в базу. Теперь оно не потеряется.'))
    await wait(800)
    let w
    while (!(w = free())) await wait(200)
    w.dataset.busy = 1
    await fly(i, slot, w.firstChild)
    slot.classList.add('taken') // the row stays in the queue until the job is done
    w.firstChild.innerHTML = photo(i)
    w.classList.add('work')
    say(tr(`Worker ${crew.indexOf(w) + 1} took the job and checks for duplicates.`, `Задачу взял воркер ${crew.indexOf(w) + 1}: проверяет, нет ли дубля.`))
    await wait(1100)
    if (kind === 'crash') {
      const dead = w
      dead.classList.replace('work', 'off')
      dead.firstChild.innerHTML = ''
      slot.classList.remove('taken')
      say(tr(`Worker ${crew.indexOf(dead) + 1} went down. The photo stays in the queue until the lock expires.`, `Воркер ${crew.indexOf(dead) + 1} упал. Фото осталось в очереди, ждём, пока истечёт лок.`))
      await wait(1800)
      while (!(w = free())) await wait(200)
      w.dataset.busy = 1
      await fly(i, slot, w.firstChild)
      slot.classList.add('taken')
      w.firstChild.innerHTML = photo(i)
      w.classList.add('work')
      say(tr(`The lock expired, the same photo went to worker ${crew.indexOf(w) + 1}.`, `Лок истёк, то же фото взял воркер ${crew.indexOf(w) + 1}.`))
      setTimeout(() => { dead.classList.remove('off'); delete dead.dataset.busy }, 2600)
      await wait(1200)
    }
    w.classList.remove('work')
    w.firstChild.innerHTML = ''
    slot.innerHTML = ''
    slot.classList.remove('taken')
    delete slot.dataset.busy
    delete w.dataset.busy
    if (dup) {
      dups.textContent = `${tr('duplicates', 'дублей')}: ${++twice}`
      mark(tr('duplicate', 'дубль'), 'no')
      say(tr('This photo is already in the database. The duplicate is not counted.', 'Это фото уже есть в базе. Дубль не засчитан.'))
      return
    }
    await fly(i, w.firstChild, count, { opacity: 0.2 })
    count.textContent = ++total
    mark(tr('counted', 'засчитано'), 'yes')
    say(tr('Counted. The photo will be in the daily report.', 'Засчитано. Фото попадёт в дневной отчёт.'))
    if (!still) gsap.fromTo(count, { scale: 1.25, transformOrigin: '0% 50%' }, { scale: 1, duration: 0.5, ease: 'back.out(3)' })
  }
  for (; next < 2; next++) { message(next, tr('counted', 'засчитано')).classList.add('yes'); total++; last = next }
  count.textContent = total
  $$('[data-p]', root).forEach((b) => { b.onclick = () => send(b.dataset.p) })
  return { send }
}
