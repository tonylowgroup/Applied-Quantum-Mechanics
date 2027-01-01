// Lab 1: the page. The engine adds up the hands and lets the electrons land; here are the settings, the picture, the graph and
// the equations to compare with.
(() => {
  const { $, INK, plain, fixed, number, put, fill, sheet, stroke, area, dot, arrow, say, ticks, drag, axes } = LabKit, S = SlitsEngine;
  const start = { exp: 'slits', open: 3, y: 0.613, q: 1, turn: 0, V: 100, d: 100, L: 1, share: 0, angle: 'steady', flux: 0, field: 'coil', t: 0 };
  const s = { ...start }, still = matchMedia('(prefers-reduced-motion: reduce)'), FULL = 20 * 60, WIN = 0.05, GOLD = INK.amber;    // the full time in s, the window in mm
  const is = (...list) => list.includes(s.exp), cap = (v, a, b) => Math.min(b, Math.max(a, v)), RAD = Math.PI / 180;
  let show = { chance: false, eq: false, balls: false, book: false }, only = 'all', playing = false, dirty = true, raf = 0, last = 0, eqTimer = 0, seed = 1, tried = new Set(), side = 'left';

  // ---------- Settings
  const KNOBS = {
    y: { min: -4, max: 4, step: 0.01, show: v => plain(v, 3) }, q: { min: 0, max: 1, step: 0.05, show: v => plain(v, 2) }, turn: { min: -180, max: 180, step: 5, show: v => plain(v, 0) },
    V: { min: 25, max: 1000, log: true, show: v => plain(v, 0) }, d: { min: 40, max: 200, step: 5, show: v => plain(v, 0) }, L: { min: 0.5, max: 2, step: 0.05, show: v => plain(v, 2) },
    share: { min: 0, max: 100, step: 5, show: v => plain(v, 0) }, flux: { min: -2, max: 2, step: 0.05, show: v => plain(v, 2) } };
  const toBar = (k, v) => KNOBS[k].log ? 1000 * Math.log(v / KNOBS[k].min) / Math.log(KNOBS[k].max / KNOBS[k].min) : v;
  const fromBar = (k, v) => KNOBS[k].log ? Math.round(Number((KNOBS[k].min * (KNOBS[k].max / KNOBS[k].min) ** (v / 1000)).toPrecision(3))) : v;
  function set(key, v) { const k = KNOBS[key]; if (k) { if (!Number.isFinite(v)) return refresh(); v = cap(v, k.min, k.max); } if (['V', 'd', 'L', 'q', 'turn'].includes(key) && s[key] !== v) tried.clear(); s[key] = v; refresh(); }
  // Only what belongs to the experiment counts
  const now = () => ({ open: is('slits', 'coil') ? s.open : 3, q: is('slits') ? s.q : 1, turn: is('slits') ? s.turn * RAD : 0, share: is('catch') ? s.share / 100 : 0, loose: is('catch') && s.angle === 'loose', flux: is('coil') ? s.flux : 0, field: s.field });
  const part = () => Math.expm1(9 * s.t / 100) / Math.expm1(9);             // the clock runs slowly at first, so that single electrons can be seen
  const lam = () => S.wavelength(s.V), stripe = () => eqWave() * s.L / (s.d * 1e-9) * 1e3;

  // ---------- What the engine has worked out, kept as long as nothing changes
  const kept = new Map(), keep = (name, key, make) => { const old = kept.get(name); if (old && old.key === key) return old.value; const value = make(); kept.set(name, { key, value }); return value; };
  const handsKey = (flux = now().flux) => [s.V, s.d, s.L, flux, flux ? s.field : ''].join();
  const hands = flux => keep('hands' + (flux === 0 ? 0 : ''), handsKey(flux), () => S.hands({ volts: s.V, d: s.d * 1e-9, L: s.L, flux: flux ?? now().flux, field: s.field }));
  const pattern = (open = now().open) => { const n = now(); return keep('pattern' + open, [handsKey(), open, n.q, n.turn].join(), () => S.screen(hands(), { open, q: n.q, turn: n.turn })); };
  const landed = (open = now().open) => { const n = now(); return keep('landed' + open, [handsKey(), open, n.q, n.turn, n.share, n.loose, seed].join(), () => S.land(pattern(open), keep('run' + open, seed, () => S.run(seed * 7919 + open)), n)); };
  const upTo = (l, f) => { let a = 0, b = l.n; while (a < b) { const m = (a + b) >> 1; l.when[m] < f ? a = m + 1 : b = m; } return a; };     // how many have landed by now
  function count(open = now().open, y = s.y) { // in the window: all, and by what the detector says
    const l = landed(open), n = upTo(l, part()), out = [0, 0, 0]; for (let i = 0; i < n; i++) if (Math.abs(l.y[i] * 1e3 - y) < WIN / 2) out[l.kind[i]]++; return { all: out[0] + out[1] + out[2], none: out[0], one: out[1], two: out[2] };
  }
  const visible = kind => only === 'all' || !is('catch') || +only === kind;
  // The pair of hands at one place. They are measured against slit 1 alone, and turned so that slit 1's hand points to the right without a field
  function pair(y = s.y) {
    const n = now(), where = y * 1e-3, set_ = { volts: s.V, d: s.d * 1e-9, L: s.L, field: n.field }, [one0, two0] = S.handsAt(where, set_), [one, two] = n.flux ? S.handsAt(where, { ...set_, flux: n.flux }) : [one0, two0];
    const free = n.open === 2 ? two0 : one0, size = Math.hypot(...one) || 1e-9, e = way => n.flux * S.along(n.field, way * s.d / 2 * 1e-9, where, s.L, s.d * 1e-9) / S.FLUX * 2 * Math.PI;
    const back = Math.atan2(free[1], free[0]) - (n.flux ? (e(-1) + e(1)) / 2 : 0), roll = ([a, b], by, long) => { const c = Math.cos(by), k = Math.sin(by); return [long * (a * c - b * k) / size, long * (a * k + b * c) / size]; };
    return { one: n.open & 1 ? roll(one, -back, 1) : null, two: n.open & 2 ? roll(two, n.turn - back, n.q) : null };
  }
  const square = ([a, b]) => a * a + b * b, sum = p => [(p.one?.[0] || 0) + (p.two?.[0] || 0), (p.one?.[1] || 0) + (p.two?.[1] || 0)];

  // ---------- The equations of the lectures, for the sheet and the dashed curves
  const eqWave = (V = s.V) => S.H / Math.sqrt(2 * S.M * S.Q * V);                                                                  // 1.6
  const eqAngle = y => 2 * Math.PI * y * 1e-3 * s.d * 1e-9 / (eqWave() * s.L) - now().turn + 2 * Math.PI * now().flux;                // 1.4, and 24.3
  const eqSquare = (y, share = now().share) => { const { open, q, loose } = now(); if (open === 1) return 1; if (open === 2) return q * q; return 1 + q * q + (1 - share) * (loose ? 0 : 1) * 2 * q * Math.cos(eqAngle(y)); };      // 1.2
  const alone = (a, b) => S.BEAM * part() * S.inside(pattern(3).sum.p1, a * 1e-3, b * 1e-3);                                         // how many slit 1 alone should bring
  const eqCount = (y = s.y, f = eqSquare) => { let t = 0; const n = 24; for (let j = 0; j < n; j++) t += f(y + WIN * ((j + 0.5) / n - 0.5)) / n; return t * alone(y - WIN / 2, y + WIN / 2); };        // 1.8: the area over the window

  // ---------- Showing the settings, the readings and the note
  const press = (list, on) => { for (const b of document.querySelectorAll(list)) b.setAttribute('aria-pressed', on(b)); };
  const clockText = () => { const t = FULL * part(); return t >= 60 ? `${Math.floor(t / 60 + 1e-9)}:${String(Math.floor(t % 60 + 1e-6)).padStart(2, '0')} min` : `${fixed(t, t < 9.95 ? 1 : 0)} s`; };
  const usual = () => s.V === 100 && s.d === 100 && s.L === 1, howMany = n => n.toLocaleString('en-US');
  function showSettings() {
    $('lab').dataset.exp = s.exp;
    for (const el of document.querySelectorAll('[data-in]')) el.hidden = !el.dataset.in.split(' ').includes(s.exp);
    for (const [k, q] of Object.entries(KNOBS)) { const bar = $(k + '-r'), input = $(k); if (q.log) { bar.min = 0; bar.max = 1000; bar.step = 10; } else { bar.min = q.min; bar.max = q.max; bar.step = q.step; } bar.value = toBar(k, s[k]); fill(bar); if (document.activeElement !== input) input.value = q.show(s[k]); }
    press('.shapes button', b => b.dataset.exp === s.exp); press('[data-open]', b => +b.dataset.open === s.open); press('[data-turn]', b => +b.dataset.turn === s.turn); press('[data-q]', b => +b.dataset.q === s.q); press('[data-V]', b => +b.dataset.v === s.V);
    press('[data-d]', b => +b.dataset.d === s.d); press('[data-L]', b => +b.dataset.l === s.L); press('[data-share]', b => +b.dataset.share === s.share); press('[data-angle]', b => b.dataset.angle === s.angle); press('[data-flux]', b => +b.dataset.flux === s.flux);
    press('[data-field]', b => b.dataset.field === s.field); press('[data-only]', b => b.dataset.only === only); press('[data-show]', b => show[b.dataset.show]); $('of-share').hidden = !is('catch') || !s.share; $('of-setup').hidden = is('wave') || usual(); put($('setup'), `Set-up: ${plain(s.V, 0)} V, slits ${plain(s.d, 0)} nm apart, screen at ${plain(s.L, 2)} m.`);
    put($('go'), playing ? 'Pause' : s.t >= 100 ? 'Send new electrons' : 'Send the electrons'); $('space-note').setAttribute('aria-live', playing ? 'off' : 'polite');
    const bar = $('clock'); bar.value = s.t * 10; bar.style.setProperty('--from', '0%'); bar.style.setProperty('--at', s.t + '%'); put($('clock-out'), clockText());
  }
  function rows(list) { const html = list.map(([a, b, c = '']) => `<tr class="${c}"><th scope="row">${a}</th><td>${b}</td></tr>`).join(''), t = $('reads').tBodies[0]; if (t.dataset.now !== html) { t.dataset.now = html; t.innerHTML = html; } }
  const aside = v => v === null || !Number.isFinite(v) ? 'off the screen' : Math.abs(v) < 0.005 ? '0 mm' : `${fixed(Math.abs(v), 2)} mm to the ${v < 0 ? 'left' : 'right'}`;
  const mm = (v, d = 2) => v === null || !Number.isFinite(v) ? 'off the screen' : fixed(v, d) + ' mm';
  const stripes = () => { // measured: the two dark places next to the middle of the pattern
    const l = S.dark(pattern(3)).map(y => y * 1e3); let best = null; for (let j = 1; j < l.length; j++) if (!best || Math.abs(l[j] + l[j - 1]) < Math.abs(best[0] + best[1])) best = [l[j - 1], l[j]]; return best;
  };
  const slid = () => { // measured: how far the dark place next to the middle has moved. Whole stripes can't be told apart, so take the nearest one
    const l = S.dark(pattern(3)).map(y => y * 1e3), want = stripe() / 2 - stripe() * now().flux; let best = null; for (const y of l) if (best === null || Math.abs(y - want) < Math.abs(best - want)) best = y; return best === null || Math.abs(best - want) > 0.6 * stripe() ? null : best - stripes0() / 2; };
  const stripes0 = () => keep('free', [s.V, s.d, s.L].join(), () => { const p = S.screen(hands(0), {}), l = S.dark(p).map(y => y * 1e3).filter(y => y > 0); return l.length ? 2 * l[0] : NaN; });
  const hill = () => { const y = S.hill(pattern(3)); return y === null ? null : y * 1e3; };
  function readings() {
    const l = landed(), n = upTo(l, part()), c = count(), o = now(); if (n && is('slits')) tried.add(s.open);
    const total = ['Electrons on the screen', howMany(n)];
    if (is('slits')) {
      const row = open => tried.has(open) ? howMany(count(open).all) : 'not tried yet';
      rows([['Beam on for', clockText()], total, ['<b>In the window</b>', ''], ['only slit 1', row(1), 'one'], ['only slit 2', row(2), 'two'], ['both slits', row(3), 'fit']]);
      put($('space-note'), !n ? 'The beam is off. Each electron will make one dot.' : n < 60 ? `${n === 1 ? 'One electron, one dot' : n + ' electrons, ' + n + ' dots'}. Never half a dot.` : s.open !== 3 ? `Only slit ${s.open} is open${s.open === 2 && s.q < 1 ? ', and it’s partly closed' : ''}. ${c.all} electrons landed in the orange window.` : `Both slits are open. ${c.all === 0 ? 'No electron' : c.all === 1 ? 'One electron' : howMany(c.all) + ' electrons'} landed in the orange window.`);
    } else if (is('wave')) {
      const d = stripes(); rows([['Length of the wave', fixed(lam() * 1e12, 1) + ' pm'], ['From dark to dark', d ? mm(d[1] - d[0]) : 'wider than the screen', 'fit'], total, ['In the window', howMany(c.all)]]);
      put($('space-note'), `Each electron falls through ${plain(s.V, 0)} volts before it gets to the wall. An atom is about 200 pm wide.`);
    } else if (is('catch')) {
      rows([['Electrons on the screen', howMany(n)], ['<b>In the window</b>', howMany(c.all)], ...(s.share ? [['it clicked: way 1', howMany(c.one), 'one'], ['it stayed silent: way 2', howMany(c.two), 'two']] : []), [s.share ? 'nobody asked' : 'nobody asked for the way', howMany(c.none), 'fit']]);
      put($('space-note'), (s.share ? `The detector at slit 1 is on for ${s.share === 100 ? 'every electron' : s.share === 50 ? 'every second electron, on average' : plain(s.share, 0) + '% of the electrons'}. ` : 'The detector is off. ') + (o.loose ? 'The slits are out of step: the angle between the hands is different for each electron, at random.' : only === '1' && s.share ? 'You only see those that made it click.' : only === '2' && s.share ? 'You only see those where it was on, and stayed silent.' : only === '0' && s.share ? 'You only see those that nobody asked.' : s.share ? 'Blue: it clicked. Violet: it was on, and stayed silent.' : 'Nothing keeps a record of the way.'));
    } else {
      const both = s.open === 3, deg = v => fixed(v, 0) + '°', p = pair(), own = v => deg(-360 * s.flux * v);
      const half = s.field === 'coil' ? [S.along('coil', -s.d / 2 * 1e-9, s.y * 1e-3, s.L, s.d * 1e-9) / S.FLUX, S.along('coil', s.d / 2 * 1e-9, s.y * 1e-3, s.L, s.d * 1e-9) / S.FLUX] : null, moved = both ? slid() : null;
      rows([...(half ? [...(s.open & 1 ? [['Hand 1 turns by', own(half[0]), 'one']] : []), ...(s.open & 2 ? [['Hand 2 turns by', own(half[1]), 'two']] : [])] : []), ...(both ? [['The stripes moved by', aside(s.flux ? moved : 0), 'fit']] : []), ['The hill moved by', aside(hill())], ['In the window', howMany(c.all)]]);
      put($('space-note'), !s.flux ? 'No current, and no field.' : s.field === 'coil' ? `The field is shut in the coil, and no electron gets in there.${both ? '' : ' Only one way is left.'}` : 'Now the field fills a strip behind the wall, and both ways go through it. The dashed line is where the top of the hill was.');
    }
  }

  // ---------- The picture: from above. The source, the wall, the two ways, and the screen turned towards us
  let view = null;
  const film = document.createElement('canvas');
  function frame() {
    const p = sheet('space'); if (!p) return null; const { w, h } = p, small = w < 440, x0 = p.small ? 46 : 58, x1 = w - 14, X = y => x0 + (x1 - x0) * (y + 4) / 8;
    return { ...p, small, x0, x1, X, mid: X(0), wall: Math.round(h * 0.2), top: Math.round(h * 0.52), foot: h - 22, half: (small ? 0.8 : 1) * (20 + 20 * Math.log(s.d / 40) / Math.log(5)) };
  }
  function drawDots({ g, x0, x1, top, foot }) {
    const l = landed(), n = upTo(l, part()), k = Math.min(3, devicePixelRatio || 1), w = Math.round((x1 - x0) * k), h = Math.round((foot - top) * k); if (w < 10 || h < 10) return;
    if (film.width !== w || film.height !== h) { film.width = w; film.height = h; }
    const f = film.getContext('2d'), img = f.createImageData(w, h), a = img.data, r = k * (1.05 + 0.75 / (1 + n / 250)), reach = Math.ceil(r + 0.5), COLOR = is('catch') && s.share ? [[244, 244, 244], [90, 169, 255], [177, 149, 247]] : [[244, 244, 244]];
    for (let i = 0; i < n; i++) {
      if (!visible(l.kind[i])) continue; const cx = (l.y[i] / S.HALF + 1) / 2 * w, cy = r + l.z[i] * (h - 2 * r), c = COLOR[l.kind[i]] || COLOR[0];
      for (let v = Math.max(0, Math.floor(cy - reach)); v <= Math.min(h - 1, cy + reach); v++) for (let u = Math.max(0, Math.floor(cx - reach)); u <= Math.min(w - 1, cx + reach); u++) {
        const m = 0.78 * cap(r + 0.5 - Math.hypot(u + 0.5 - cx, v + 0.5 - cy), 0, 1); if (!m) continue; const o = 4 * (v * w + u), had = a[o + 3] / 255, all = had + m * (1 - had); for (let q = 0; q < 3; q++) a[o + q] = (a[o + q] * had * (1 - m) + c[q] * m) / all; a[o + 3] = 255 * all;
      }
    }
    f.putImageData(img, 0, 0); g.drawImage(film, x0, top, x1 - x0, foot - top);
    if (playing && n && n < 160) { const i = n - 1; g.globalAlpha = 0.9; dot(g, x0 + (l.y[i] / S.HALF + 1) / 2 * (x1 - x0), top + 3 + l.z[i] * (foot - top - 6), 4, INK.white); g.globalAlpha = 1; }
  }
  function drawSpace() {
    const v = view = frame(); if (!v) return; const { g, w, h, small, x0, x1, X, mid, wall, top, foot, half } = v, o = now(), xs = [mid - half, mid + half], gapW = small ? 8 : 10, COLOR = [INK.blue, INK.violet], at = X(s.y), size = small ? 13 : 15;
    // the strip of field, or the coil with its shield
    if (is('coil') && s.field === 'strip') { const a = Math.min(1, Math.abs(s.flux)); area(g, `rgba(255,179,71,${0.1 + 0.25 * a})`, [[mid - 2.6 * half, wall + 9], [mid + 2.6 * half, wall + 9], [mid + 2.6 * half, wall + 25], [mid - 2.6 * half, wall + 25]]); }
    // the source and the two ways
    area(g, '#5f6672', [[mid - 8, 2], [mid + 8, 2], [mid + 8, 10], [mid + 4, 15], [mid - 4, 15], [mid - 8, 10]]);
    xs.forEach((x, i) => { if (!(o.open & (i + 1))) return; g.globalAlpha = i && o.q < 1 ? 0.35 + 0.65 * o.q : 1; stroke(g, COLOR[i], 2, [[mid, 15], [x, wall + 4], ...(is('coil') && s.field === 'coil' ? [[x, wall + 36]] : []), [at, top - 3]]); g.globalAlpha = 1; });
    // the wall, and what stands in a slit
    const reach = Math.max(2.6 * half, half + 44), bits = [[mid - reach, xs[0] - gapW / 2], [xs[0] + gapW / 2, xs[1] - gapW / 2], [xs[1] + gapW / 2, mid + reach]];
    for (const [a, b] of bits) { g.fillStyle = '#8d939d'; g.fillRect(a, wall, b - a, 8); }
    xs.forEach((x, i) => { if (!(o.open & (i + 1))) { g.fillStyle = '#5f6672'; g.fillRect(x - gapW / 2, wall, gapW, 8); } else if (i && o.q < 1) { g.fillStyle = '#5f6672'; const b = gapW * (1 - o.q); g.fillRect(x + gapW / 2 - b, wall, b, 8); } });
    say(g, 'slit 1', xs[0] - gapW - 2, wall - 6, { color: o.open & 1 ? COLOR[0] : INK.soft, size, weight: 800, align: 'right' }); say(g, 'slit 2', xs[1] + gapW + 2, wall - 6, { color: o.open & 2 ? COLOR[1] : INK.soft, size, weight: 800 });
    if (is('coil')) {
      const y = wall + 17;
      if (s.field === 'coil') {
        const r = Math.min(9, half * 0.36), on = Math.min(1, Math.abs(s.flux)); g.fillStyle = '#5f6672'; g.beginPath(); g.roundRect(mid - r - 4, wall + 4, 2 * r + 8, 2 * r + 13, r + 4); g.fill(); dot(g, mid, y + 2, r, on ? '#33291a' : '#191a1d'); g.globalAlpha = on ? 0.35 + 0.65 * on : 0; dot(g, mid, y + 2, r, GOLD); g.globalAlpha = 1;
        if (on) { for (const [dx, dy] of [[-0.4, -0.3], [0.4, -0.3], [0, 0.45]]) if (s.flux < 0) dot(g, mid + dx * r, y + 2 + dy * r, 1.4, '#191a1d'); else { const a = mid + dx * r, b = y + 2 + dy * r; stroke(g, '#191a1d', 1.2, [[a - 1.8, b - 1.8], [a + 1.8, b + 1.8]]); stroke(g, '#191a1d', 1.2, [[a - 1.8, b + 1.8], [a + 1.8, b - 1.8]]); } }
      } else if (s.flux) for (let j = -5; j <= 5; j++) { const a = mid + j * half * 0.48; if (s.flux < 0) dot(g, a, y, 1.7, '#191a1d'); else { stroke(g, '#191a1d', 1.4, [[a - 2.2, y - 2.2], [a + 2.2, y + 2.2]]); stroke(g, '#191a1d', 1.4, [[a - 2.2, y + 2.2], [a + 2.2, y - 2.2]]); } }
    }
    if (is('catch')) { const a = xs[0] - gapW / 2 - 3, y = wall + 12, on = s.share > 0; g.fillStyle = on ? INK.orange : '#4b4e57'; g.beginPath(); g.roundRect(a - 17, y, 17, 12, 3); g.fill(); dot(g, a - 8.5, y + 6, 3, on ? '#191a1d' : '#2b2d33'); say(g, 'detector', a - 22, y + 11, { color: on ? INK.orange : INK.soft, size: 13, weight: 700, align: 'right' }); }
    // the screen with its dots, and the window
    g.fillStyle = '#0e0f11'; g.fillRect(x0, top, x1 - x0, foot - top); drawDots(v); stroke(g, '#777b85', 1.4, [[x0, top], [x1, top], [x1, foot], [x0, foot], [x0, top]]);
    if (is('coil') && s.flux && s.field === 'strip') { stroke(g, '#0e0f11', 6, [[mid, top - 7], [mid, foot + 6]]); stroke(g, '#7fe0ca', 2.6, [[mid, top - 7], [mid, foot + 6]], [7, 5]); }
    const e = Math.max(4.5, WIN / 2 * (x1 - x0) / 8 + 3); g.strokeStyle = INK.orange; g.lineWidth = 2.4; g.beginPath(); g.roundRect(at - e, top - 4, 2 * e, foot - top + 8, 4); g.stroke();
    let edge = -99; for (const y of ticks(-4, 4, small ? 4 : 8)) { const x = X(y); if (x - edge < 24) continue; say(g, plain(y), x, h - 6, { color: INK.soft, size: 13, align: 'center', weight: 500 }); edge = x; } say(g, 'mm', x0 - 15, h - 6, { color: INK.soft, size: 13, align: 'right', weight: 500 });
    const c = count(), text = howMany(is('catch') && only !== 'all' ? [c.none, c.one, c.two][+only] : c.all), right = s.y < 3; say(g, text, at + (right ? 12 : -12), top - 8, { size: small ? 17 : 20, weight: 850, align: right ? 'left' : 'right', color: c.all ? INK.white : INK.zero, halo: true });
    drawHands(v);
  }
  function drawHands(v) { // tip to tail, at the place of the window. They stand on the side that the window leaves free
    const { g, small, x0, x1, mid, top, half } = v, o = now(), p = pair(), reach = Math.max(2.6 * half, half + 44); if (s.y > 1) side = 'left'; if (s.y < -1) side = 'right';
    const a = side === 'left' ? x0 - 40 : mid + reach + 6, b = side === 'left' ? mid - reach - 6 : x1, whole = (b - a) / 2, U = Math.min(small ? 26 : 44, whole / 2.12, (top - 44) / (is('coil') && s.field === 'coil' ? 4.1 : 2.2)), bx = is('coil') ? (a + b) / 2 : a + (b - a - 2 * U) / 2, by = (top - 30) / 2 + 3, tip = ([x, y], from = [bx, by]) => [from[0] + U * x, from[1] - U * y];
    if (is('catch') && s.share && only === '1') p.two = null; if (is('catch') && s.share && only === '2') { p.one = null; p.two = [Math.hypot(...p.two), 0]; }
    const alone_ = is('catch') && (only === '1' || only === '2'), record = o.share === 1 || o.loose, words = { size: small ? 13 : 15, weight: 800, align: 'center' }, cx = (a + b) / 2, foot = top - 12; dot(g, bx, by, 3, INK.white);
    if (p.one && p.two && record) { // no steady sum: the squares add
      const t1 = tip(p.one); if (o.loose) for (let j = 0; j < 10; j++) { const f = 2 * Math.PI * (j * 0.381966 % 1); g.globalAlpha = 0.35; arrow(g, t1, [t1[0] + U * o.q * Math.cos(f), t1[1] - U * o.q * Math.sin(f)], INK.violet, 2, 7); g.globalAlpha = 1; } else { const low = [bx, by + U * 0.75]; dot(g, ...low, 3, INK.white); arrow(g, low, tip([Math.hypot(...p.two), 0], low), INK.violet, 3.2, 10); }
      arrow(g, [bx, by], t1, INK.blue, 3.2, 10); say(g, o.loose ? 'on average: 2.00' : '1.00 + 1.00 = 2.00', cx, foot, words); return;
    }
    if (is('coil') && o.flux && s.field === 'coil') { g.globalAlpha = 0.35; arrow(g, [bx, by], tip([1, 0]), INK.soft, 2.4, 8); g.globalAlpha = 1; }
    const t = p.one ? tip(p.one) : [bx, by], all = sum(p); const off = p.one && p.two && p.one[0] * p.two[0] + p.one[1] * p.two[1] < -0.94 * Math.hypot(...p.one) * Math.hypot(...p.two) ? 7 : 0, nx = off * (p.one?.[1] || 0), ny = off * (p.one?.[0] || 0), t2 = [t[0] + nx, t[1] + ny];      // opposite hands would hide each other
    if (p.one) arrow(g, [bx, by], t, INK.blue, 3.6, 12); if (p.two) arrow(g, t2, tip(p.two, t2), INK.violet, 3.6, 12);
    if (p.one && p.two) { // the sum, a bit to the side when all three point the same way
      const long = Math.hypot(...all), same = p.one[0] * p.two[0] + p.one[1] * p.two[1] > 0.94 * Math.hypot(...p.one) * Math.hypot(...p.two) ? 9 : 0, sx = same * all[1] / (long || 1), sy = same * all[0] / (long || 1), e = tip(all);
      if (long > 0.06) arrow(g, [bx + sx, by + sy], [e[0] + sx, e[1] + sy], INK.white, 2.8, 10); else dot(g, bx, by, 5, INK.zero);
    }
    say(g, `squared: ${fixed(square(all), 2)}`, cx, foot, words); if (o.share) say(g, alone_ ? (only === '1' ? 'it clicked' : 'it stayed silent') : 'nobody asked', cx, 14, { ...words, size: 13, weight: 600, color: INK.soft });
  }

  // ---------- The graph: how many have landed in each 0.05 mm
  function drawCurve() {
    const p = sheet('curve'); if (!p) return; const l = landed(), n = upTo(l, part()), bins = [new Float64Array(160), new Float64Array(160), new Float64Array(160)], { g } = p, o = now();
    for (let i = 0; i < n; i++) bins[l.kind[i]][Math.min(159, Math.floor((l.y[i] * 1e3 + 4) / WIN))]++;
    const most = Math.max(4, 4.35 * peak() * WIN), q = axes(p, [-4, 4], [0, most], { xs: ticks(-4, 4, 8), ys: ticks(0, most, 4), xname: 'mm', yname: `electrons in each ${WIN} mm` }), wide = (q.x1 - q.x0) / 160, Y = v => Math.max(q.y1 - 8, q.Y(v));
    area(g, 'rgba(255,176,122,.28)', [[q.X(s.y - WIN / 2) - 1.5, q.y1 - 6], [q.X(s.y + WIN / 2) + 1.5, q.y1 - 6], [q.X(s.y + WIN / 2) + 1.5, q.y0], [q.X(s.y - WIN / 2) - 1.5, q.y0]]);
    for (let j = 0; j < 160; j++) { let base = 0; for (const k of [1, 2, 0]) { const v = visible(k) ? bins[k][j] : 0; if (!v) continue; g.fillStyle = k === 1 ? INK.blue : k === 2 ? INK.violet : 'rgba(244,244,244,.62)'; g.fillRect(q.x0 + j * wide, q.Y(base + v), Math.max(1, wide - (wide > 3 ? 0.7 : 0)), q.Y(base) - q.Y(base + v)); base += v; } }
    const curve = f => { const out = []; for (let j = 0; j <= 800; j++) { const y = -4 + j / 100; out.push([q.X(y), Y(f(y))]); } return out; }, scr = pattern(), scale = S.BEAM * part() * WIN * 1e-3;
    const chance = y => { const at = f => S.at(f, y * 1e-3), both = at(scr.p1) + at(scr.p2), mix = o.loose ? both : both + at(scr.re); return scale * (only !== 'all' && is('catch') ? [(1 - o.share) * mix, o.share * at(scr.p1), o.share * at(scr.p2)][+only] : o.share * both + (1 - o.share) * mix); };
    if (show.book && is('wave')) { const b = keep('book', 'book', () => S.screen(S.hands({ volts: 100, d: 100e-9, L: 1 }), {})); stroke(g, INK.soft, 1.8, curve(y => scale * (S.at(b.p1, y * 1e-3) + S.at(b.p2, y * 1e-3) + S.at(b.re, y * 1e-3)))); }
    if (show.balls) stroke(g, INK.soft, 2, curve(y => scale * (S.at(scr.p1, y * 1e-3) + S.at(scr.p2, y * 1e-3))), [2, 4]);
    if (show.chance) stroke(g, INK.white, 2, curve(chance));
    if (show.eq) { const one = pattern(3); stroke(g, INK.orange, 2, curve(y => scale * S.at(one.p1, y * 1e-3) * eqSquare(y)), [6, 5]); }
  }
  const peak = () => { const t = pattern(3).p1; let m = 0; for (let j = 0; j < t.length; j += 8) m = Math.max(m, t[j]); return S.BEAM * part() * m * 1e-3; };   // for each mm

  // ---------- The white sheet
  const B = a => `\\textcolor{#1c5fae}{${a}}`, P = a => `\\textcolor{#6a3fc4}{${a}}`, R = a => `\\textcolor{#a3287f}{${a}}`, F = a => `\\textcolor{#8a4f00}{${a}}`, T = (v, d) => plain(v, d).replace('−', '-');
  const folded = rad => { const x = ((rad / RAD + 180) % 360 + 360) % 360 - 180; return Math.abs(x); };                                  // the angle between two hands, from 0 to 180°
  function equations() {
    const out = [], add = (name, num, star, ...lines) => out.push({ name, num, star, lines }), o = now(), p = pair(), both = o.open === 3;
    const line = (code, value, got, how, { d = 2, u = '', near = 0.005, floor = 0.006, same = false, wait, slack = 0 } = {}) => { const gap = got === null ? 0 : Math.abs(got - value), fine = gap <= Math.max(near * Math.abs(value), floor); return { code, same, res: same ? '' : fixed(value, d) + u, got: got === null ? null : fixed(got, d) + u, wait, ok: got !== null && !same && (fine || fixed(got, d) === fixed(value, d)), how: !fine && gap <= slack ? '(1.6) makes the wave 0.05% too long, and far out, that adds up' : how }; };
    const counted = (code, want, got, how) => ({ code, res: want < 9.95 ? fixed(want, 1) : howMany(Math.round(want)), got: howMany(got), ok: Math.abs(got - want) <= 2.6 * Math.sqrt(want) + 0.9, how });
    const N1 = alone(s.y - WIN / 2, s.y + WIN / 2), scatter = want => want > 20 ? `chance scatters it by about ±${Math.round(Math.sqrt(want))}` : 'chance scatters it a little';
    const far = eq => 0.0006 * Math.abs(eq);                               // 1.6 leaves out the speed of light. After many turns, that shows
    const angleLine = () => { const eq = eqAngle(s.y), turns = Math.round(Math.abs(eq) / 2 / Math.PI); return line(`${R('\\Delta\\varphi')}\\simeq\\frac{2\\pi}{\\lambda}\\,\\frac{yd}{L}${is('slits') && s.turn ? `-${P('\\varphi_2')}` : is('coil') && s.flux ? `+2\\pi\\,\\frac{${F('\\Phi')}}{${F('\\Phi_0')}}` : ''}`, folded(eq), folded(Math.atan2(p.one[1], p.one[0]) - Math.atan2(p.two[1], p.two[0])), Math.abs(eq) > Math.PI * 1.0001 ? `${fixed(Math.abs(eq) / RAD, 0)}° in all, so this much between the hands` : 'the angle between the two hands', { d: 0, u: '°', floor: 1.5, slack: 1.5 + far(eq) / RAD }); };
    const starLine = () => { const q = plain(o.q, 2); return line(`|\\psi|^2=|${B('\\psi_1')}|^2+|${P('\\psi_2')}|^2+2|${B('\\psi_1')}||${P('\\psi_2')}|\\cos${R('\\Delta\\varphi')}`, eqSquare(s.y, 0), square(sum(p)), `1 + ${plain(o.q ** 2, 3)} + 2 · 1 · ${q} · cos ${fixed(folded(eqAngle(s.y)), 0)}°`, { floor: 0.02, slack: 0.02 + 2 * far(eqAngle(s.y)) }); };
    const bornLine = () => counted(`N\\simeq N_1\\,|\\psi|^2`, eqCount(), count().all, `N₁ = ${plain(N1, 0)}, and ${scatter(eqCount())}`);
    let said = 'The left number comes from the equation, and the one on black from the lab.', small = '★ the one to remember. Slit 1 alone counts as 1. (1.2) is equation 2 of lecture 1, as on its cheat sheet.';
    if (is('slits')) {
      if (both) { if (s.q) add('The angle between the hands', '1.4', false, angleLine()); add('Add, then square', '1.2', true, starLine()); }
      else add('One way, one hand', '1.1', false, line(s.open === 1 ? `|\\psi|^2=|${B('\\psi_1')}|^2` : `|\\psi|^2=|${P('\\psi_2')}|^2`, s.open === 1 ? 1 : o.q ** 2, square(sum(p)), 'the same everywhere on the hill, compared with slit 1', { floor: 0.02 }));
      add('How many land in the window', '1.8', false, s.t ? bornLine() : { ...bornLine(), got: null, wait: 'beam is off' });
      if (!both) small = 'N₁ is what slit 1 alone brings into the window on average. The lab adds up the squares over its width, 0.05 mm. (1.8) is equation 8 of lecture 1.';
    } else if (is('wave')) {
      const d = stripes(); add('From the voltage to the wave', '1.6', false, line('\\lambda=\\frac{h}{\\sqrt{2mE}}', eqWave() * 1e12, lam() * 1e12, `1.23 nm divided by the root of ${plain(s.V, 0)}`, { d: 1, u: ' pm', near: 0.002 }));
      add('How wide is a stripe?', '1.4', false, line('s=\\frac{\\lambda L}{d}', stripe(), d ? d[1] - d[0] : null, 'measured from dark to dark', { u: ' mm', near: 0.01, wait: 'off the screen' }));
      add('The angle between the hands', '1.4', false, angleLine()); add('Add, then square', '1.2', true, starLine());
      small += ' The lab uses the relation of energy and momentum that also holds close to the speed of light. At 1,000 V, its wave is 0.05% shorter than (1.6) says. Far from the middle, that can show as a few degrees.';
    } else if (is('catch')) {
      const c = count(), un = 1 - o.share, half = () => 2, sure = y => 2 + (o.loose ? 0 : 2 * Math.cos(eqAngle(y)));
      if (o.loose) { const l = keep('mean', [handsKey(), s.y, seed].join(), () => { const x = keep('run3', seed, () => S.run(seed * 7919 + 3)), n = Math.min(x.n, 25400); let t = 0; for (let i = 0; i < n; i++) { const f = 2 * Math.PI * x.angle[i], a = p.two[0] * Math.cos(f) - p.two[1] * Math.sin(f), b = p.two[0] * Math.sin(f) + p.two[1] * Math.cos(f); t += square([p.one[0] + a, p.one[1] + b]) / n; } return t; });
        add('A new angle for each electron', '1.2', true, line(`|${B('\\psi_1')}|^2+|${P('\\psi_2')}|^2+\\underbrace{2|${B('\\psi_1')}||${P('\\psi_2')}|\\cos${R('\\Delta\\varphi')}}_{\\text{on average }0}`, 2, l, 'the lab’s average over all its electrons', { floor: 0.04 })); }
      else if (un) add('Nobody asked: add, then square', '1.2', true, starLine());
      if (o.share) add('With a record: the squares add', '1.3', false, line(`|${B('\\psi_1')}|^2+|${P('\\psi_2')}|^2`, 2, square(p.one) + square(p.two), 'no cosine is left', { floor: 0.02 }));
      const off = l => s.t ? l : { ...l, got: null, wait: 'beam is off' };
      add('How many land in the window', '1.8', false, ...(o.share ? [off(counted('N_{\\text{recorded}}', o.share * eqCount(s.y, half), c.one + c.two, `${plain(100 * o.share, 0)}% of them, times 2 N₁`))] : []), ...(un ? [off(counted(o.share ? 'N_{\\text{nobody asked}}' : 'N\\simeq N_1\\,|\\psi|^2', un * eqCount(s.y, sure), c.none, `N₁ = ${plain(N1, 0)}, and ${scatter(un * eqCount(s.y, sure))}`))] : []));
      small += ' (1.3) says when to add the hands: only as long as nothing keeps a record of the way.';
    } else {
      const f = s.flux, one = S.along(s.field, -s.d / 2 * 1e-9, s.y * 1e-3, s.L, s.d * 1e-9) / S.FLUX, two = S.along(s.field, s.d / 2 * 1e-9, s.y * 1e-3, s.L, s.d * 1e-9) / S.FLUX;
      if (both) {
        add('Once around the coil', '24.3', true, line(`${R('\\Delta\\varphi')}=\\frac{e${F('\\Phi')}}{\\hbar}=2\\pi\\,\\frac{${F('\\Phi')}}{${F('\\Phi_0')}}`, 360 * f, 360 * f * (two - one), 'the lab: A, added up along both ways', { d: 0, u: '°', floor: 0.6 }), line(`\\text{to the left}=\\frac{${F('\\Phi')}}{${F('\\Phi_0')}}\\,\\frac{\\lambda L}{d}`, f * stripe(), f ? (slid() === null ? null : -slid()) : 0, 'the stripes, measured at the nearest dark place', { u: ' mm', near: 0.01, floor: 0.012, wait: 'off the screen' }));
        if (s.field === 'strip') out[0].name = 'The field between the two ways';
      } else if (s.field === 'coil') add('Along one way', '24.2', false, line(`\\frac{q\\chi}{\\hbar}=${s.open === 1 ? '' : '-'}\\frac{e}{\\hbar}\\,\\frac{${F('\\Phi')}}{2}`, (s.open === 1 ? 180 : -180) * f, -360 * f * (s.open === 1 ? one : two), 'one way goes half around, so χ is half the flux', { d: 0, u: '°', floor: 0.6 }), line('|\\psi|^2', 1, square(sum(p)), 'turned, but just as long', { floor: 0.02 }));
      if (s.field === 'strip') add('The old force', '24.3', false, line(`\\text{to the left}=e${F('B')}w\\,\\frac{L}{p}`, f * stripe(), hill() === null ? null : -hill(), 'the hill, measured at its top', { u: ' mm', near: 0.015, floor: 0.012, wait: 'off the screen' }));
      else add('No force, so the hill stays', '24.3', false, line('\\text{shift of the hill}', 0, Math.abs(hill()) < 0.005 ? 0 : hill(), 'measured at its top', { u: ' mm', floor: 0.01 }));
      if (both) add('Add, then square', '1.2', true, starLine());
      small = `★ the ones to remember. (24.3) is equation 3 of lecture 24. Φ₀ = h/e = 4.14 × 10⁻¹⁵ Wb. ${s.field === 'coil' ? `In a coil 10 μm across, your flux would take ${plain(Math.abs(f) * S.FLUX / (Math.PI * 25e-12) * 1e6, 0)} μT.` : `The strip is w = 1 μm long, so the field is B = ${plain(Math.abs(f) * S.FLUX / (s.d * 1e-9 * S.STRIP) * 1e3, 0)} mT.`}`;
    }
    return { out, say: said, small };
  }

  // ---------- The loop
  const refresh = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function tick(t) {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (playing) { s.t += 100 * dt / 9; if (s.t >= 100) { s.t = 100; playing = false; } dirty = true; }
    if (dirty) { dirty = false; showSettings(); drawSpace(); drawCurve(); readings(); if (!eqTimer) eqTimer = setTimeout(() => { eqTimer = 0; LabKit.writeSheet(equations()); remember(); }, playing ? 160 : 40); }
    if ((playing || dirty) && !raf) raf = requestAnimationFrame(tick);
  }
  function play(on) { if (on && s.t >= 100) { s.t = 0; seed++; } playing = on; if (on && still.matches) { s.t = 100; playing = false; } refresh(); }
  function open(exp) { s.exp = exp; if (playing || !s.t) s.t = 100; playing = false; only = 'all'; show = { chance: false, eq: false, balls: false, book: false }; Object.assign(s, { open: 3, q: 1, turn: 0, share: 0, angle: 'steady', flux: 0, field: 'coil' }); tried.clear(); refresh(); }

  // The address holds the settings, so that a teacher can send them to the students
  function remember() { if (playing) return; try { const x = {}; for (const k in start) if (s[k] !== start[k]) x[k] = typeof s[k] === 'number' ? Number(s[k].toFixed(3)) : s[k]; if (only !== 'all') x.only = only; const u = new URLSearchParams(x).toString(); history.replaceState(null, '', u ? '?' + u : location.pathname); } catch { /* not allowed in some frames */ } }
  function recall() {
    const u = new URLSearchParams(location.search), pick = (k, list) => { if (list.includes(u.get(k))) s[k] = u.get(k); }; pick('exp', ['slits', 'wave', 'catch', 'coil']); pick('angle', ['steady', 'loose']); pick('field', ['coil', 'strip']);
    if (['1', '2', '3'].includes(u.get('open'))) s.open = +u.get('open'); for (const k in KNOBS) { const v = number(u.get(k) || ''); if (Number.isFinite(v)) s[k] = cap(v, KNOBS[k].min, KNOBS[k].max); } const t = number(u.get('t') || ''); if (Number.isFinite(t)) s.t = cap(t, 0, 100); if (['0', '1', '2'].includes(u.get('only')) && s.share) only = u.get('only');
  }

  // ---------- Hands on
  for (const key of Object.keys(KNOBS)) {
    $(key + '-r').addEventListener('input', e => set(key, fromBar(key, +e.target.value))); $(key).addEventListener('change', e => { set(key, number(e.target.value)); e.target.value = KNOBS[key].show(s[key]); });
  }
  document.querySelector('.shapes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.exp); });
  const on = (list, act) => { for (const b of document.querySelectorAll(list)) b.addEventListener('click', () => { act(b.dataset); refresh(); }); };
  on('[data-open]', d => { s.open = +d.open; }); on('[data-turn]', d => set('turn', +d.turn)); on('[data-q]', d => set('q', +d.q)); on('[data-V]', d => set('V', +d.v)); on('[data-d]', d => set('d', +d.d)); on('[data-L]', d => set('L', +d.l));
  on('[data-share]', d => { set('share', +d.share); if (!s.share) only = 'all'; }); on('[data-angle]', d => { s.angle = d.angle; }); on('[data-flux]', d => set('flux', +d.flux)); on('[data-field]', d => { s.field = d.field; }); on('[data-only]', d => { only = d.only; }); on('[data-show]', d => { show[d.show] = !show[d.show]; });
  $('book').addEventListener('click', () => { Object.assign(s, { V: 100, d: 100, L: 1 }); tried.clear(); refresh(); });
  $('go').addEventListener('click', () => play(!playing));
  const time = v => { playing = false; s.t = cap(v, 0, 100); refresh(); };
  $('left').addEventListener('click', () => time(s.t - 2.5)); $('right').addEventListener('click', () => time(s.t + 2.5)); $('clock').addEventListener('input', e => time(+e.target.value / 10));
  const move = x => { if (view) set('y', Number(cap((x - view.x0) / (view.x1 - view.x0) * 8 - 4, -4, 4).toFixed(2))); };
  drag('space', move); drag('curve', move);

  LabKit.taskBar(({ exp, tab, tried: been = [], ...rest }) => { playing = false; only = 'all'; show = { chance: false, eq: false, balls: false, book: false }; Object.assign(s, start, { exp, t: 100 }, rest); tried = new Set(been); refresh(); });
  const sizes = new ResizeObserver(list => { for (const e of list) LabKit.boxes.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); refresh(); }); sizes.observe($('space')); sizes.observe($('curve'));
  LabKit.texOnPage(); recall(); refresh(); document.fonts?.ready.then(refresh);
  window.lab = { s, equations, count, pair, show, get tried() { return tried; } };       // for checks in the console
})();
