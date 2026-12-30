import { $, $$, gsap, still, tr } from './util.js'

// ---------- open source: branches ----------
// true: merged, false: in review. A pull request closed without merging is not here.
const STATE = JSON.parse($('#pulls').textContent)
const PRS = [
  { d: 'M60 330C120 330 110 190 170 190H240C300 190 290 330 350 330', c: [350, 330], n: 'kumo', l: [205, 160], key: 'sivchari/kumo#1268', t: tr('secret replication in Secrets Manager.', 'репликация секретов в Secrets Manager.') },
  { d: 'M290 330C360 330 340 90 410 90H450C520 90 500 330 570 330', c: [570, 330], n: 'kumo', l: [430, 60], key: 'sivchari/kumo#1269', t: tr('tag length is counted in characters, not bytes. Non-Latin tags were rejected before the limit.', 'длина тегов считается в символах, а не в байтах. Теги не на латинице отклонялись раньше лимита.') },
  { d: 'M490 330C560 330 540 200 610 200H630', c: [646, 200], n: 'Cadence', l: [606, 160], key: 'cadence-workflow/cadence#8974', t: tr('fuzz tests for the config store mappers. They catch a field lost in conversion.', 'фаззинг-тесты мапперов config store. Ловят поле, потерянное при конвертации.') },
  { d: 'M640 330C720 330 700 90 780 90H830', c: [848, 90], n: 'gVisor', l: [822, 58], key: 'gvisor/gvisor#18101', t: tr('a test for the NIC ID recorded by a TCP bind, for IPv4 and IPv6.', 'тест на NIC ID, который запоминает TCP bind, для IPv4 и IPv6.') },
  { d: 'M780 330C850 330 830 220 900 220H925', c: [943, 220], n: 'NanoMDM', l: [896, 178], key: 'micromdm/nanomdm#306', t: tr('PostgreSQL storage tests in CI and a fix for a test that failed on its second run.', 'тесты хранилища PostgreSQL в CI и починка теста, который падал при втором запуске.') },
].filter((p) => p.key in STATE).map((p) => ({ ...p, merged: STATE[p.key], t: p.n + (STATE[p.key] ? tr(', merged: ', ', принят: ') : tr(', in review: ', ', на ревью: ')) + p.t }))
export function branches(root) {
  const svg = $('.graph', root), res = $('.res', root)
  svg.setAttribute('viewBox', '0 10 1000 370')
  svg.innerHTML = '<path class="main" d="M-900 330H1900"/>' + PRS.map((p) => `<g class="${p.merged ? 'merged' : ''}"><path d="${p.d}"/><circle cx="${p.c[0]}" cy="${p.c[1]}" r="17"/><text x="${p.l[0]}" y="${p.l[1]}" text-anchor="middle">${p.n}</text></g>`).join('')
  const gs = $$('g', svg)
  function pick(list, key) {
    gs.forEach((g, i) => g.classList.toggle('on', list.includes(i)))
    $$('[data-b]', root).forEach((b) => b.setAttribute('aria-pressed', b.dataset.b === key))
    if (!still) for (const i of list) {
      gsap.fromTo(gs[i].firstChild, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7, ease: 'power2.inOut' })
      gsap.fromTo($('circle', gs[i]), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.5, delay: 0.5, ease: 'back.out(2.5)' })
    }
    if (res && list.length === 1) res.textContent = PRS[list[0]].t
  }
  const only = (merged) => PRS.flatMap((p, i) => (p.merged === merged ? [i] : []))
  const group = { merged: only(true), open: only(false) }, find = (key) => group[key] || [PRS.findIndex((p) => p.key === key)]
  $$('[data-b]', root).forEach((b) => { if (group[b.dataset.b]?.length === 0) b.remove(); else b.onclick = () => pick(find(b.dataset.b), b.dataset.b) })
  // The small card has buttons for the groups, the full one has a button for each pull request.
  const keys = $$('[data-b]', root).map((b) => b.dataset.b)
  gs.forEach((g, i) => { g.onclick = () => { const key = keys.includes(PRS[i].key) ? PRS[i].key : PRS[i].merged ? 'merged' : 'open'; pick(find(key), key) } })
  if (keys.length) pick(find(keys[0]), keys[0])
}
