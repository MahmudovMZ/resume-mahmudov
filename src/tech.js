import { $, $$, gsap, small, still } from './util.js'
import go from '../node_modules/simple-icons/icons/go.svg'
import postgresql from '../node_modules/simple-icons/icons/postgresql.svg'
import jsonwebtokens from '../node_modules/simple-icons/icons/jsonwebtokens.svg'
import telegram from '../node_modules/simple-icons/icons/telegram.svg'
import githubactions from '../node_modules/simple-icons/icons/githubactions.svg'

// bcrypt has no logo.
const ICONS = [go, postgresql, jsonwebtokens, '', telegram, githubactions].map((s) => (s ? s.match(/ d="([^"]+)"/)[1] : ''))

// Technologies: a field of dots draws the logo of the chosen one.
const cv = $('.tech canvas'), cx = cv.getContext('2d')
let G, W, H, shapes = [], from = 0, to = 0, col
const wave = { p: 0 }, ptr = { x: 0, y: 0, k: 0 }
const hues = () => {
  const st = getComputedStyle(document.documentElement)
  col = ['plane', 'on', 'accent'].map((n) => st.getPropertyValue('--' + n))
}
function sample(p, n, cols, rows, s, ox, oy) {
  const c = document.createElement('canvas')
  c.width = cols * 4
  c.height = rows * 4
  const q = c.getContext('2d', { willReadFrequently: true })
  const z = n === 0 ? 1.18 : 1
  q.scale(4 / G, 4 / G)
  q.translate(ox + (s * (1 - z)) / 2, oy + (s * (1 - z)) / 2)
  q.scale((s * z) / 24, (s * z) / 24)
  if (p) {
    const path = new Path2D(p)
    q.fill(path)
    if (n === 1 || n === 5) { q.lineWidth = 0.28; q.stroke(path) } // thin logos need more body
  } else { // bcrypt has no logo: a hash sign
    q.lineWidth = 3
    q.beginPath()
    for (const [a, b, d, e] of [[8.8, 2, 6.4, 22], [17.6, 2, 15.2, 22], [2.6, 8, 22, 8], [2, 16, 21.4, 16]]) { q.moveTo(a, b); q.lineTo(d, e) }
    q.stroke()
  }
  const px = q.getImageData(0, 0, c.width, c.height).data
  const a = new Float32Array(cols * rows)
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    let t = 0
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) t += px[((r * 4 + y) * c.width + k * 4 + x) * 4 + 3]
    a[r * cols + k] = t / 4080
  }
  return a
}
export function build() {
  const b = cv.getBoundingClientRect()
  const d = Math.min(devicePixelRatio, 2)
  W = b.width
  H = b.height
  cv.width = W * d
  cv.height = H * d
  cx.setTransform(d, 0, 0, d, 0, 0)
  G = small() ? 8 : Math.max(11, W / 118)
  const cols = Math.ceil(W / G), rows = Math.ceil(H / G)
  const s = small() ? Math.min(W * 0.7, 250) : Math.min(W * 0.44, H * 0.72)
  const ox = small() ? (W - s) / 2 : W - s - W * 0.06
  const oy = small() ? 48 : (H - s) / 2
  shapes = [new Float32Array(cols * rows), ...ICONS.map((p, n) => sample(p, n, cols, rows, s, ox, oy))]
  shapes.cols = cols
  shapes.rows = rows
  shapes.o = [ox + s / 2, oy + s / 2]
  hues()
  backdrop()
  paint()
}
// The still part of the field is drawn once and reused in every frame.
let still0
function backdrop() {
  still0 = document.createElement('canvas')
  still0.width = cv.width
  still0.height = cv.height
  const q = still0.getContext('2d')
  q.scale(cv.width / W, cv.height / H)
  q.fillStyle = col[0]
  q.beginPath()
  for (let y = G / 2; y < H; y += G) for (let x = G / 2; x < W; x += G) {
    const R = G * 0.09 * (small() ? 1 : Math.min(1, Math.max(0, (x / W - 0.34) * 7)))
    if (R > 0) { q.moveTo(x + R, y); q.arc(x, y, R, 0, 6.283) }
  }
  q.fill()
}
function paint() {
  if (!shapes.length) return
  cx.clearRect(0, 0, W, H)
  cx.drawImage(still0, 0, 0, W, H)
  const reach = (G * 18) ** 2
  const A = shapes[from], B = shapes[to], D = Math.hypot(W, H) * 0.5, layers = [[], [], []]
  for (let r = 0, i = 0; r < shapes.rows; r++) for (let k = 0; k < shapes.cols; k++, i++) {
    const x = (k + 0.5) * G, y = (r + 0.5) * G
    if (!A[i] && !B[i] && !(ptr.k && (x - ptr.x) ** 2 + (y - ptr.y) ** 2 < reach)) continue
    const dist = Math.min(1, Math.hypot(x - shapes.o[0], y - shapes.o[1]) / D)
    const t = Math.max(0, Math.min(1, wave.p * 1.8 - dist * 0.8))
    const v = A[i] + (B[i] - A[i]) * t * t * (3 - 2 * t)
    const pulse = Math.sin(t * Math.PI) * Math.abs(A[i] - B[i])
    const m = ptr.k ? ptr.k * Math.exp(-((x - ptr.x) ** 2 + (y - ptr.y) ** 2) / (2 * (G * 6) ** 2)) : 0
    if (v < 0.02 && m < 0.02) continue
    const layer = v > 0.45 ? (pulse > 0.35 ? 2 : 1) : m > 0.22 ? 2 : v > 0.02 ? 1 : 0
    layers[layer].push(x, y, G * (0.09 + 0.38 * v + m * (v > 0.45 ? -0.2 : 0.26)))
  }
  layers.forEach((l, j) => {
    cx.fillStyle = col[j]
    cx.beginPath()
    for (let n = 0; n < l.length; n += 3) { cx.moveTo(l[n] + l[n + 2], l[n + 1]); cx.arc(l[n], l[n + 1], l[n + 2], 0, 6.283) }
    cx.fill()
  })
}
addEventListener('theme', () => { if (shapes.length) { hues(); backdrop(); paint() } })
const items = $$('.tech li button'), about = $('.tech .about')
export function pick(i) {
  if (i + 1 === to) return
  from = to
  to = i + 1
  items.forEach((b, n) => b.setAttribute('aria-pressed', n === i))
  gsap.killTweensOf([wave, about])
  const text = () => { about.textContent = items[i].dataset.t }
  if (still) { wave.p = 1; paint(); text(); return }
  gsap.fromTo(wave, { p: 0 }, { p: 1, duration: 0.95, ease: 'power2.out', onUpdate: paint })
  gsap.timeline().to(about, { opacity: 0, duration: 0.12 }).add(text).to(about, { opacity: 1, duration: 0.3 })
}
items.forEach((b, i) => {
  b.onclick = () => pick(i)
  b.onfocus = () => pick(i)
  b.onpointerenter = (e) => { if (e.pointerType === 'mouse') pick(i) }
})
const mx = gsap.quickTo(ptr, 'x', { duration: 0.4, ease: 'power3', onUpdate: paint })
const my = gsap.quickTo(ptr, 'y', { duration: 0.4, ease: 'power3' })
$('.tech').onpointermove = (e) => {
  if (still || e.pointerType !== 'mouse') return
  const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top
  if (!ptr.k) { ptr.x = x; ptr.y = y }
  mx(x)
  my(y)
  gsap.to(ptr, { k: x > W * 0.42 ? 1 : 0, duration: 0.35, overwrite: 'auto' })
}
$('.tech').onpointerleave = () => gsap.to(ptr, { k: 0, duration: 0.5, overwrite: 'auto', onUpdate: paint })
