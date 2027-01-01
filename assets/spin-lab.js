// Lab 4: the page. The engine lets each atom go through the magnets; here are the settings, the picture, the graph and the
// equations to compare with. All shares come from counting atoms.
(() => {
  const { $, INK, plain, fixed, number, put, fill, sheet, stroke, area, dot, arrow, say, ticks, drag, axes } = LabKit, S = SpinEngine;
  const start = { exp: 'plate', slope: 1000, v: 550, oven: 0, read: 'mm', th: 0, mid: 90, there: 1, gate: 'up', N: 2, src: 'oven', ax: 'z', t: 0 };
  const s = { ...start }, still = matchMedia('(prefers-reduced-motion: reduce)'), RAD = Math.PI / 180, GOLD = INK.amber, TEAL = '#5fd0b8', GREY = '#8d939d', SEND = 1000, PLATE = 3000, STRIP = 0.15e-3, HIGH = 0.45e-3;       // STRIP: the middle of the plate, where the field is as strong as it gets
  const is = (...l) => l.includes(s.exp), cap = (v, a, b) => Math.min(b, Math.max(a, v)), square = x => x * x, UP = [0, 0, 1], RIGHT = [1, 0, 0];
  let show = { eq: false, balls: false, photon: false }, playing = false, dirty = true, raf = 0, last = 0, eqTimer = 0, seed = 1, sweep = 1000, queue = [], opened = new Set(), beat = 0;

  // ---------- Settings
  const KNOBS = { slope: { min: 0, max: 1600, step: 50, show: v => plain(v, 0) }, v: { min: 400, max: 900, step: 10, show: v => plain(v, 0) }, th: { min: 0, max: 180, step: 1, show: v => plain(v, 1) }, mid: { min: 0, max: 180, step: 1, show: v => plain(v, 1) }, N: { min: 1, max: 18, step: 1, show: v => plain(v, 0) } };
  function set(key, v) { const k = KNOBS[key]; if (k) { if (!Number.isFinite(v)) return refresh(); v = cap(v, k.min, k.max); if (key === 'N') v = Math.round(v); } if (s[key] !== v && key !== 'read') { s.t = 0; playing = false; } s[key] = v; refresh(); }
  const total = () => is('plate') ? PLATE : SEND, count = () => Math.round(total() * Math.expm1(5 * s.t / 100) / Math.expm1(5));                 // slowly at first, so that single atoms can be seen

  // ---------- The sources of experiment 4: how often, and which way the arrow points. A list of four numbers is a ket: up and down, each with its real and imaginary part
  const SOURCES = {
    oven: { name: 'the oven', list: null, r: [0, 0, 0], text: 'every direction, as chance has it' }, right: { name: 'ket right', list: [[1, RIGHT]], r: [1, 0, 0], text: 'always →' }, i: { name: 'the ket (1; i)/√2', list: [[1, [1, 0, 0, 1]]], r: [0, 1, 0], text: 'always (1; i)/√2' }, iron: { name: 'the list ¾ ↑, ¼ ↓', list: [[0.75, UP], [0.25, [0, 0, -1]]], r: [0, 0, 0.5], text: '¾ up, ¼ down' },
    1: { name: 'box 1', list: [[0.5, RIGHT], [0.5, UP]], r: [0.5, 0, 0.5], text: 'a list: ½ right, ½ up', sealed: true }, 2: { name: 'box 2', list: [[1, [0.6, 0, 0.8]]], r: [0.6, 0, 0.8], text: 'one ket, tilted by 37° from up to the right', sealed: true },
    3: { name: 'box 3', list: [[0.5, RIGHT], [0.25, UP], [0.25, [0, 0, -1]]], r: [0.5, 0, 0], text: 'a list: ½ right, ¼ up, ¼ down. That’s what Bob gets behind Eve', sealed: true }, 4: { name: 'box 4', list: [[1, [0, 0.6, -0.8]]], r: [0, 0.6, -0.8], text: 'one ket, more down than up, and towards y', sealed: true } };
  const source = () => SOURCES[s.src], AXES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, known = () => !source().sealed || opened.has(s.src);

  // ---------- The atoms of this run, kept as long as nothing changes
  const kept = new Map(), keep = (key, make) => { if (!kept.has(key)) { if (kept.size > 60) kept.clear(); kept.set(key, make()); } return kept.get(key); };
  const stops = (o = s) => o.exp === 'tilt' ? [{ n: S.tilt(o.th * RAD) }] : o.exp === 'three' ? [...(o.there ? [{ n: S.tilt(o.mid * RAD), then: o.gate }] : []), { n: UP }] : o.exp === 'many' ? Array.from({ length: o.N }, (_, j) => ({ n: S.tilt(Math.PI * (j + 1) / o.N), then: 'up' })) : [{ n: AXES[o.ax] }];
  const run = (o = s, k = seed) => o.exp === 'plate' ? keep(['p', o.slope, o.v, o.oven, k].join(), () => S.plate({ slope: o.slope, speed: o.v, oven: !!o.oven, n: PLATE, seed: k })) : keep([o.exp, o.th, o.mid, o.there, o.gate, o.N, o.src, o.ax, k].join(), () => S.row(o.exp === 'box' ? SOURCES[o.src].list : [[1, UP]], stops(o), { n: SEND, seed: k }));
  function tally(n = count(), o = s, k = seed) { // the atoms that have got to the screen, by their last answer
    const l = run(o, k), out = { n, up: 0, down: 0, passed: 0 }, far = stops(o).length; for (let i = 0; i < n; i++) { if (l.end[i] > 0) out.passed++; if (l.end[i] === far) l.says[i] > 0 ? out.up++ : out.down++; } return out;
  }
  const dots = { tilt: [], three: [], many: [], box: [] }, same = { tilt: d => d.th === s.th, three: d => d.mid === s.mid && d.gate === s.gate, many: d => d.N === s.N, box: d => d.src === s.src && d.ax === s.ax };
  function addDot(o = s, k = seed) {
    if (o.exp === 'plate' || o.exp === 'three' && !o.there) return; const c = tally(SEND, o, k), d = { ...c, th: o.th, mid: o.mid, gate: o.gate, N: o.N, src: o.src, ax: o.ax }, was = { tilt: x => x.th === o.th, three: x => x.mid === o.mid && x.gate === o.gate, many: x => x.N === o.N, box: x => x.src === o.src && x.ax === o.ax }[o.exp]; dots[o.exp] = dots[o.exp].filter(x => !was(x)); dots[o.exp].push(d);
  }
  // Experiment 4: the average along each axis, from the finished runs
  const average = ax => { const d = dots.box.find(x => x.src === s.src && x.ax === ax); return d ? (d.up - d.down) / d.n : null; }, all3 = () => ['x', 'y', 'z'].map(average), whole = () => all3().every(x => x !== null);
  function lines(n = count()) { // experiment 1: where the two lines are, in the middle of the plate
    const l = run(), o = { n: 0, up: 0, down: 0, nUp: 0, nDown: 0, near: 0, off: 0 }; let a = 0, b = 0; for (let i = 0; i < n; i++) { if (Math.abs(l.z[i]) > HIGH) o.off++; if (Math.abs(l.y[i]) > STRIP) continue; o.n++; a += Math.abs(l.z[i]); b += l.z[i] ** 2; if (Math.abs(l.z[i]) < 2e-5) o.near++; if (l.z[i] > 0) { o.up += l.z[i]; o.nUp++; } else { o.down += l.z[i]; o.nDown++; } } o.up /= o.nUp || 1; o.down /= o.nDown || 1; o.apart = o.up - o.down; a /= o.n || 1; o.two = s.oven ? o.near < 0.05 * o.n : a > 2.2 * Math.sqrt(Math.max(0, b / (o.n || 1) - a * a)); return o;
  }
  const split = () => lines().two;                                        // two lines, or one? Only the atoms decide

  // ---------- The equations of the lecture, for the sheet and the dashed curves
  const eqForce = () => S.G / 2 * S.MU * s.slope, time = () => S.LONG / s.v, eqPlace = () => eqForce() / S.SILVER * time() ** 2 / 2, eqShare = deg => Math.cos(deg * RAD / 2) ** 2;       // 18.1, 18.4
  const eqDown = (deg, gate) => { const c = eqShare(deg); return gate === 'join' ? 0 : gate === 'look' ? 2 * c * (1 - c) : c * (1 - c); }, eqMany = n => eqShare(180 / n) ** n;

  // ---------- Showing the settings, the readings and the note
  const press = (list, on) => { for (const b of document.querySelectorAll(list)) b.setAttribute('aria-pressed', on(b)); };
  const many = n => n.toLocaleString('en-US'), near = (a, b) => Math.abs(a - b) < 0.02, signed = (v, d = 2) => (v > 0 && Number(v.toFixed(d)) ? '+' : '') + fixed(v, d);
  const early = () => !count() && (is('plate', 'box') || !dots[s.exp].length) || is('plate') && !!s.oven;       // a prediction comes first, and then the curves
  function showSettings() {
    $('lab').dataset.exp = s.exp; for (const el of document.querySelectorAll('[data-in]')) el.hidden = !el.dataset.in.split(' ').includes(s.exp);
    for (const [k, q] of Object.entries(KNOBS)) { const bar = $(k + '-r'), input = $(k); bar.min = q.min; bar.max = q.max; bar.step = q.step; bar.value = s[k]; fill(bar); if (document.activeElement !== input) input.value = q.show(s[k]); }
    press('.shapes button', b => b.dataset.exp === s.exp); press('[data-oven]', b => +b.dataset.oven === s.oven); press('[data-read]', b => b.dataset.read === s.read); press('[data-th]', b => near(+b.dataset.th, s.th)); press('[data-mid]', b => near(+b.dataset.mid, s.mid)); press('[data-there]', b => +b.dataset.there === s.there); press('[data-gate]', b => b.dataset.gate === s.gate); press('[data-n]', b => +b.dataset.n === s.N); press('[data-src]', b => b.dataset.src === s.src); press('[data-ax]', b => b.dataset.ax === s.ax);     for (const b of document.querySelectorAll('[data-show]')) b.disabled = early(); if (early()) show = { eq: false, balls: false, photon: false };
    for (const b of document.querySelectorAll('[data-gate],[data-mid]')) b.disabled = !s.there; $('mid').disabled = $('mid-r').disabled = !s.there; $('v').disabled = $('v-r').disabled = !!s.oven;
    put($('go'), playing ? 'Pause' : s.t >= 100 ? 'Send new atoms' : 'Send the atoms'); $('space-note').setAttribute('aria-live', playing ? 'off' : 'polite');
    const bar = $('clock'); bar.value = s.t * 10; bar.style.setProperty('--from', '0%'); bar.style.setProperty('--at', s.t + '%'); put($('clock-out'), `${many(count())} ${count() === 1 ? 'atom' : 'atoms'}`);
    press('[data-show]', b => show[b.dataset.show]); $('many').hidden = is('plate'); put($('many'), is('tilt', 'three') ? 'At every tilt' : is('many') ? 'For each number' : 'Along all three axes'); $('many').disabled = queue.length > 0 || is('three') && !s.there; $('wipe').hidden = is('plate'); $('wipe').disabled = is('plate') || !dots[s.exp].length;
    $('unseal').hidden = !is('box') || !source().sealed; $('unseal').disabled = !whole() || opened.has(s.src); put($('unseal'), opened.has(s.src) ? 'The box is open' : 'Open the box');
  }
  function rows(list) { const html = list.map(([a, b, c = '']) => `<tr class="${c}"><th scope="row">${a}</th><td>${b}</td></tr>`).join(''), t = $('reads').tBodies[0]; if (t.dataset.now !== html) { t.dataset.now = html; t.innerHTML = html; } }
  const mm = v => fixed(v * 1e3, 3) + ' mm', strength = o => S.SILVER * o.apart / (time() ** 2 * s.slope) / S.MU;
  function readings() {
    const n = count(), swept = !n && !is('plate', 'box') && dots[s.exp].length > 12 && !queue.length && 'Each dot in the graph stands for 1,000 new atoms.';
    if (is('plate')) {
      const o = lines(), ok = o.n > 90 && o.two && !s.oven; rows([['Atoms sent', many(n)], ...(o.off ? [['Missed the plate', many(o.off)]] : []), ...(ok ? [['Upper line', '+' + mm(o.up), 'one'], ['Lower line', mm(o.down), 'two'], ['From line to line', mm(o.apart), 'fit'], ...(s.read === 'mu' ? [['Strength of one magnet', fixed(strength(o), 2) + ' μ<sub>B</sub>', 'fit']] : [])] : n > 300 && s.slope ? [['Counted, away from both ends', many(o.n)], ['Of these, moved less than 0.02 mm', many(o.near), 'zero']] : [])]);
      put($('space-note'), !n ? 'The oven is shut. Each atom will leave one dot on the plate.' : n < 300 ? `${n === 1 ? 'One atom, one dot' : n + ' atoms, ' + n + ' dots'}.` : !s.slope ? 'The field is the same everywhere. It pulls at both ends of each magnet alike, so nothing moves.' : s.oven ? `Slow atoms stay in the magnet for longer and get further. So the lines are wide${s.t < 100 ? '' : o.two ? ', but the middle stays almost empty' : ', and they run into each other'}.` : !o.two ? 'The pull is weak, or the atoms are fast. So the two lines still lie on top of each other.' : ok && s.read === 'mu' ? `From the distance of the two lines: each atom is a magnet of ${fixed(strength(o), 2)} μB.` : 'Two lines, and nothing in between. At the left and right ends, the field is weaker, so the lines come closer together.');
    } else if (is('tilt')) {
      const c = tally(); rows([['Atoms sent, all of them ↑', many(n)], ...(n ? [['Along the magnet', many(c.up), 'one'], ['The other way', many(c.down), 'two'], ['Share along the magnet', fixed(100 * c.up / n, 1) + '%', 'fit'], ['Average of all answers', signed((c.up - c.down) / n), 'fit']] : [])]);
      put($('space-note'), swept || (!n ? `The first magnet has kept only ↑. The second one is ${s.th ? `tilted by ${plain(s.th, 0)}°` : 'upright, too'}.` : n < 12 ? `${n === 1 ? 'One atom has' : n + ' atoms have'} answered. It’s always one spot or the other.` : c.down && c.up ? 'Each atom lands in one of two spots, and nobody lands in between.' : `All of them land in the same spot.`));
    } else if (is('three')) {
      const c = tally(); rows([['Atoms sent, all of them ↑', many(n)], ...(n ? [...(s.there && s.gate !== 'join' ? [['Behind the middle magnet', many(c.passed)]] : []), ['Say ↑ at the end', many(c.up), 'one'], ['Say ↓ at the end', many(c.down), 'two'], ['Share that ends with ↓', fixed(100 * c.down / n, 1) + '%', 'fit']] : [])]);
      const way = s.mid === 90 ? { up: '→', down: '←' } : { up: 'along its axis', down: 'the other way' }; put($('space-note'), swept || (!s.there ? 'Nothing stands in the middle now. The last magnet asks the same question as the first one.' : { up: `The middle magnet lets only those go on that say ${way.up}.`, down: `The middle magnet lets only those go on that say ${way.down}.`, look: 'Both beams go on. But a detector notes the way of each atom.', join: 'Both beams go on and come back together. Nobody looks which way an atom took.' }[s.gate]));
    } else if (is('many')) {
      const c = tally(); rows([['Each magnet tilts further by', plain(180 / s.N, 1) + '°'], ['Atoms sent, all of them ↑', many(n)], ...(n ? [['Get through the first magnet', many(c.passed)], ['Arrive, and say ↓', many(c.up), 'fit'], ['Share that arrives', fixed(100 * c.up / n, 1) + '%', 'fit']] : [])]);
      put($('space-note'), swept || (s.N === 1 ? 'One magnet, upside down. It keeps only ↓.' : `${s.N} magnets. Each one keeps only the atoms along its axis.`));
    } else {
      const a = all3(), c = tally(), now = n ? (c.up - c.down) / n : null, v = ax => ax === s.ax && s.t < 100 && n ? now : average(ax), cell = ax => v(ax) === null ? 'not asked yet' : signed(v(ax));
      rows([['Atoms from ' + source().name.replace('the ket ', ''), many(n)], ['Average along x', cell('x')], ['Average along y', cell('y')], ['Average along z', cell('z')], ['Length of the arrow', whole() ? fixed(Math.hypot(...a), 2) : 'ask all three', 'fit']]);
      put($('space-note'), opened.has(s.src) ? `In ${source().name}: ${source().text}.` : !n ? `${s.ax === 'y' ? 'To ask along y, the atoms fly along −x. Then y is on the right.' : `The magnet stands along ${s.ax}.`} ${source().sealed ? 'Nobody tells you what’s in this box.' : `The atoms come from ${source().name}.`}` : c.up === 0 || c.down === 0 ? 'All of them say the same. So you’ve found the direction of a ket.' : 'Some say +1, and some say −1. The average is one side of the arrow.');
    }
  }

  // ---------- Pieces of the pictures
  const frame = () => { const p = sheet('space'); return p && { ...p, small: p.w < 440, size: p.w < 440 ? 13 : 15 }; };
  const spin = (g, x, y, long, [a, , c], color = INK.white) => { const l = Math.hypot(a, c); if (l < 0.05) { dot(g, x, y, 3.4, color); return; } arrow(g, [x - long / 2 * a / l, y + long / 2 * c / l], [x + long / 2 * a / l, y - long / 2 * c / l], color, 2.8, 9); };
  function dial(g, x, y, r, n, { on = true, name } = {}) { // one magnet, seen along the beam. The gold arrow is its axis
    g.globalAlpha = on ? 1 : 0.35; g.fillStyle = '#3a3e47'; g.strokeStyle = GREY; g.lineWidth = r > 12 ? 1.6 : 1; g.setLineDash(on ? [] : [4, 4]); g.beginPath(); g.roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.28); if (on) g.fill(); g.stroke(); g.setLineDash([]);
    if (on) { const l = Math.hypot(n[0], n[2]); if (l < 0.05) arrow(g, [x - r * 0.68 * n[1], y], [x + r * 0.68 * n[1], y], GOLD, r > 12 ? 3 : 1.8, r * 0.55); else arrow(g, [x - r * 0.68 * n[0], y + r * 0.68 * n[2]], [x + r * 0.68 * n[0], y - r * 0.68 * n[2]], GOLD, r > 12 ? 3 : 1.8, r * 0.55); }
    g.globalAlpha = 1; if (name) say(g, name, x, y + r + 17, { size: 13, align: 'center', color: INK.soft });
  }
  const beam = (g, points, share, color) => { if (share <= 0) return; stroke(g, color, 1.2 + 5 * share, points); };
  const stop = (g, x, y, h = 9) => { g.fillStyle = GREY; g.fillRect(x - 2.5, y - h, 5, 2 * h); };
  function screen(g, cx, cy, R, n, name) { // the screen behind the last magnet, seen along the beam. Each atom leaves a dot
    g.fillStyle = '#0e0f11'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R); stroke(g, '#777b85', 1.4, [[cx - R, cy - R], [cx + R, cy - R], [cx + R, cy + R], [cx - R, cy + R], [cx - R, cy - R]]);
    const u = n[0] + n[1], w = n[2], far = stops().length, l = run(), c = count(), D = 0.62 * R; stroke(g, 'rgba(255,179,71,.45)', 1.4, [[cx - 0.95 * R * u, cy + 0.95 * R * w], [cx + 0.95 * R * u, cy - 0.95 * R * w]], [3, 4]);
    const r = 1.1 + 1.3 / (1 + c / 150); for (let i = 0; i < c; i++) { if (l.end[i] !== far) continue; const d = D * l.place[i], e = l.side[i] * 0.075 * R + (l.place[i] - Math.sign(l.place[i])) * 0; g.globalAlpha = 0.8; dot(g, cx + d * u - e * w, cy - d * w - e * u, r, l.says[i] > 0 ? INK.blue : INK.violet); } g.globalAlpha = 1;
    if (name) say(g, name, cx, cy + R + 17, { size: 13, align: 'center', color: INK.soft });
  }
  const flying = (g, points, color = INK.white) => { // while atoms are on their way: dots that run along a path
    if (!playing || still.matches) return; const long = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])), all = long.reduce((a, b) => a + b, 0); for (let d = (beat * 260) % 46; d < all; d += 46) { let i = 0, x = d; while (x > long[i]) x -= long[i++]; const f = x / long[i], [a, b] = [points[i], points[i + 1]]; dot(g, a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), 2.3, color); }
  };
  const ovenBox = (g, x, y, r, text = 'oven') => { g.fillStyle = '#5f4630'; g.beginPath(); g.roundRect(x - r, y - r, 2 * r, 2 * r, 5); g.fill(); dot(g, x, y, r * 0.5, GOLD); dot(g, x, y, r * 0.25, '#fff3d8'); say(g, text, Math.max(x, 16), y + r + 17, { size: 13, align: 'center', color: INK.soft }); };

  // ---------- Experiment 1: the plate of 1922. On the left from the side, on the right the plate itself
  function drawPlate({ g, w, h, small, size }) {
    const cut = w * (small ? 0.5 : 0.54), y = h * 0.47, n = count(), x0 = 24, a = cut * 0.36, b = cut * 0.84, end = cut * 0.94, now = lines(n), two = n && now.two, bend = v => Math.min(h * 0.2, h * 0.11 * Math.abs(v) / 0.105e-3);
    ovenBox(g, x0, y, small ? 13 : 17); stop(g, cut * 0.26, y - 16, 12); stop(g, cut * 0.26, y + 16, 12);
    const ph = h * 0.15, gap = h * 0.25; area(g, '#4a505c', [[a, y - gap - ph], [b, y - gap - ph], [b, y - gap], [a, y - gap]]); area(g, '#4a505c', [[a, y + gap], [b, y + gap], [b, y + gap + ph], [a, y + gap + ph]]); area(g, '#737b8a', [[a, y - gap], [b, y - gap], [b, y - gap + 6], [a, y - gap + 6]]);
    if (!small) { say(g, 'pole with a sharp edge', (a + b) / 2, y - gap - ph / 2 + 5, { size: 13, align: 'center', color: INK.soft }); say(g, 'flat pole', (a + b) / 2, y + gap + ph / 2 + 5, { size: 13, align: 'center', color: INK.soft }); }
    const on = s.slope / 2000; g.globalAlpha = 0.25 + 0.75 * on; for (let j = 0; j < 7 && on; j++) { const x = a + (b - a) * (j + 0.5) / 7; for (let k = 0; k < 5; k++) { const f = k / 4, r = 2.4 - 1.5 * f; dot(g, x, y - gap + 14 + (2 * gap - 24) * f, r, GOLD); } } g.globalAlpha = 1;
    const way = d => { const l = [[x0 + 18, y], [a, y]]; for (let j = 1; j <= 12; j++) l.push([a + (b - a) * j / 12, y - d * (j / 12) ** 2]); const k = (b - a) / 2; l.push([end, y - d - d * (end - b) / k]); return l; }; const straight = [[x0 + 18, y], [n ? end : a, y]];
    if (two) { for (const [k, m, v, color] of [[1, now.nUp, now.up, INK.blue], [-1, now.nDown, now.down, INK.violet]]) if (m) { const l = way(k * bend(v)); stroke(g, color, 2.4, l); flying(g, l); } } else { stroke(g, n ? INK.white : 'rgba(244,244,244,.4)', 2, straight, n ? [] : [4, 5]); flying(g, straight); } stroke(g, '#c9ccd3', 4, [[end, y - h * 0.3], [end, y + h * 0.3]]); say(g, small ? '3.5 cm' : 'magnet, 3.5 cm long', (a + b) / 2, h - 5, { size: 13, align: 'center', color: INK.soft });
    // the plate, turned towards us
    const px = cut + 12, pw = w - px - 2, ph2 = h - 28, k = Math.min(pw / 0.96e-3, ph2 / 0.9e-3), cx = px + pw / 2, cy = 4 + ph2 / 2, W = 0.48e-3 * k, H = 0.45e-3 * k, l = run();
    g.save(); g.fillStyle = '#d9d6cc'; g.beginPath(); g.roundRect(cx - W, cy - H, 2 * W, 2 * H, 6); g.fill(); g.clip(); const r = 1 + 1 / (1 + n / 200); g.fillStyle = '#23252a'; g.globalAlpha = 0.75; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(cx + l.y[i] * k, cy - l.z[i] * k, r, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore();
    const e = 0.1e-3 * k, by = cy + H - 12; stroke(g, '#23252a', 2, [[cx - W + 12, by], [cx - W + 12 + 2 * e, by]]); say(g, '0.2 mm', cx - W + 12, by - 6, { size: 13, color: '#23252a', weight: 700 }); say(g, 'the plate', cx, Math.min(h - 5, cy + H + 18), { size: 13, align: 'center', color: INK.soft });
  }
  // ---------- Experiments 2 and 3: magnets in a row, and the screen behind the last one
  function drawRow({ g, w, h, small, size }) {
    const R = Math.min((h - 46) / 2, w * (small ? 0.15 : 0.19)), cx = w - R - 3, cy = h / 2 - 8, n = count(), c = n ? tally() : null, list = [{ n: UP, name: '1' }, ...(is('tilt') ? [{ n: stops()[0].n, name: '2' }] : [{ n: S.tilt(s.mid * RAD), name: '2', gone: !s.there }, { n: UP, name: '3' }])];
    const r = small ? 17 : 25, x1 = small ? 62 : 104, x2 = cx - R - (small ? 30 : 54), X = j => x1 + (x2 - x1) * j / (list.length - 1), off = small ? 15 : 24, f = v => c ? v / n : 0, lead = [[small ? 26 : 40, cy], [X(0) - r, cy]];
    ovenBox(g, small ? 13 : 20, cy, small ? 11 : 16); stroke(g, INK.white, 2, lead); flying(g, lead);
    const after = (x, to, up, down, { upOn = true, downOn = true, join, note } = {}) => { // the two beams behind a magnet
      const a = x + r, m = a + (to - a) * 0.45, p = [[a, cy], [m, cy - off], ...(upOn ? [[to, join || upOn === 'in' ? cy : cy - off]] : [])], q = [[a, cy], [m, cy + off], ...(downOn ? [[to, join || downOn === 'in' ? cy : cy + off]] : [])];
      beam(g, p, up, INK.blue); beam(g, q, down, INK.violet); if (!upOn) stop(g, m, cy - off); if (!downOn) stop(g, m, cy + off); if (upOn && up) flying(g, p); if (downOn && down) flying(g, q); if (note) for (const y of [cy - off, cy + off]) { g.fillStyle = INK.orange; g.beginPath(); g.roundRect(m - 5, y - 5, 10, 10, 2); g.fill(); dot(g, m, y, 2.2, INK.back); }
    };
    after(X(0), X(1) - r, 0.5, 0.5, { upOn: 'in', downOn: false }); spin(g, X(0) + r + (X(1) - X(0) - 2 * r) * 0.72, cy - off - (small ? 8 : 14), small ? 18 : 26, UP);
    if (is('tilt')) { if (c) after(X(1), cx - R, f(c.up), f(c.down)); }
    else {
      if (!s.there) { stroke(g, INK.white, 3, [[X(1) - r, cy], [X(2) - r, cy]]); flying(g, [[X(1) - r, cy], [X(2) - r, cy]]); }
      else { const l = run(), one = S.pointing(UP); let along = 0; for (let i = 0; i < n; i++) if (l.first[i] > 0) along++; const a = n && s.gate !== 'join' ? along / n : S.share(one, S.tilt(s.mid * RAD)); after(X(1), X(2) - r, a, 1 - a, { upOn: s.gate === 'down' ? false : 'in', downOn: s.gate === 'up' ? false : 'in', note: s.gate === 'look' }); }
      if (c) after(X(2), cx - R, f(c.up), f(c.down));
    }
    list.forEach((m, j) => dial(g, X(j), cy, r, m.n, { on: !m.gone, name: m.gone ? 'out' : small ? m.name : ['first', is('tilt') ? 'second' : 'middle', 'last'][j] }));
    screen(g, cx, cy, R, stops().at(-1).n, small ? 'screen' : 'the screen');
    if (c) { const m = stops().at(-1).n, t = (k, text, color) => say(g, text, cx + k * 0.62 * R * m[0], cy - k * 0.62 * R * m[2] - (R * (0.07 + 0.16 * Math.abs(m[0])) + 5), { size: small ? 14 : 17, weight: 850, align: 'center', color, halo: true }); t(1, many(c.up), INK.blue); t(-1, many(c.down), INK.violet); }
  }
  function drawMany({ g, w, h, small, size }) {
    const R = Math.min((h - 46) / 2, w * (small ? 0.14 : 0.17)), cx = w - R - 3, n = count(), c = n ? tally() : null, l = run(), x0 = small ? 34 : 54, x1 = cx - R - (small ? 12 : 26), per = small && s.N > 9 ? Math.ceil(s.N / 2) : s.N, step = (x1 - x0) / per, r = Math.min(small ? 15 : 24, step * 0.4), rowsN = Math.ceil(s.N / per), Y = j => rowsN === 1 ? h / 2 - 8 : h * (j < per ? 0.3 : 0.64), X = j => x0 + step * (j % per + 0.5), left = new Float64Array(s.N + 1);
    for (let i = 0; i < n; i++) for (let j = 0; j <= Math.min(l.end[i], s.N); j++) left[j]++;
    ovenBox(g, small ? 13 : 20, Y(0), small ? 11 : 16, '↑'); let at = [small ? 24 : 36, Y(0)];
    for (let j = 0; j <= s.N; j++) { const to = j < s.N ? [X(j), Y(j)] : [cx - R, h / 2 - 8], path = at[1] === to[1] ? [at, to] : [at, [at[0] + step * 0.5, at[1]], [at[0] + step * 0.5, (at[1] + to[1]) / 2], [to[0] - step * 0.5, (at[1] + to[1]) / 2], [to[0] - step * 0.5, to[1]], to]; if (n ? left[j] : !j) { beam(g, path, n ? left[j] / n : 0.8, INK.blue); flying(g, path); } at = to; }
    for (let j = 0; j < s.N; j++) dial(g, X(j), Y(j), r, S.tilt(Math.PI * (j + 1) / s.N)); screen(g, cx, h / 2 - 8, R, [0, 0, -1], small ? 'screen' : 'the screen'); if (c) say(g, many(c.up), cx, h / 2 - 8 - 0.1 * R, { size: small ? 16 : 20, weight: 850, align: 'center', color: INK.blue, halo: true });
  }
  // ---------- Experiment 4: a source, one magnet, and the arrow in its ball
  function drawBox({ g, w, h, small, size }) {
    const R = Math.min((h - 46) / 2, w * (small ? 0.14 : 0.135)), cy = h / 2 - 8, bx = small ? 20 : 30, r = small ? 16 : 24, m = w * (small ? 0.235 : 0.22), cx = w * (small ? 0.5 : 0.475), n = count(), c = n ? tally() : null, sealed = source().sealed, B = Math.min((h - 50) / 2, w * (small ? 0.15 : 0.165)), ox = w - B - (small ? 12 : 22);
    if (s.src === 'oven') ovenBox(g, bx, cy, small ? 14 : 20); else { const q = small ? 16 : 24; g.fillStyle = sealed ? '#4b4e57' : '#2f3a45'; g.beginPath(); g.roundRect(bx - q, cy - q, 2 * q, 2 * q, 5); g.fill(); g.strokeStyle = GREY; g.lineWidth = 1.6; g.stroke(); if (sealed) say(g, s.src, bx, cy + 7, { size: 20, weight: 850, align: 'center' }); else if (s.src === 'right') spin(g, bx, cy, q, RIGHT); else if (s.src === 'iron') { spin(g, bx - q * 0.4, cy, q * 1.3, UP); spin(g, bx + q * 0.45, cy, q * 0.6, [0, 0, -1]); } else say(g, '(1; i)', bx, cy + 5, { size: 13, weight: 800, align: 'center' }); say(g, sealed ? opened.has(s.src) ? 'open' : 'sealed' : s.src === 'iron' ? '¾ ↑, ¼ ↓' : 'source', bx, cy + q + 17, { size: 13, align: 'center', color: INK.soft }); }
    const lead = [[bx + (small ? 16 : 24), cy], [m - r, cy]]; stroke(g, INK.white, 2, lead); flying(g, lead); if (c) { const a = m + r, to = cx - R, k = a + (to - a) * 0.55, d = small ? 12 : 20; beam(g, [[a, cy], [k, cy - d], [to, cy - d]], c.up / n, INK.blue); beam(g, [[a, cy], [k, cy + d], [to, cy + d]], c.down / n, INK.violet); }
    dial(g, m, cy, r, AXES[s.ax], { name: 'along ' + s.ax }); screen(g, cx, cy, R, AXES[s.ax], small ? 'screen' : 'the screen'); if (c) { const v = AXES[s.ax], t = (k, text, color) => say(g, text, cx + k * 0.6 * R * (v[0] + v[1]), cy - k * 0.6 * R * v[2] - (R * (0.07 + 0.16 * (1 - v[2])) + 5), { size: small ? 13 : 16, weight: 850, align: 'center', color, halo: true }); t(1, many(c.up), INK.blue); t(-1, many(c.down), INK.violet); }
    // the ball: x to the right, z up, and y away from us, drawn to the upper right
    const at = ([a, b, d]) => [ox + B * (a * 0.94 + b * 0.36), cy - B * (d * 0.96 + b * 0.27)], ring = f => { const l = []; for (let j = 0; j <= 48; j++) l.push(at(f(j / 48 * 2 * Math.PI))); return l; }; g.strokeStyle = '#777b85'; g.lineWidth = 1.5; g.beginPath(); g.arc(ox, cy, B, 0, 7); g.stroke(); stroke(g, '#50545d', 1.1, ring(t => [Math.cos(t), Math.sin(t), 0]));
    for (const [v, name] of [[[1, 0, 0], 'x'], [[0, 1, 0], 'y'], [[0, 0, 1], 'z']]) { const p = at(v), q = at(v.map(x => -x)); stroke(g, '#62666f', 1, [q, p], [3, 4]); const e = at(v.map(x => x * 1.16)); say(g, name, e[0] + (name === 'y' ? 5 : 0), e[1] + 5, { size: 14, align: 'center', color: s.ax === name ? GOLD : INK.soft, weight: 750 }); }
    const a = all3(), have = a.some(x => x !== null), p = at(a.map(x => x ?? 0)); for (const [j, ax] of ['x', 'y', 'z'].entries()) if (a[j] !== null) { const v = [0, 0, 0]; v[j] = a[j]; stroke(g, TEAL, 4, [[ox, cy], at(v)]); } if (whole()) { if (Math.hypot(...a) > 0.12) arrow(g, [ox, cy], p, INK.white, 3.4, 12); else dot(g, ox, cy, 5, INK.white); } else if (!have) dot(g, ox, cy, 3, INK.soft); say(g, 'the arrow r', ox, cy + B + 17 + (small ? 0 : 2), { size: 13, align: 'center', color: INK.soft });
  }

  // ---------- The graphs
  const mark = (g, x, y) => { g.strokeStyle = TEAL; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.stroke(); }, line = (q, f, a, b, color, dash, n = 240, width = 2) => { const l = []; for (let j = 0; j <= n; j++) { const x = a + (b - a) * j / n; l.push([q.X(x), q.Y(f(x))]); } stroke(q.g, color, width, l, dash); };
  const GATES = { up: INK.blue, down: INK.violet, look: INK.orange, join: '#7fe0ca' };
  function drawCurve() {
    const p = sheet('curve'); if (!p) return; const { g } = p, n = count();
    if (is('plate')) {
      const l = run(), bins = new Float64Array(90); let all = 0; for (let i = 0; i < n; i++) if (Math.abs(l.y[i]) < STRIP) { const j = Math.floor(l.z[i] * 1e5 + 45); if (j >= 0 && j < 90) bins[j]++; all++; }
      const top = Math.max(12, 1.15 * Math.max(...bins)), q = axes(p, [-0.45, 0.45], [0, top], { xs: p.small ? [-0.4, -0.2, 0, 0.2, 0.4] : ticks(-0.4, 0.4, 8), ys: ticks(0, top, 3), xname: '', yname: 'atoms in each 0.01 mm, for each height in mm' }), wide = (q.x1 - q.x0) / 90, two = split(); for (let j = 0; j < 90; j++) if (bins[j]) { g.fillStyle = j >= 45 ? INK.blue : INK.violet; if (!two) g.fillStyle = 'rgba(244,244,244,.7)'; g.fillRect(q.x0 + j * wide, q.Y(bins[j]), Math.max(1, wide - 0.7), q.y0 - q.Y(bins[j])); }
      if (show.balls && s.slope && !s.oven) { const D = eqPlace() * 1e3, v = all * 0.01 / (2 * D); stroke(g, INK.soft, 2, [[q.X(-D), q.y0], [q.X(-D), q.Y(Math.min(top, v))], [q.X(D), q.Y(Math.min(top, v))], [q.X(D), q.y0]], [2, 4]); } if (show.eq && s.slope && !s.oven) for (const k of [-1, 1]) stroke(g, INK.orange, 2, [[q.X(k * eqPlace() * 1e3), q.y0], [q.X(k * eqPlace() * 1e3), q.y1 - 4]], [6, 5]);
    } else if (is('tilt')) {
      const q = axes(p, [0, 180], [0, 1.06], { xs: [0, 30, 60, 90, 120, 150, 180], ys: [0, 0.25, 0.5, 0.75, 1], xname: '', yname: 'share along the magnet, for each tilt in degrees', yshow: v => ({ 0.25: '¼', 0.5: '½', 0.75: '¾' })[v] || plain(v) }); if (show.photon) line(q, x => Math.cos(x * RAD) ** 2, 0, 180, INK.soft, [2, 4]); for (const d of dots.tilt) dot(g, q.X(d.th), q.Y(d.up / d.n), 4, INK.white); if (show.eq) line(q, eqShare, 0, 180, INK.orange, [6, 5]); if (n) mark(g, q.X(s.th), q.Y(tally().up / n)); else stroke(g, 'rgba(255,179,71,.5)', 1.6, [[q.X(s.th), q.y0], [q.X(s.th), q.y1]]);
    } else if (is('three')) {
      const q = axes(p, [0, 180], [0, 0.56], { xs: [0, 30, 60, 90, 120, 150, 180], ys: [0, 0.25, 0.5], xname: '', yname: 'share that ends with ↓, for each tilt in degrees', yshow: v => ({ 0.25: '¼', 0.5: '½' })[v] || plain(v) }); for (const d of dots.three) dot(g, q.X(d.mid), q.Y(d.down / d.n), 4, GATES[d.gate]); if (show.eq) line(q, x => s.there ? eqDown(x, s.gate) : 0, 0, 180, INK.orange, [6, 5]); if (n) mark(g, q.X(s.there ? s.mid : 0), q.Y(tally().down / n)); else if (s.there) stroke(g, 'rgba(255,179,71,.5)', 1.6, [[q.X(s.mid), q.y0], [q.X(s.mid), q.y1]]);
    } else if (is('many')) {
      const q = axes(p, [0, 18.6], [0, 1.06], { xs: p.small ? [1, 5, 10, 15, 18] : [1, 2, 4, 6, 8, 10, 12, 14, 16, 18], ys: [0, 0.25, 0.5, 0.75, 1], xname: '', yname: 'share that arrives, for each number of magnets', yshow: v => ({ 0.25: '¼', 0.5: '½', 0.75: '¾' })[v] || plain(v) }); for (const d of dots.many) dot(g, q.X(d.N), q.Y(d.up / d.n), 4, INK.white); if (show.eq) { const l = []; for (let k = 1; k <= 18; k++) l.push([q.X(k), q.Y(eqMany(k))]); stroke(g, INK.orange, 2, l, [6, 5]); } if (n) mark(g, q.X(s.N), q.Y(tally().up / n));
    } else {
      const names = ['along x', 'along y', 'along z', 'its length'], q = axes(p, [0, 4], [-1.08, 1.08], { xs: [], ys: [-1, -0.5, 0, 0.5, 1], xname: '', yname: 'average of 1,000 answers', yshow: v => signed(v, Math.abs(v) === 0.5 ? 1 : 0) }), a = [...all3(), whole() ? Math.hypot(...all3()) : null];
      a.forEach((v, j) => { const x = q.X(j + 0.5), wide = Math.min(56, (q.x1 - q.x0) / 7); say(g, names[j], x, p.h - 6, { size: 13, align: 'center', color: j < 3 && 'xyz'[j] === s.ax ? GOLD : INK.soft }); if (v === null) return; g.fillStyle = j < 3 ? TEAL : INK.white; g.fillRect(x - wide / 2, Math.min(q.Y(0), q.Y(v)), wide, Math.max(2, Math.abs(q.Y(v) - q.Y(0)))); const e = Math.sqrt(Math.max(0.0004, 1 - v * v) / SEND); stroke(g, '#191a1d', 3.4, [[x, q.Y(v - e)], [x, q.Y(v + e)]]); stroke(g, GOLD, 1.8, [[x, q.Y(v - e)], [x, q.Y(v + e)]]); });
    }
  }

  // ---------- The white sheet
  const B = a => `\\textcolor{#1c5fae}{${a}}`, P = a => `\\textcolor{#6a3fc4}{${a}}`, F = a => `\\textcolor{#8a4f00}{${a}}`, T = (v, d = 2) => plain(v, d).replace('−', '-');
  function equations() {
    const out = [], add = (name, num, star, ...l) => out.push({ name, num, star, lines: l }), n = count(), c = is('plate') ? null : tally();
    const text = (v, d, u) => fixed(v, d) + u, line = (code, value, got, how, { d = 2, u = '', slack = 0.006, wait = 'send the atoms' } = {}) => ({ code, res: got === null ? '?' : text(value, d, u), got: got === null ? null : text(got, d, u), wait, ok: got !== null && (Math.abs(got - value) <= slack || fixed(got, d) === fixed(value, d)), how });
    const chance = (code, p, k, how, of = n) => { const e = 2.6 * Math.sqrt(p * (1 - p) * of) + 0.9; return { code, res: of ? fixed(100 * p, 1) + '%' : '?', got: of ? fixed(100 * k / of, 1) + '%' : null, wait: 'send the atoms', ok: of > 0 && Math.abs(k - p * of) <= e, how: how || (of && p > 0.002 && p < 0.998 ? `chance scatters it by about ±${fixed(100 * Math.sqrt(p * (1 - p) / of), 1)}%` : '') }; };
    let said = 'The left number comes from the equation, and the one on black from the lab.', small;
    if (is('plate')) {
      const o = lines(), ok = o.n > 90 && o.two && !s.oven, wait = s.oven ? 'many speeds' : o.n > 90 && !o.two ? 'one line only' : 'send the atoms', e = 2.6 * 9e-6 / Math.sqrt(Math.max(1, o.nUp)) + 0.004 * eqPlace(), v = s.oven ? null : 1; if (ok) { o.force = S.SILVER * o.apart / time() ** 2; }
      add('The pull on one atom', '18.1', false, line(`F_z=\\mu_z\\,\\frac{d${F('B_z')}}{dz}`, eqForce() * 1e21, ok ? o.force * 1e21 : null, 'for ↑. The lab: from the distance of the two lines', { u: ' × 10⁻²¹ N', slack: 1.5 * e / eqPlace() * eqForce() * 1e21 + 0.006, wait }));
      add('How far up it gets', 'from 18.1', false, line('z=\\frac12\\,\\frac{F_z}{m}\\,t^2', eqPlace() * 1e3, ok ? o.up * 1e3 : null, v ? `t = ${fixed(time() * 1e6, 0)} μs in the magnet, and m = 1.79 × 10⁻²⁵ kg` : 't is different for each atom', { d: 3, u: ' mm', slack: e * 1e3 + 0.0006, wait }));
      if (s.read === 'mu' && o.n > 90) add('The magnet of a spin', '18.1', false, line('|\\mu_z|=\\frac{g\\mu_B}{2}', S.G / 2, ok ? strength(o) : null, 'the lab: (18.1) backwards. Measured: g = 2.0023', { u: ' μB', slack: 0.03, wait }));
      small = 'The field points down, and it’s stronger above. So for ↑, μ along z and the slope are both negative, and the pull goes up. The slider shows the size of the slope. (18.1) is equation 1 of lecture 18.';
    } else if (is('tilt')) {
      add('How many go along the magnet?', '18.4', true, chance(n ? 'P=\\cos^2\\frac{\\theta}{2}' : 'P=|\\langle n_+|\\!\\uparrow\\rangle|^2', eqShare(s.th), c.up)); const e = 2.6 * 2 * Math.sqrt(eqShare(s.th) * (1 - eqShare(s.th)) / (n || 1)) + 0.006;
      add('The average of all answers', '18.5', false, line(n ? '\\langle\\sigma_n\\rangle=\\cos\\theta' : '\\langle\\sigma_n\\rangle=\\langle\\uparrow\\!|\\,\\mathbf n\\cdot\\boldsymbol\\sigma\\,|\\!\\uparrow\\rangle', Math.cos(s.th * RAD), n ? (c.up - c.down) / n : null, n ? 'the shadow of the arrow on the axis of the magnet' : '', { slack: e }));
      const l = run(); let a = 0; for (let i = 0; i < n; i++) a += Math.abs(l.place[i]); const sn = T(Math.sin(s.th * RAD)), cs = T(Math.cos(s.th * RAD)), table = `\\mathbf n\\cdot\\boldsymbol\\sigma=\\begin{pmatrix}${cs}&${sn}\\\\${sn}&${T(-Math.cos(s.th * RAD))}\\end{pmatrix}`;
      add(n ? 'Two answers, for every tilt' : 'What this magnet asks', '18.2', false, n ? { code: '(\\mathbf n\\cdot\\boldsymbol\\sigma)^2=1', res: '±1', got: '±' + fixed(a / n, 2), ok: Math.abs(a / n - 1) < 0.2 / Math.sqrt(n) + 0.005, how: 'the lab: how far out the spots are. Upright, it’s 1' } : { code: table, res: '', got: '', how: '' });
      small = '★ the one to remember. (18.4) is equation 4 of lecture 18. θ is the angle between the arrow and the magnet.';
    } else if (is('three')) {
      const C = B('\\cos^2\\frac\\theta2'), D = P('\\sin^2\\frac\\theta2'), p = s.there ? eqDown(s.mid, s.gate) : 0;
      if (!s.there) add('The same question again', '18.4', true, chance('P(\\downarrow)=|\\langle\\downarrow|\\uparrow\\rangle|^2', 0, c.down, n ? 'up and down exclude each other' : ''));
      else if (s.gate === 'join') add(n ? 'Add, then square' : 'Down at the end', '18.2', false, chance(`\\left|${B('\\langle\\downarrow\\!|n_+\\rangle\\langle n_+|\\!\\uparrow\\rangle')}+${P('\\langle\\downarrow\\!|n_-\\rangle\\langle n_-|\\!\\uparrow\\rangle')}\\right|^2`, 0, c.down, n ? 'the two filters add up to 1, so only ⟨↓|↑⟩ is left, and that’s zero' : ''));
      else if (s.gate === 'look') add(n ? 'Square, then add' : 'Down at the end', '18.4', true, chance(n ? `P(\\downarrow)=${C}\\,${D}+${D}\\,${C}` : 'P(\\downarrow)=\\;?', p, c.down));
      else { add('Through the middle magnet', '18.4', true, chance(n ? `P=${s.gate === 'up' ? C : D}` : `P=|\\langle n_${s.gate === 'up' ? '+' : '-'}|\\!\\uparrow\\rangle|^2`, s.gate === 'up' ? eqShare(s.mid) : 1 - eqShare(s.mid), c.passed)); add('And then say ↓', '18.4, twice', false, chance(n ? `P(\\downarrow)=${s.gate === 'up' ? C + '\\,' + D : D + '\\,' + C}` : 'P(\\downarrow)=\\;?', p, c.down)); }
      small = `${s.there && s.gate === 'join' ? '(18.2) has the two filters of a magnet, one for each answer.' : '★ the one to remember: (18.4) is equation 4 of lecture 18.'} θ is the tilt of the middle magnet. Blue: along its axis. Violet: the other way.`;
    } else if (is('many')) {
      add('One magnet', '18.4', true, chance(n ? `P=\\cos^2\\frac{180°}{2\\cdot${s.N}}` : 'P=|\\langle n_1|\\!\\uparrow\\rangle|^2', eqShare(180 / s.N), c.passed)); add(s.N === 1 ? 'And that’s all' : 'All of them, one after the other', `18.4, ${s.N === 1 ? 'once' : s.N + ' times'}`, false, chance(n ? `P=\\left(\\cos^2\\frac{180°}{2\\cdot${s.N}}\\right)^{${s.N}}` : 'P=\\;?', eqMany(s.N), c.up)); small = '★ the one to remember. Each magnet stands at the same small angle to the arrow that the one before has made. So the same chance counts once for each magnet.';
    } else {
      const { r } = source(), a = all3(), j = 'xyz'.indexOf(s.ax), open = known(), len = Math.hypot(...r), got = average(s.ax);
      if (open) add(`Share along ${s.ax}`, '18.8', false, chance(`P=\\tfrac12\\,(1+\\mathbf r\\cdot\\mathbf n)`, (1 + r[j]) / 2, c.up)); else add(`Share along ${s.ax}`, '18.8', false, { code: '\\tfrac12\\,(1+\\mathbf r\\cdot\\mathbf n)', res: '?', got: n ? fixed(100 * c.up / n, 1) + '%' : null, same: true, wait: 'send the atoms', how: 'nobody has told you r' });
      add('The arrow', '18.5, 18.8', false, ...['x', 'y', 'z'].map((x, k) => { const v = a[k]; return open ? line(`r_${x}=\\langle\\sigma_${x}\\rangle`, r[k], v, '', { slack: 2.6 * Math.sqrt((1 - r[k] ** 2) / SEND) + 0.006, wait: 'not asked yet' }) : { code: `r_${x}=\\langle\\sigma_${x}\\rangle`, res: '?', got: v === null ? null : fixed(v, 2), same: true, wait: 'not asked yet', how: '' }; }));
      add('How well do you know it?', '18.8', false, open ? line('|\\mathbf r|\\le 1', len, whole() ? Math.hypot(...a) : null, whole() ? len > 0.99 ? 'length 1: one ket' : 'shorter than 1: a list of kets' : '', { slack: len ? 2.6 / Math.sqrt(SEND) + 0.006 : 0.12, wait: 'ask all three' }) : { code: '|\\mathbf r|\\le 1', res: '?', got: whole() ? fixed(Math.hypot(...a), 2) : null, same: true, wait: 'ask all three', how: whole() ? 'about 1: one ket. Clearly less: a list' : '' });
      if (open && whole()) { const z = (x, y) => y ? `${Math.abs(x) > 0.004 ? T(x) + (y > 0 ? '+' : '-') : y > 0 ? '' : '-'}${T(Math.abs(y))}i` : T(x); add('The list as one table', '18.8', false, { code: `\\rho=\\tfrac12(1+\\mathbf r\\cdot\\boldsymbol\\sigma)=\\begin{pmatrix}${T((1 + r[2]) / 2)}&${z(r[0] / 2, -r[1] / 2)}\\\\${z(r[0] / 2, r[1] / 2)}&${T((1 - r[2]) / 2)}\\end{pmatrix}`, res: '', got: '', same: true, how: source().text }); }
      small = `(18.8) is equation 8 of lecture 18. With 1,000 atoms, chance typically scatters an average by ±0.03. So the length can also come out a little above 1.`;
    }
    return { out, say: said, small };
  }

  // ---------- The loop of the page
  const refresh = () => { dirty = true; wake(); }, wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function draw() { const v = frame(); if (v) ({ plate: drawPlate, tilt: drawRow, three: drawRow, many: drawMany, box: drawBox })[s.exp](v); }
  function tick(t) {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (playing) { beat += dt; s.t = Math.min(100, s.t + 100 * dt / 6.5); if (s.t >= 100) { playing = false; addDot(); } dirty = true; }
    if (queue.length) { const stopAt = performance.now() + 12; do { const q = queue.shift(); addDot(q.o, q.seed); } while (queue.length && performance.now() < stopAt); dirty = true; }
    if (dirty) { dirty = false; showSettings(); draw(); drawCurve(); readings(); if (!eqTimer) eqTimer = setTimeout(() => { eqTimer = 0; LabKit.writeSheet(equations()); remember(); }, playing || queue.length ? 160 : 40); }
    if ((playing || queue.length || dirty) && !raf) raf = requestAnimationFrame(tick);
  }
  function play(on) { if (on && s.t >= 100) { s.t = 0; seed++; } playing = on; if (on && still.matches) { playing = false; s.t = 100; addDot(); } refresh(); }
  function open(exp) { playing = false; queue = []; show = { eq: false, balls: false, photon: false }; s.exp = exp; s.t = 0; refresh(); }

  // The address holds the settings, so that a teacher can send them to the students
  const TEXT = { exp: ['plate', 'tilt', 'three', 'many', 'box'], read: ['mm', 'mu'], gate: ['up', 'down', 'look', 'join'], src: Object.keys(SOURCES), ax: ['x', 'y', 'z'] }, LIST = { oven: [0, 1], there: [0, 1] };
  function remember() { if (playing || queue.length) return; try { const x = {}; for (const k in start) if (s[k] !== start[k]) x[k] = typeof s[k] === 'number' ? Number(s[k].toFixed(3)) : s[k]; const u = new URLSearchParams(x).toString(); history.replaceState(null, '', u ? '?' + u : location.pathname); sessionStorage.setItem('run ' + location.pathname, JSON.stringify({ seed, sweep, dots, opened: [...opened] })); } catch { /* not allowed in some frames */ } }
  function recall() { const u = new URLSearchParams(location.search); for (const k in TEXT) if (TEXT[k].includes(u.get(k))) s[k] = u.get(k); for (const k in LIST) if (u.has(k) && LIST[k].includes(number(u.get(k)))) s[k] = number(u.get(k)); for (const k in KNOBS) { const v = number(u.get(k) || ''); if (Number.isFinite(v)) s[k] = cap(k === 'N' ? Math.round(v) : v, KNOBS[k].min, KNOBS[k].max); } const t = number(u.get('t') || ''); if (Number.isFinite(t)) s.t = cap(t, 0, 100); try { const x = LabKit.again && JSON.parse(sessionStorage.getItem('run ' + location.pathname)); if (x) { seed = x.seed; sweep = x.sweep; Object.assign(dots, x.dots); opened = new Set(x.opened); } } catch { /* then without them */ } if (s.t >= 100) addDot(); }

  // ---------- Hands on
  for (const key of Object.keys(KNOBS)) { $(key + '-r').addEventListener('input', e => set(key, +e.target.value)); $(key).addEventListener('change', e => { set(key, number(e.target.value)); e.target.value = KNOBS[key].show(s[key]); }); }
  document.querySelector('.shapes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.exp); });
  const on = (list, act, stop = true) => { for (const b of document.querySelectorAll(list)) b.addEventListener('click', () => { if (stop) playing = false; act(b.dataset); refresh(); }); };
  on('[data-oven]', d => set('oven', +d.oven)); on('[data-read]', d => set('read', d.read)); on('[data-th]', d => set('th', +d.th)); on('[data-mid]', d => set('mid', +d.mid)); on('[data-there]', d => set('there', +d.there)); on('[data-gate]', d => set('gate', d.gate)); on('[data-n]', d => set('N', +d.n)); on('[data-src]', d => { queue = []; set('src', d.src); }); on('[data-ax]', d => set('ax', d.ax)); on('[data-show]', d => { show[d.show] = !show[d.show]; }, false);
  on('#many', () => { const o = { ...s, t: 100 }; queue = (is('tilt') ? Array.from({ length: 19 }, (_, j) => ({ th: 10 * j })) : is('three') ? Array.from({ length: 19 }, (_, j) => ({ mid: 10 * j })) : is('many') ? Array.from({ length: 18 }, (_, j) => ({ N: j + 1 })) : ['x', 'y', 'z'].map(ax => ({ ax }))).filter(x => is('box') || s.t < 100 || Object.keys(x).some(k => x[k] !== s[k])).map(x => ({ o: { ...o, ...x }, seed: ++sweep })); if (is('box')) { seed = queue.at(-1).seed; s.ax = 'z'; s.t = 100; } });
  on('#wipe', () => { queue = []; if (is('box')) dots.box = dots.box.filter(d => d.src !== s.src); else dots[s.exp] = []; if (s.t >= 100) s.t = 0; }); on('#unseal', () => opened.add(s.src));
  $('go').addEventListener('click', () => play(!playing));
  const slide = v => { playing = false; const was = s.t; s.t = 100 * cap(v, 0, 1); if (s.t >= 100 && was < 100) addDot(); refresh(); }; $('left').addEventListener('click', () => slide(s.t / 100 - 0.05)); $('right').addEventListener('click', () => slide(s.t / 100 + 0.05)); $('clock').addEventListener('input', e => slide(+e.target.value / 1000));
  drag('curve', (x, y, w) => { const a = w < 560 ? 46 : 58, f = cap((x - a) / (w - 14 - a), 0, 1); if (is('tilt')) set('th', Math.round(180 * f)); else if (is('three') && s.there) set('mid', Math.round(180 * f)); else if (is('many')) set('N', Math.round(18.6 * f)); else if (is('box')) { const ax = 'xyz'[Math.floor(4 * f)]; if (ax) set('ax', ax); } });

  LabKit.taskBar(({ exp, keep: old, ...rest }) => { playing = false; queue = []; seed = 1; show = { eq: false, balls: false, photon: false }; Object.assign(s, start, { exp }, rest); if (!old) { dots.tilt = []; dots.three = []; dots.many = []; dots.box = []; opened.clear(); } refresh(); });
  const sizes = new ResizeObserver(list => { for (const e of list) LabKit.boxes.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); refresh(); }); sizes.observe($('space')); sizes.observe($('curve'));
  LabKit.texOnPage(); recall(); refresh(); document.fonts?.ready.then(refresh);
  window.lab = { s, equations, dots, tally, count, get queue() { return queue; }, get playing() { return playing; } };       // for checks in the console
})();
