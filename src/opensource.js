import { $, $$, gsap, still, tr } from './util.js'

// ---------- open source: branches ----------
const PRS = [
  { d: 'M60 330C120 330 110 190 170 190H240C300 190 290 330 350 330', c: [350, 330], merged: true, n: 'kumo', l: [205, 160], t: tr('kumo, merged: secret replication in Secrets Manager.', 'kumo, принят: репликация секретов в Secrets Manager.') },
  { d: 'M290 330C360 330 340 90 410 90H450C520 90 500 330 570 330', c: [570, 330], merged: true, n: 'kumo', l: [430, 60], t: tr('kumo, merged: tag length is counted in characters, not bytes. Non-Latin tags were rejected before the limit.', 'kumo, принят: длина тегов считается в символах, а не в байтах. Теги не на латинице отклонялись раньше лимита.') },
  { d: 'M490 330C560 330 540 200 610 200H630', c: [646, 200], n: 'Cadence', l: [606, 160], t: tr('Cadence, in review: fuzz tests for the config store mappers. They catch a field lost in conversion.', 'Cadence, на ревью: фаззинг-тесты мапперов config store. Ловят поле, потерянное при конвертации.') },
  { d: 'M640 330C720 330 700 90 780 90H830', c: [848, 90], n: 'gVisor', l: [822, 58], t: tr('gVisor, in review: a test for the NIC ID recorded by a TCP bind, for IPv4 and IPv6.', 'gVisor, на ревью: тест на NIC ID, который запоминает TCP bind, для IPv4 и IPv6.') },
  { d: 'M780 330C850 330 830 220 900 220H925', c: [943, 220], n: 'NanoMDM', l: [896, 178], t: tr('NanoMDM, in review: PostgreSQL storage tests in CI and a fix for a test that failed on its second run.', 'NanoMDM, на ревью: тесты хранилища PostgreSQL в CI и починка теста, который падал при втором запуске.') },
]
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
  const group = { merged: [0, 1], open: [2, 3, 4] }
  $$('[data-b]', root).forEach((b) => { b.onclick = () => pick(group[b.dataset.b] || [+b.dataset.b], b.dataset.b) })
  gs.forEach((g, i) => { g.onclick = () => ($('[data-b="' + i + '"]', root) ? pick([i], String(i)) : pick(i < 2 ? group.merged : group.open, i < 2 ? 'merged' : 'open')) })
  if ($('[data-b="0"]', root)) pick([0], '0'); else pick(group.merged, 'merged')
}
