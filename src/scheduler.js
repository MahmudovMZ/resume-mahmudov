import { gsap } from 'gsap'

const MINT = '#93f2c8', SAGE = '#bce3d3', PINE = '#14705c'
const BATCH = 8

// The scene is an execution trace: one lane per processor (P), time runs to the right,
// a bar is a goroutine. New goroutines land in the queue of the lane that created them,
// then idle lanes steal them.
export function scheduler(root, still) {
  const box = root.querySelector('.lanes')
  const canvas = box.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const button = root.querySelector('#spawn')
  const note = root.querySelector('#spawn-note')
  const cam = { x: 0 }
  let lanes = [], bars = [], batch = 0, width = 0, unit = 1, running, seed = 7

  // Seeded, so the first screen is the same on every visit.
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const length = () => unit * (0.35 + random() ** 1.6 * 2.1)
  const gap = () => unit * (0.1 + random() * 0.16)

  function measure() {
    const base = box.getBoundingClientRect()
    const dpr = Math.min(devicePixelRatio, 2)
    width = base.width
    canvas.width = width * dpr
    canvas.height = base.height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    lanes = [...box.querySelectorAll('.lane')].filter((el) => el.offsetParent !== null).map((el) => {
      const row = el.getBoundingClientRect()
      const band = el.querySelector('i').getBoundingClientRect() // 1ex tall, sits on the baseline
      const name = el.closest('h1') && el.querySelector('b').getBoundingClientRect()
      return {
        top: row.top - base.top,
        bottom: row.bottom - base.top,
        y: band.top - base.top,
        h: band.height,
        left: name ? name.right - base.left + band.height * 0.3 : 0,
        end: 0,
      }
    }).filter((l) => width - l.left > width * 0.2) // on a phone the name needs its lanes to itself
    unit = lanes[lanes.length - 1].h * 1.2
  }

  const freest = () => lanes.reduce((best, l, i) => (l.end < lanes[best].end ? i : best), 0)

  // Puts a batch into the queue of one lane and returns where every bar has to end up.
  function plan(origin) {
    batch++
    let queue = lanes[origin].end
    let stolen = 0
    const fresh = []
    for (let i = 0; i < BATCH; i++) {
      const w = length()
      const lane = freest()
      const x = lanes[lane].end + gap()
      queue += gap()
      fresh.push({ from: { x: queue, lane: origin }, x, lane, w, batch })
      queue += w
      lanes[lane].end = x + w
      if (lane !== origin) stolen++
    }
    bars.push(...fresh)
    return { fresh, stolen }
  }
  const rest = () => Math.max(...lanes.map((l) => l.end)) - width + unit * 0.5

  function draw() {
    ctx.clearRect(0, 0, width, canvas.height)
    for (const b of bars) {
      const lane = lanes[b.lane]
      const y = b.y ?? lane.y
      const h = b.h ?? lane.h
      const near = lanes.find((l) => y + h / 2 < l.bottom) || lane
      let x = (b.now ?? b.x) - cam.x
      let w = b.w
      if (x + w <= near.left || x > width) continue
      if (x < near.left) { w -= near.left - x; x = near.left }
      if (near.left && w < h * 0.2) continue // no slivers next to the name
      const age = batch - b.batch
      ctx.fillStyle = age === 0 ? MINT : age === 1 ? SAGE : PINE
      ctx.fillRect(x, y, w, h)
    }
  }

  function settle() {
    running?.kill()
    for (const b of bars) { b.now = b.x; b.y = b.h = undefined }
    cam.x = rest()
    bars = bars.filter((b) => b.x + b.w > cam.x)
    draw()
  }

  function fill() {
    measure()
    bars = []
    batch = 0
    seed = 7
    do plan(freest()); while (Math.min(...lanes.map((l) => l.end)) < width * 1.3 || batch < 3)
    settle()
  }

  function spawn(origin) {
    if (running?.isActive()) settle()
    const { fresh, stolen } = plan(origin)
    note.textContent = note.dataset.done.replace('{lane}', origin + 1).replace('{stolen}', stolen)
    if (still.matches) return settle()
    const start = lanes[origin]
    running = gsap.timeline({ onUpdate: draw, onComplete: settle })
    running.to(cam, { x: rest(), duration: 0.55, ease: 'power2.inOut' }, 0)
    fresh.forEach((b, i) => {
      const to = lanes[b.lane]
      b.now = b.from.x
      b.y = start.y
      b.h = start.h
      running.to(b, { now: b.x, y: to.y, h: to.h, duration: 0.45, ease: 'power3.inOut' }, 0.2 + i * 0.05)
    })
  }

  // First visit in a session: the bars slide in and build the screen.
  function assemble() {
    let seen = still.matches
    try { seen ||= sessionStorage.getItem('seen'); sessionStorage.setItem('seen', '1') } catch {}
    if (seen) return
    running = gsap.timeline({ onUpdate: draw, onComplete: settle })
    for (const b of bars) {
      const shift = width * (0.5 + 0.18 * ((b.lane * 3) % 4))
      b.now = b.x + shift
      running.to(b, { now: b.x, duration: 0.8, ease: 'power3.out' }, 0)
    }
    draw()
  }

  button.hidden = false
  button.addEventListener('click', () => spawn(Math.floor(Math.random() * lanes.length)))
  canvas.addEventListener('click', (e) => {
    const y = e.clientY - canvas.getBoundingClientRect().top
    spawn(Math.max(0, lanes.findIndex((l) => y < l.bottom)))
  })
  document.addEventListener('visibilitychange', () => { if (document.hidden && running?.isActive()) settle() })
  document.fonts.ready.then(() => {
    fill()
    assemble()
    let last = `${box.offsetWidth}x${box.offsetHeight}`
    new ResizeObserver(() => {
      const size = `${box.offsetWidth}x${box.offsetHeight}`
      if (size !== last) { last = size; fill() }
    }).observe(box)
  })
}
