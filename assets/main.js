const root = document.documentElement
const byId = (id) => document.getElementById(id)
const still = matchMedia('(prefers-reduced-motion: reduce)')

// Theme: follows the system until the visitor picks one.
const systemDark = matchMedia('(prefers-color-scheme: dark)')
const themeButton = byId('theme')
const isDark = () => (root.dataset.theme || (systemDark.matches ? 'dark' : 'light')) === 'dark'
const labelTheme = () => { themeButton.textContent = isDark() ? themeButton.dataset.light : themeButton.dataset.dark }
themeButton.hidden = false
themeButton.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark'
  try { localStorage.setItem('theme', root.dataset.theme) } catch {}
  labelTheme()
})
systemDark.addEventListener('change', labelTheme)
labelTheme()

// Email: copy on click, fall back to the mailto link when copying is not possible.
if (navigator.clipboard) {
  const note = byId('copy-note')
  note.textContent = note.dataset.hint
  byId('email').addEventListener('click', (event) => {
    event.preventDefault()
    navigator.clipboard.writeText('mahmudi200102@gmail.com').then(
      () => {
        note.textContent = note.dataset.done
        setTimeout(() => { note.textContent = note.dataset.hint }, 2000)
      },
      () => { location.href = 'mailto:mahmudi200102@gmail.com' },
    )
  })
}

// Clock: Dushanbe is UTC+5 all year.
const dushanbeOffset = 5 * 60
function showTime() {
  const now = new Date()
  const format = (options) => now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', ...options })
  const diff = -now.getTimezoneOffset() - dushanbeOffset
  byId('time-here').textContent = format({ timeZone: 'Asia/Dushanbe' })
  byId('yours').hidden = diff === 0
  byId('time-yours').textContent = format()
  const note = byId('time-diff')
  const hours = new Intl.NumberFormat(root.lang, { style: 'unit', unit: 'hour', unitDisplay: 'long' }).format(Math.abs(diff) / 60)
  note.textContent = `${hours} ${diff < 0 ? note.dataset.behind : note.dataset.ahead}`
  byId('clock').hidden = false
}
showTime()
setInterval(showTime, 10_000)

// Login route: light up the path the chosen request takes.
const paths = {
  ok: 'M14 92H1106',
  wrong: 'M14 92H887.6V212Q887.6 236 911.6 236H948',
  unknown: 'M14 92H669.2V212Q669.2 236 693.2 236H948',
  empty: 'M14 92H450.8V212Q450.8 236 426.8 236H358',
}
const route = byId('login-route')
if (route) {
  const live = route.querySelector('.live')
  const show = (name) => {
    live.setAttribute('d', paths[name])
    for (const el of route.querySelectorAll('[data-on], [data-end]')) {
      const has = (key) => (el.dataset[key] || '').split(' ').includes(name)
      el.classList.toggle('on', has('on') || has('end'))
      el.classList.toggle('stop', has('end'))
    }
    for (const button of route.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.case === name))
    }
  }
  route.addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button) return
    show(button.dataset.case)
    byId('route-result').textContent = button.dataset.result
    if (!still.matches) live.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 700, easing: 'ease-out' })
  })
  show('ok')
}

// Pull requests: the page says "In review" until GitHub says otherwise.
for (const row of document.querySelectorAll('[data-pr]')) {
  fetch(`https://api.github.com/repos/${row.dataset.pr}`)
    .then((response) => (response.ok ? response.json() : null))
    .then((pr) => {
      if (!pr || pr.state === 'open') return
      if (!pr.merged) { row.remove(); return }
      const status = row.querySelector('.status')
      status.textContent = status.dataset.merged
      status.classList.add('merged')
    })
    .catch(() => {})
}
