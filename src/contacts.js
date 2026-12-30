import { $, $$, gsap, still, tr } from './util.js'

// ---------- contacts: a request to me. Telegram opens with the text, a letter is sent from here.
{
  const root = $('#contacts'), form = $('form', root), field = $('#ask-text'), mail = $('#ask-mail'), link = $('a.send', root), post = $('button.send', root), note = $('.ask-res', root)
  const run = $('.run', root), dot = $('.dot', root), home = $('.home', root), clock = $('.now', root)
  const TOPIC = {
    job: [tr('Job', 'Вакансия'), tr('Hello Muhammad! We have an opening for a Go developer. When would be a good time for a call?', 'Здравствуйте, Мухаммад! У нас есть вакансия Go-разработчика. Когда вам удобно созвониться?'), tr('From the site: job opening', 'С сайта: вакансия')],
    code: [tr('Question', 'Вопрос'), tr('Hello Muhammad! I have a question about your project: ', 'Здравствуйте, Мухаммад! У меня вопрос по вашему проекту: '), tr('From the site: project question', 'С сайта: вопрос по проекту')],
    tip: [tr('Advice', 'Совет'), tr('Hello Muhammad! I have a suggestion: ', 'Здравствуйте, Мухаммад! Хочу посоветовать: '), tr('From the site: advice', 'С сайта: совет')],
  }
  let topic = 'job', to = 'tg', ride, busy = false
  const draft = () => Object.values(TOPIC).some((t) => t[1].trim() === field.value.trim())
  const letter = () => `mailto:mahmudi200102@gmail.com?subject=${encodeURIComponent(TOPIC[topic][2])}&body=${encodeURIComponent(field.value.trim())}`
  const reset = () => { ride?.kill(); ride = null; home.classList.remove('on'); gsap.set([run, dot], { visibility: 'hidden' }); note.textContent = '' }
  const edited = () => {
    link.href = `https://t.me/ibnmahmud08?text=${encodeURIComponent(field.value.trim())}`
    // A letter that breaks off after the greeting is no use to anyone.
    field.setCustomValidity(to === 'mail' && topic !== 'job' && draft() ? tr('Please finish the message.', 'Допишите, пожалуйста, сообщение.') : '')
    if (!busy) post.disabled = false
  }
  function show() {
    $$('[data-topic]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.topic === topic))
    $$('[data-to]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.to === to))
    $$('[data-lane]', root).forEach((l) => l.classList.toggle('on', l.dataset.lane === to))
    const lane = $(`.lane[data-lane=${to}]`, root)
    run.parentNode.insertBefore(lane, run) // the chosen lane lies on top
    run.setAttribute('d', lane.getAttribute('d'))
    $('.topic', root).textContent = TOPIC[topic][0]
    $$('.by-mail', root).forEach((e) => { e.hidden = to !== 'mail' })
    link.hidden = to === 'mail'
    edited()
    reset()
  }
  $$('[data-topic]', root).forEach((b) => { b.onclick = () => {
    if (busy) return
    // Keep the text if the visitor has already changed it.
    if (!field.value.trim() || draft()) field.value = TOPIC[b.dataset.topic][1]
    topic = b.dataset.topic
    show()
  } })
  const pickTo = (v) => { if (busy) return; to = v; show() }
  $$('[data-to]', root).forEach((b) => { b.onclick = () => pickTo(b.dataset.to) })
  $$('[data-lane]', root).forEach((l) => { l.onclick = () => pickTo(l.dataset.lane) })
  field.oninput = mail.oninput = edited
  // Moves the ball along the chosen lane, from one share of it to another.
  const go = (a, b, duration, ease = 'power2.inOut') => new Promise((ok) => {
    const n = run.getTotalLength()
    gsap.set([run, dot], { visibility: 'visible' })
    ride = gsap.fromTo(run, { drawSVG: `0% ${a * 100}%` }, { drawSVG: `0% ${b * 100}%`, duration: still ? 0.01 : duration, ease,
      onUpdate() { const p = run.getPointAtLength(n * (a + (b - a) * this.ratio)); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y) },
      onComplete() { ride = null; ok() } })
  })
  const arrived = (text) => {
    gsap.set(dot, { visibility: 'hidden' })
    home.classList.add('on')
    note.textContent = text
    if (!still) gsap.fromTo(home, { scale: 0.7, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.6, ease: 'back.out(3)' })
  }
  const OPENING = tr('Opening Telegram. All that is left is to press Send.', 'Открываю Telegram. Останется нажать «Отправить».')
  link.onclick = async (e) => {
    if (still || e.ctrlKey || e.metaKey || e.shiftKey) return arrived(OPENING)
    e.preventDefault()
    if (ride) return
    reset()
    const href = link.href
    // Under a second: browsers allow a new tab only shortly after the click.
    await go(0, 1, 0.85)
    arrived(OPENING)
    const tab = window.open(href, '_blank')
    if (tab) tab.opener = null
    else location.href = href
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (to !== 'mail' || busy) return
    busy = post.disabled = true
    reset()
    note.textContent = tr('Sending...', 'Отправляю...')
    const data = new FormData(form)
    data.append('_subject', TOPIC[topic][2])
    const answer = fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) }).then((r) => r.ok, () => false)
    // The ball waits at the post until the letter is really accepted.
    await go(0, 0.5, 0.7)
    const ok = await answer
    if (ok) {
      await go(0.5, 1, 0.6)
      arrived(tr('The letter is sent. I will reply to your email.', 'Письмо отправлено. Отвечу на вашу почту.'))
    } else {
      await go(0.5, 0, 0.5)
      reset()
      note.innerHTML = tr('<span>It did not go through, your text is still here. Try again or <a>open the letter in your mail app</a>.</span>', '<span>Не отправилось, текст на месте. Попробуйте ещё раз или <a>откройте письмо в своей почте</a>.</span>')
      $('a', note).href = letter()
    }
    busy = false
    post.disabled = ok // the same letter is not sent twice
  }
  const tick = () => { clock.textContent = new Intl.DateTimeFormat(document.documentElement.lang === 'ru' ? 'ru' : 'en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dushanbe' }).format(new Date()) }
  tick()
  setInterval(tick, 15000)
  field.value = TOPIC.job[1]
  show()
}
