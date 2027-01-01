// Lab 3: the page. The engine walks back through the wall; here are the settings, the pictures, the graph and the equations to
// compare with. Every reading comes from a walk through the wall on show.
(() => {
  const { $, INK, plain, fixed, number, put, fill, sheet, stroke, area, dot, arrow, say, drag, axes } = LabKit, W = WallEngine;
  const start = { exp: 'wall', d: 0.5, V: 2, E: 1, gap: 0.5, phi: 4.5, ruler: 1, F: 0, ox: 8, atom: 'U', Ea: 4.27, two: 'gaas', w: 5.2, Eg: 20, g: 0, t: 0 };
  const s = { ...start }, still = matchMedia('(prefers-reduced-motion: reduce)'), TEAL = '#5fd0b8', GOLD = INK.amber, WALL = '#4a505c', EDGE = '#8d939d', LN10 = Math.LN10, YEAR = 3.15576e7;
  const cap = (v, a, b) => Math.min(b, Math.max(a, v)), scene = (o = s) => o.exp === 'two' ? o.two : o.exp, is = (...l) => l.includes(scene());
  let show = { eq: false, exact: false, zoom: false }, playing = false, dirty = true, raf = 0, last = 0, eqTimer = 0, fresh = true, waved = false, twice = false, paused = false;       // fresh: nothing has been measured since the set-up

  // ---------- Settings. Each experiment has one main value: the yellow button moves it, and the graph is drawn against it
  const KNOBS = {
    d: { min: 0.05, max: 2, step: 0.01, show: v => plain(v, 2) }, V: { min: 1.2, max: 5, step: 0.05, show: v => plain(v, 2) }, E: { min: 0.1, max: 4, step: 0.05, show: v => plain(v, 2) },
    gap: { min: 0.3, max: 1.2, step: 0.01, show: v => plain(v, 2) }, phi: { min: 2, max: 6, step: 0.05, show: v => plain(v, 2) },
    F: { min: 0, max: 1.2, step: 0.01, show: v => plain(v, 2) }, ox: { min: 3, max: 8, step: 0.1, show: v => plain(v, 1) },
    Ea: { min: 4, max: 9.5, step: 0.01, show: v => plain(v, 3) }, Eg: { min: 5, max: 290, step: 0.05, show: v => plain(v, 2) }, w: { min: 4, max: 8, step: 0.1, show: v => plain(v, 1) },
    g: { min: 0, max: 1.5, step: 0.001, show: v => plain(v, 3) }, t: { min: 0, max: 10, step: 0.01, show: v => plain(v, 2) } };
  const MAIN = { wall: ['d', 0.05, 'nm thick', 'Make the wall thicker'], tip: ['gap', 0.05, 'nm away', 'Pull the tip away'], glass: ['F', 0.04, 'V per nm', 'Turn up the field'], alpha: ['Ea', 0.1, 'MeV', 'Turn up the energy'], gaas: ['Eg', 3, 'meV', 'Turn up the energy'], cut: ['g', 0.02, 'nm apart', 'Pull the halves apart'], leak: ['t', 0.25, 'ps', 'Let it go'] };
  const main = () => MAIN[scene()][0], other = (o = s) => ({ wall: [o.V, o.E], tip: [o.phi], glass: [o.ox], alpha: [o.atom], gaas: [o.w], cut: [], leak: [o.w] })[scene(o)].join();
  const canCount = () => scene() === 'leak' || !fresh;
  function set(key, v, path) { // path: the value has moved there, so the lab measures all the way
    const k = KNOBS[key]; if (k) { if (!Number.isFinite(v)) return refresh(); v = cap(v, k.min, k.max); } if (key === 'V' && s.E > v - 0.1) s.E = Math.round((v - 0.1) * 100) / 100; if (key === 'E') v = Math.min(v, s.V - 0.1);
    const was = s[key]; s[key] = v; if (key === 'w') { s.t = 0; paused = false; } if (key === 'phi') twice = false; fresh = false; if (key === main() && path && key !== 't') trace(was, v); if (key !== 'ruler') measure(); refresh();
  }

  // ---------- What the engine has worked out, kept as long as it may be needed again
  const many = {}, once = (name, key, make) => { const m = many[name] ||= new Map(); if (!m.has(key)) { if (m.size > 4000) m.clear(); m.set(key, make()); } return m.get(key); };
  const build = (o = s) => ({ wall: () => W.flat(o.d, o.V, o.E), tip: () => W.gap(o.gap, o.phi), glass: () => W.glass(o.ox, o.F), alpha: () => W.nucleus(o.atom, o.Ea), gaas: () => W.two(o.w, 4, o.Eg / 1000), leak: () => W.two(o.w, 4, peak(o).at / 1000), cut: () => W.two(0.5, o.g, 1, { V: 2, mass: 1, step: 0.004 }) })[scene(o)]();
  const lnT = (o = s) => once('T', [scene(o), o[MAIN[scene(o)][0]], other(o)].join(), () => W.walk(build(o)).lnT);
  const alone = (o = s) => o.two === 'cut' ? W.walk(W.flat(0.5, 2, 1)).T : once('one', o.w + ' ' + (o.two === 'leak' ? '' : o.Eg), () => W.walk(W.single(o.w, (o.two === 'leak' ? peak(o).at : o.Eg) / 1000)).T);
  const peak = (o = s) => once('peak', o.w, () => { const p = W.peak(E => W.walk(W.two(o.w, 4, E / 1000)).lnT, 20, 280); return p; });       // in meV
  const cutPeak = j => once('cut', j, () => W.peak(x => W.walk(W.two(0.5, x, 1, { V: 2, mass: 1, step: 0.004 })).lnT, 0.05 + 0.6132 * j, 0.6 + 0.6132 * j));       // in nm
  const leak = (o = s) => once('leak', o.w, () => W.leak(o.w, 4, peak(o).at / 1000));
  const left = (t = s.t, o = s) => { const l = leak(o).list, i = cap(t * 1000 / l[1][0], 0, l.length - 1), j = Math.min(l.length - 2, Math.floor(i)); return l[j][1] + (i - j) * (l[j + 1][1] - l[j][1]); };
  const amps = (o = s) => once('J', o.ox + ' ' + o.F, () => W.current(o.ox, o.F)), nano = o => 0.15 * Math.exp(lnT(o) - lnT({ ...start, exp: 'tip' }));       // the meter shows 0.15 nA at 0.5 nm and 4.5 eV, as in lecture 10

  // ---------- The dots: what has been measured so far
  const dots = { wall: [], tip: [], glass: [], alpha: [], gaas: [], cut: [] };
  const value = (o = s) => scene(o) === 'tip' ? Math.log(nano(o)) : scene(o) === 'glass' ? lnT(o) : scene(o) === 'alpha' ? Math.log(half(o)) : lnT(o), half = (o = s) => { const n = W.NUCLEI[o.atom], a = W.edge(n.A); return Math.LN2 * 2 * a * 1e-15 / W.speed(o.atom, o.Ea) * Math.exp(-lnT(o)); };
  function measure(o = s) { const k = scene(o), list = dots[k]; if (!list) return; const x = o[MAIN[k][0]], key = other(o); if (list.some(d => d.key === key && Math.abs(d.x - x) < 1e-9)) return; list.push({ key, x, y: value(o) }); list.sort((a, b) => a.x - b.x); }
  function trace(a, b) { // dots at round places between a and b. Near a peak, the lab looks more closely
    const k = scene(), [key, step] = MAIN[k], lo = Math.min(a, b), hi = Math.max(a, b), at = []; for (let j = Math.ceil(lo / step); j * step <= hi; j++) at.push(Number((j * step).toFixed(6)));
    for (const p of k === 'gaas' ? [peak()] : k === 'cut' ? [cutPeak(0), cutPeak(1)] : []) for (let j = -24; j <= 24; j++) { const x = p.at + p.width * (j * 2 / 15) * (1 + Math.abs(j) / 12); if (x >= lo && x <= hi && x >= KNOBS[key].min) at.push(x); }
    for (const x of at) measure({ ...s, [key]: x });
  }
  const mine = (k = scene()) => (dots[k] || []).filter(d => d.key === other());
  const peaks = () => { const l = mine().filter(d => d.y > Math.log(0.97)), out = []; if (mine().length > 8) for (const d of l) { const b = out.at(-1); if (!b || d.x - b.x > (is('cut') ? 0.3 : 30)) out.push(d); else if (d.y > b.y) out[out.length - 1] = d; } return out.filter(b => [-1, 1].every(e => mine().some(d => e * (d.x - b.x) > 0 && Math.abs(d.x - b.x) < (is('cut') ? 0.25 : 40) && d.y < b.y - Math.LN2))); }, found = () => peaks()[0] || null;       // where nearly everything gets through, one dot for each peak
  function wide() { // how wide the peak is at half its height, from the dots
    const b = found(); if (!b) return null; const l = mine().filter(d => Math.abs(d.x - b.x) < (is('cut') ? 0.25 : 40)), i = l.indexOf(b), h = b.y - Math.LN2, go = e => { for (let j = i; l[j + e]; j += e) if (l[j + e].y < h) { const p = l[j], q = l[j + e], a = Math.exp(p.y), c = Math.exp(q.y), m = Math.exp(h); return p.x + (q.x - p.x) * (a - m) / (a - c); } return null; };
    const a = go(-1), c = go(1); return a === null || c === null ? null : c - a;
  }
  function slope() { // how fast the line falls, from two dots that are far enough apart and lie on its straight part: per nm
    const l = mine().filter(d => d.x >= (is('tip') ? 0.3 : 0.5)); if (l.length < (is('tip') ? 2 : 3)) return null; const a = l[0], b = l.at(-1); return b.x - a.x < 0.049 ? null : (a.y - b.y) / (b.x - a.x);
  }

  // ---------- The equations of the lectures, for the sheet and the dashed curves
  const kap = (U, m = 1) => Math.sqrt(W.NM * m * U), eqThick = (d, V, E) => 16 * E * (V - E) / (V * V) * Math.exp(-2 * kap(V - E) * d), eqExact = (d, V, E, m = 1) => 1 / (1 + V * V * Math.sinh(kap(V - E, m) * d) ** 2 / (4 * E * (V - E)));       // 9.5, 9.4
  const eqArea = (F, d) => { const k0 = kap(W.OXIDE.phi, W.OXIDE.mass), end = Math.max(0, 1 - F * d / W.OXIDE.phi); return F < 1e-9 ? 2 * k0 * d : 4 / 3 * k0 * W.OXIDE.phi / F * (1 - end ** 1.5); };       // 11.2 for a tilted wall
  const eqJ = F => { const { phi, mass } = W.OXIDE, e = W.E0, A = e ** 3 / (16 * Math.PI ** 2 * W.H * phi * e) / mass, B = 4 * Math.sqrt(2 * mass * W.M) * (phi * e) ** 1.5 / (3 * e * W.H); return A * (F * 1e9) ** 2 * Math.exp(-B / (F * 1e9)); };       // 11.8
  const eqB = (key, E) => 2 * W.NUCLEI[key].Z * W.PUSH / E, eqG = (key, E) => { const n = W.NUCLEI[key], a = W.edge(n.A), b = eqB(key, E), q = a / b; return 2 * b * Math.sqrt(2 * W.reduced(n.A) * E) / 197.32698 * (Math.acos(Math.sqrt(q)) - Math.sqrt(q * (1 - q))); };       // 11.3, 11.4
  const eqHalf = (key, E) => Math.LN2 * 2 * W.edge(W.NUCLEI[key].A) * 1e-15 / W.speed(key, E) * Math.exp(eqG(key, E));       // 11.5
  const eqWidth = (w, E) => { const m = W.GAAS.mass, k = kap(E, m), q = kap(W.GAAS.V - E, m); return 2 * E / k / (2 * (4 + 2 / q)) * 2 * eqExact(w, W.GAAS.V, E, m) * 1000; };       // 12.5, in meV, for E in eV
  const eqPeak = (x, at, G) => (G * G / 4) / ((x - at) ** 2 + G * G / 4);                                                   // 12.4

  // ---------- Numbers as text
  const UP = '⁰¹²³⁴⁵⁶⁷⁸⁹', high = n => (n < 0 ? '⁻' : '') + String(Math.abs(n)).replace(/\d/g, c => UP[c]), digits = (v, n = 3) => plain(v, Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(v)))));
  const big = (v, n = 2) => { if (!(v > 0)) return '0'; let e = Math.floor(Math.log10(v)), m = v / 10 ** e; if (Number(m.toFixed(n - 1)) >= 10) { m /= 10; e++; } return e > 2 && e < 5 ? (Math.round(m * 10 ** (n - 1)) * 10 ** (e - n + 1)).toLocaleString('en-US') : e > -4 && e < 5 ? digits(v, n) : `${fixed(m, n - 1)} × 10${high(e)}`; };
  const chance = T => T > 0.99995 ? '100%' : T > 2e-6 ? digits(100 * T) + '%' : big(T), oneIn = T => { const n = 1 / T, p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return '1 in ' + (n < 1e6 ? (Math.round(n / p) * p).toLocaleString('en-US') : big(n)); };
  const share = P => P < 1e-5 ? 'less than 0.001%' : P < 0.001 ? digits(100 * P, 1) + '%' : fixed(100 * P, P < 0.0995 ? 1 : 0) + '%';
  const ampere = nA => nA >= 1000 ? digits(nA / 1000) + ' μA' : nA >= 0.1 ? digits(nA) + ' nA' : nA >= 1e-3 ? digits(nA * 1e3) + ' pA' : nA >= 1e-9 ? digits(nA * 1e6) + ' fA' : '< 0.001 fA';
  const long = t => { const y = t / YEAR; return y >= 1e12 ? big(y) + ' years' : y >= 1e9 ? digits(y / 1e9, 2) + ' billion years' : y >= 1e6 ? digits(y / 1e6, 2) + ' million years' : y >= 1 ? Math.round(Number(y.toPrecision(2))).toLocaleString('en-US') + ' years' : t >= 172800 ? digits(t / 86400, 2) + ' days' : t >= 7200 ? digits(t / 3600, 2) + ' hours' : t >= 120 ? digits(t / 60, 2) + ' min' : t >= 1 ? digits(t, 2) + ' s' : t >= 1e-3 ? digits(t * 1e3, 2) + ' ms' : t >= 1e-6 ? digits(t * 1e6, 2) + ' μs' : digits(t * 1e9, 2) + ' ns'; };

  // ---------- Showing the settings, the readings and the note
  const press = (list, on) => { for (const b of document.querySelectorAll(list)) b.setAttribute('aria-pressed', on(b)); }, near = (a, b) => Math.abs(a - b) < 1e-6, pair = (text, o) => text.split(' ').every(x => { const [k, v] = x.split('='); return String(o[k]) === v || near(+v, +o[k]); });
  function showSettings() {
    const k = scene(), q = KNOBS[main()], locked = !canCount() || k === 'tip' && s.ruler > 1 || !(k === 'leak' ? s.t > 0 : mine().length > 1); $('lab').dataset.exp = k; for (const el of document.querySelectorAll('[data-in]')) el.hidden = !el.dataset.in.split(' ').includes(k);
    for (const [key, n] of Object.entries(KNOBS)) { const bar = $(key + '-r'), input = $(key); if (!input) continue; bar.min = n.min; bar.max = key === 'E' ? Math.min(n.max, s.V - 0.1) : n.max; bar.step = n.step; bar.value = s[key]; fill(bar); if (document.activeElement !== input) input.value = n.show(s[key]); }
    $('phi').parentNode.hidden = k !== 'tip' || s.ruler > 1; $('wave').disabled = k === 'wall' && !fresh && waved;       // with the wrong scale, nobody knows the work function yet
    press('.shapes button', b => b.dataset.exp === s.exp); press('[data-two]', b => b.dataset.two === s.two); press('[data-set]', b => pair(b.dataset.set, s));
    if (locked || k === 'leak') show = { eq: show.eq && !locked, exact: false, zoom: false }; if (k === 'gaas' && !found()) show.zoom = false; for (const b of document.querySelectorAll('[data-show]')) { b.disabled = locked || b.dataset.show === 'zoom' && !found(); b.setAttribute('aria-pressed', show[b.dataset.show]); }
    put($('go'), playing ? 'Pause' : s[main()] >= q.max - 1e-9 ? 'Start again' : MAIN[k][3]); $('space-note').setAttribute('aria-live', playing ? 'off' : 'polite');
    const bar = $('clock'), f = (s[main()] - q.min) / (q.max - q.min); bar.value = Math.round(1000 * f); bar.style.setProperty('--from', '0%'); bar.style.setProperty('--at', 100 * f + '%'); put($('clock-out'), `${q.show(s[main()])} ${k === 'tip' && s.ruler > 1 ? 'nm in truth' : MAIN[k][2]}`);
    $('measure').hidden = k === 'leak'; $('measure').disabled = !fresh; $('top').hidden = !is('gaas', 'cut'); $('top').disabled = !found(); $('wipe').hidden = k === 'leak'; $('wipe').disabled = !(dots[k] || []).length;
  }
  function rows(list) { const html = list.map(([a, b, c = '']) => `<tr class="${c}"><th scope="row">${a}</th><td>${b}</td></tr>`).join(''), t = $('reads').tBodies[0]; if (t.dataset.now !== html) { t.dataset.now = html; t.innerHTML = html; } }
  const falls = (per, name = 'Ten times less for every') => per ? [[name, fixed(LN10 / per, 3) + ' nm', 'fit']] : [];
  function readings() {
    const k = scene(), T = canCount() && k !== 'leak' ? Math.exp(lnT()) : null, none = ['Not measured yet', '']; let note;
    if (k === 'wall') {
      rows(fresh ? [none] : [['Get through', chance(T), 'one'], ...(T < 0.5 ? [['That’s about', oneIn(T)]] : []), ['Come back', T < 5e-4 ? 'nearly all' : chance(1 - T), 'two'], ...(waved ? [['Wavelength behind the wall', fixed(behind(), 2) + ' nm']] : []), ...falls(slope())]);
      note = fresh ? `An electron comes from the left. ${plain(s.V - s.E, 2)} eV are missing to get over the wall.` : `In the wall, the wave fades. Behind it, the wave is weaker${waved ? `, but it’s still ${fixed(behind(), 2)}\u00a0nm from crest to crest` : ''}.`;
    } else if (k === 'tip') {
      const q = slope(), r = q && q / s.ruler; rows(fresh ? [none] : [['Current', ampere(nano()), 'one'], ...(s.ruler > 1 ? [['The scale says', plain(s.gap * s.ruler, 2) + ' nm']] : []), ...falls(r, s.ruler > 1 ? 'Ten times less, by the scale, for every' : undefined), ...(r ? [['φ from the slope', fixed(r * r / 4 / W.NM, 2) + ' eV', 'fit']] : [])]);
      note = fresh ? 'The tip hangs above the metal. In between, there’s nothing but empty space.' : s.ruler > 1 ? 'The tip moves only half as far as its scale says. So the slope comes out wrong.' : twice && mine().length > 1 ? 'This is the true distance. The open dots stand where the wrong scale put them: their line is only half as steep.' : 'No electron has the energy to leave the metal. But some get across the gap.';
    } else if (k === 'glass') {
      const x2 = ends(), stays = s.F < 1e-9; rows(fresh ? [none] : [['Chance per knock', chance(T), 'one'], ['Thickness of the wall', fixed(x2, 1) + ' nm'], stays ? ['The electron stays for', long(1 / (W.KNOCKS * T)), 'fit'] : ['Current', big(amps()) + ' A/m²', 'fit']]);
      note = fresh ? `${plain(s.ox, 1)} nm of glass between two pieces of silicon. ${s.F ? 'The field pulls to the right.' : 'There’s no field yet.'}` : stays ? 'The wall stands upright, and it’s as thick as the glass.' : x2 < s.ox - 0.05 ? 'The field tilts the wall. Where the wall drops below the electron’s energy, the electron runs on by itself.' : 'The field tilts the wall, but it’s still as thick as the glass.';
    } else if (k === 'alpha') {
      const n = W.NUCLEI[s.atom]; rows(fresh ? [none] : [['Chance per knock', big(T), 'one'], ['Knocks per second', big(W.speed(s.atom, s.Ea) / (2 * W.edge(n.A) * 1e-15))], ['The wall ends at', fixed(farEnd(), 1) + ' fm'], ['Half of the atoms are gone after', long(half()), 'fit']]);
      note = `An alpha particle in ${n.name}. ${fresh ? 'The strong force holds it inside, and outside, the electric push is waiting.' : near(s.Ea, n.E) ? 'This is the energy that it really has.' : 'In reality, it has ' + plain(n.E, 2) + ' MeV.'}`;
    } else if (k === 'leak') {
      const P = left(), done = known(); rows([['Time', fixed(s.t, 2) + ' ps'], ['Still between the walls', s.t ? share(P) : 'all of it', 'one'], ...(s.t ? [['Lifetime', done ? digits(life(), 3) + ' ps' : s.t > 9.99 ? 'more than 10 ps' : 'wait for 37%', 'fit']] : [])]);
      note = !s.t ? 'One electron sits in the level between the two walls.' : 'At each knock, the same small share of what’s left gets out, on both sides.';
    } else {
      const b = found(), c = peaks()[1], g = wide(); rows(fresh ? [none] : [['Get through', chance(T), 'one'], [k === 'cut' ? 'Through one half alone' : 'Through one wall alone', chance(alone())], ...(b ? [[k === 'cut' ? 'Best gap' : 'Peak at', k === 'cut' ? fixed(b.x, 3) + ' nm' : fixed(b.x, 1) + ' meV', 'fit'], ...(c ? [['And again at', fixed(c.x, 3) + ' nm', 'fit']] : []), ['Most that get through', chance(Math.exp(b.y)), 'fit'], ...(g ? [['Width at half the height', k === 'cut' ? fixed(g, 4) + ' nm' : fixed(g, g < 0.2 ? 3 : 2) + ' meV', 'fit']] : [])] : [])]);
      note = fresh ? k === 'cut' ? s.g ? 'Two halves of the wall from lecture 9.' : 'The 1 nm wall from lecture 9, cut in half. The two halves still touch.' : 'Two walls in gallium arsenide, 4 nm apart.' : T > 0.97 ? 'In step: between the walls, all echoes add up. In front and behind, the wave is equally tall.' : T > 0.5 ? 'Nearly in step: between the walls, most echoes add up.' : T > 30 * alone() ** 2 ? 'The echoes begin to get in step.' : k === 'cut' && s.g < 0.03 ? 'The two halves still work as one wall.' : 'Out of step: between the walls, the echoes cancel.';
    }
    put($('space-note'), note);
  }
  const times = n => n >= 1e6 ? big(n, 1).replace('1 × ', '') + ' times' : n.toLocaleString('en-US') + ' times';
  const life = () => { const l = leak().list, j = l.findIndex(x => x[1] < Math.exp(-1)); if (j < 1) return null; const [a, p] = l[j - 1], [b, q] = l[j]; return (a + (b - a) * (p - Math.exp(-1)) / (p - q)) / 1000; };       // when 37% are left
  const known = () => { const t = life(); return !!t && s.t >= t; };
  const ends = () => { const w = build(), [, d, V] = w.pieces[0]; let x = 0; while (x < d && V(x) > w.E) x += 0.005; return Math.min(x, d); }, farEnd = () => { const w = build(); let r = w.a; while (w.V(r) > w.E) r += 0.02; return r; };       // where the wall sinks below the energy
  function behind() { const l = view().list.filter(p => p[0] > s.d + 0.01), a = l[0], b = l.at(-1); let turn = 0; for (let i = 1; i < l.length; i++) { const [, p, q] = l[i - 1], [, u, v] = l[i]; turn += Math.atan2(p * v - q * u, p * u + q * v); } return 2 * Math.PI * (b[0] - a[0]) / turn; }       // from the turns of the wave's hand

  // ---------- The pictures: the wall against the energy, and the wave at the height of its energy
  let tall = 1;
  const SPAN = { wall: () => [-2.4, s.d + 2.4], tip: () => [-0.55, s.gap + 0.55], glass: () => [-3, s.ox + 3], alpha: () => [0, 78], gaas: () => [-12, 2 * s.w + 16], cut: () => [-1.6, 1 + s.g + 1.6], leak: () => [-8, 2 * s.w + 12] };
  const view = () => { const [a, b] = SPAN[scene()](); return once('wave', [scene(), s[main()], other()].join(), () => scene() === 'alpha' ? W.wave(build(), 0, 78, 300) : W.wave(build(), a, b, 300)); };
  function energyPicture(g, x0, x1, h, small) {
    const k = scene(), [a, b] = SPAN[k](), X = x => x0 + (x1 - x0) * (x - a) / (b - a), w = build(), ground = h * (k === 'glass' ? 0.66 : 0.8), E = w.E, roof = k === 'alpha' ? 28 : Math.max(...w.pieces.map(p => p[2](p[0] + 1e-9))), up = (ground - 22) / (k === 'tip' ? roof : Math.max(roof, E * 1.3)), Y = v => ground - v * up;
    const r = k === 'alpha' ? w.a : 0, V = x => { for (const [p, q, f] of w.pieces) if (x >= p && x <= q) return f(x); return x < w.pieces[0][0] ? w.left : w.right; };
    // the wall
    const line = [[x0, Y(0)]], n = 260; line.push([X(r), Y(0)]); for (const [p, q, f] of w.pieces) { const e = Math.min(q, b); for (let j = 0; j <= (k === 'alpha' ? n : 40); j++) { const x = p + (e - p) * j / (k === 'alpha' ? n : 40); line.push([X(x), Y(f(x))]); } } if (k !== 'alpha') line.push([X(w.pieces.at(-1)[1]), Y(w.right)], [x1, Y(w.right)]);
    area(g, k === 'tip' || k === 'glass' ? 'rgba(141,147,157,.13)' : 'rgba(74,80,92,.55)', [...line, [x1, h], [x0, h]]); if (k === 'glass') { area(g, 'rgba(95,140,190,.08)', [[X(0), 0], [X(s.ox), 0], [X(s.ox), h], [X(0), h]]); const q = []; for (let j = 0; j <= 80; j++) { const x = s.ox * (j / 80 * 0.99999 + 1e-9); q.push([X(x), Y(V(x))]); } area(g, 'rgba(95,140,190,.25)', [...q, [X(s.ox), h], [X(0), h]]); }
    if (k === 'gaas' || k === 'cut' || k === 'leak' || k === 'wall') for (const [p, q, f] of w.pieces) if (f(p)) area(g, WALL, [[X(p), Y(0)], [X(p), Y(f(p))], [X(q), Y(f(p))], [X(q), Y(0)]]);
    stroke(g, EDGE, 1.8, line); const yE = Y(E); stroke(g, GOLD, 1.3, [[x0, yE], [x1, yE]], [5, 4]);
    // the part that the wave has to get through
    if (k === 'glass' || k === 'alpha') { const p = [[X(r), yE]]; for (let j = 0; j <= 200; j++) { const x = r + (Math.min(b, w.pieces[0][1]) - r) * j / 200; if (V(x) < E) break; p.push([X(x), Y(V(x))]); } p.push([p.at(-1)[0], yE]); area(g, 'rgba(255,179,71,.3)', p); }
    return { X, Y, yE, w, a, b };
  }
  function drawWave(g, p, h, x0, x1) {
    const k = scene(), { X, yE } = p, v = view(), l = v.list, out = k === 'glass' ? ends() : k === 'alpha' ? farEnd() : v.end, room = Math.min(yE - 8, h - yE - 6, h * (k === 'gaas' || k === 'cut' ? 0.28 : 0.17)); let most = 0, last = 0, front = 0; for (const [x, q, u] of l) { const m = Math.hypot(q, u); if (x < 0 || k === 'alpha' && x < p.w.a) front = Math.max(front, m); if (x < out) most = Math.max(most, m); else last = Math.max(last, m); }
    most = Math.max(most, last); tall = last > front / 12 ? 1 : 10 ** Math.ceil(Math.log10(front / last / 12)); const f = x => room / most * (x > out ? tall : 1), pen = (from, to, color) => { const q = l.filter(z => z[0] >= from && z[0] <= to && z[0] >= p.a && z[0] <= p.b); stroke(g, 'rgba(95,176,255,.35)', 1, q.map(([x, c, d]) => [X(x), yE - f(x) * Math.hypot(c, d)])); stroke(g, color, 2, q.map(([x, c]) => [X(x), yE - f(x) * c])); };
    pen(p.a, out, INK.blue); pen(out + 1e-6, p.b, INK.blue); const low = k === 'tip' || yE - room - 7 < (k === 'glass' || k === 'alpha' ? 48 : 42); if (tall > 1) say(g, `${times(tall)} taller`, x1 - 4, low ? yE + room + 15 : yE - room - 7, { size: 13, align: 'right', color: INK.soft, halo: true }); return room + (tall > 1 && low ? 18 : 0);
  }
  const coming = (g, x, y, small, text) => { arrow(g, [x, y], [x + (small ? 34 : 54), y], INK.blue, 2.6, 10); say(g, text, x, y - 9, { size: 13, color: INK.soft }); };
  function draw() {
    const v = sheet('space'); if (!v) return; const { g, w, h } = v, small = w < 440, k = scene();
    if (k === 'tip') return drawTip(g, w, h, small); if (k === 'leak') return drawLeak(g, w, h, small);
    const p = energyPicture(g, 0, w, h, small), { X, Y, yE } = p, under = Math.min(yE + (fresh ? 0 : drawWave(g, p, h, 0, w)) + 17, Math.max(yE + 17, Y(0) - 7)); if (fresh) coming(g, small ? 6 : 14, yE, small, k === 'alpha' ? 'alpha particle' : 'electron');
    const label = (t, x, y, o = {}) => say(g, t, x, y, { size: 13, color: INK.soft, halo: true, ...o }), eV = (x, u) => plain(x, 2) + ' ' + u;
    if (k === 'wall') { label(eV(s.V, 'eV'), X(s.d) + 8, Y(s.V) + (small ? 6 : 12)); label(`energy ${eV(s.E, 'eV')}`, w - 4, under, { align: 'right', color: GOLD }); label(eV(s.d, 'nm'), X(s.d / 2), Y(0) + 18, { align: 'center' }); }
    else if (k === 'glass') { label('silicon', 6, h - 8); label('glass', X(s.ox / 2), h - 8, { align: 'center' }); const deep = s.F * s.ox; label(deep > 0.05 ? `silicon, ${digits(deep, 2)} eV lower` : 'silicon', w - 6, h - 8, { align: 'right' }); if (!fresh) label(`${fixed(ends(), 1)} nm`, X(ends() / 2), yE + 17, { align: 'center', color: GOLD }); }
    else if (k === 'alpha') { if (X(p.w.a) > 44) label('inside', 4, 15); const peakV = p.w.V(p.w.a + 1e-9); label(`${fixed(peakV, 0)} MeV`, X(p.w.a) + 12, Y(peakV) + 12); label(`${plain(s.Ea, 2)} MeV`, w - 4, under, { align: 'right', color: GOLD }); const ty = h - 5; for (const r of [20, 40, 60]) { stroke(g, EDGE, 1, [[X(r), Y(0)], [X(r), Y(0) + 5]]); label(r + ' fm', X(r), ty, { align: 'center' }); } }
    else { label(k === 'cut' ? '2 eV' : '0.3 eV', X(p.w.pieces[2][1]) + 6, Y(p.w.pieces[0][2](0)) + 12); label(k === 'cut' ? '1 eV' : `${plain(s.Eg, 1)} meV`, w - 4, under, { align: 'right', color: GOLD }); const y = Y(0) + 18; if (k === 'cut') { if (s.g > 0.1) label(plain(s.g, 2) + ' nm', X(0.5 + s.g / 2), y, { align: 'center' }); } else { label('4 nm', X(s.w + 2), y, { align: 'center' }); label(plain(s.w, 1) + ' nm', X(s.w / 2), y, { align: 'center' }); } }
    if (!fresh) result(g, w, small);
  }
  function result(g, w, small) { // the main reading stands in the picture, too: on a phone, the table is further down
    const k = scene(), T = Math.exp(lnT()), [big1, what] = k === 'glass' ? s.F < 1e-9 ? [long(1 / (W.KNOCKS * T)), 'stays there'] : [big(amps()) + ' A/m²', 'current'] : k === 'alpha' ? [long(half()), 'until half are gone'] : [chance(T), 'get through'], right = k === 'glass' || k === 'alpha', x = right ? w - 4 : 4, align = right ? 'right' : 'left';
    say(g, big1, x, 18, { size: small ? 14 : 17, weight: 850, align, color: INK.blue, halo: true }); say(g, what, x, small ? 34 : 37, { size: 13, align, color: INK.soft, halo: true });
  }
  function drawTip(g, w, h, small) { // on the left the tip above the metal, and on the right the same gap against the energy
    const cut = w * (small ? 0.4 : 0.42), base = h - 20, px = (base - 46) / 1.9, r = 0.13 * px, top = base - 2 * r; g.save(); g.beginPath(); g.rect(0, 0, cut, h); g.clip();
    for (let row = 0; row < 2; row++) for (let x = (row ? -r : 0); x < cut + r; x += 2 * r) { g.fillStyle = row ? '#5d6470' : '#7d8592'; g.beginPath(); g.arc(x, base - r + row * 1.7 * r, r * 0.97, 0, 7); g.fill(); }
    const cx = cut / 2, y = top - s.gap * px; for (let row = 0; row < 9; row++) for (let j = 0; j <= row; j++) { g.fillStyle = row ? '#8a7350' : GOLD; g.beginPath(); g.arc(cx + (j - row / 2) * 2 * r, y - r - row * 1.73 * r, r * 0.97, 0, 7); g.fill(); } g.restore();
    const m = cx + r * 2.2; stroke(g, INK.soft, 1.4, [[m, y], [m, top]]); stroke(g, INK.soft, 1.4, [[m - 4, y], [m + 4, y]]); stroke(g, INK.soft, 1.4, [[m - 4, top], [m + 4, top]]); say(g, plain(s.gap, 2) + ' nm', m + 7, (y + top) / 2 + 5, { size: 13, halo: true }); if (!fresh) { const n = cap(1 + 0.7 * Math.log10(nano() * 1e3), 0.6, 7); stroke(g, INK.blue, n, [[cx, top], [cx, y]], [3, 3]); say(g, ampere(nano()), 6, (y + top) / 2 + 6, { size: small ? 14 : 17, weight: 850, color: INK.blue, halo: true }); }
    const p = energyPicture(g, cut + 14, w, h, small), { X, Y, yE } = p; if (!fresh) drawWave(g, p, h, cut + 14, w); stroke(g, GOLD, 1.6, [[X(s.gap / 2), yE - 3], [X(s.gap / 2), Y(W.FERMI + s.phi) + 3]]); say(g, s.ruler > 1 ? 'φ = ?' : `φ = ${plain(s.phi, 2)} eV`, X(s.gap / 2) + 6, Y(W.FERMI + s.phi) + 18, { size: 13, color: GOLD, halo: true }); say(g, 'metal', cut + 18, h - 8, { size: 13, color: INK.soft, halo: true }); say(g, 'tip', w - 6, h - 8, { size: 13, align: 'right', color: INK.soft, halo: true });
  }
  function drawLeak(g, w, h, small) {
    const p = energyPicture(g, 0, w, h, small), { X, yE } = p, l = leak(), j = cap(Math.round(s.t * 1000 / l.list[1][0]), 0, l.waves.length - 1), [re, im] = l.waves[j], top = Math.max(...l.waves[0][0]) ** 2, room = yE - 12, q = [], inside = []; for (let i = 0; i < l.n; i++) { const x = l.x0 + i * l.dx; q.push([X(x), yE - room * 0.8 * (re[i] ** 2 + im[i] ** 2) / top]); }
    area(g, 'rgba(95,176,255,.3)', [[q[0][0], yE], ...q, [q.at(-1)[0], yE]]); stroke(g, INK.blue, 2.2, q); const Lw = 2 * s.w + 4; for (const e of [-1, 1]) if (s.t > 0) { const x = X(e < 0 ? -2.5 : Lw + 2.5); arrow(g, [x, yE - 16], [x + e * (small ? 22 : 40), yE - 16], INK.blue, 1 + 3 * left(), 9); }
    say(g, s.t ? `${share(left())} left` : 'one electron', w - 4, 18, { size: small ? 14 : 17, weight: 850, align: 'right', color: INK.blue, halo: true }); if (known() || s.t > 9.99) say(g, known() ? `lifetime ${digits(life(), 3)} ps` : 'lifetime over 10 ps', w - 4, p.Y(0) + 18, { size: 13, align: 'right', halo: true }); say(g, '4 nm', X(s.w + 2), p.Y(0) + 18, { size: 13, align: 'center', color: INK.soft, halo: true }); say(g, plain(s.w, 1) + ' nm', X(s.w / 2), p.Y(0) + 18, { size: 13, align: 'center', color: INK.soft, halo: true }); say(g, `${fixed(peak().at, 1)} meV`, 4, yE + 17, { size: 13, color: GOLD, halo: true });
  }

  // ---------- The graph
  const line = (q, f, a, b, color, dash, n = 260, width = 2) => { const l = []; for (let j = 0; j <= n; j++) { const x = a + (b - a) * j / n, y = f(x); if (y >= q.lo - 0.02 * (q.hi - q.lo) && y <= q.hi + 0.02 * (q.hi - q.lo)) l.push([q.X(x), q.Y(cap(y, q.lo, q.hi))]); } stroke(q.g, color, width, l, dash); };
  const ten = v => v === 0 ? '1' : v === -1 ? '1/10' : '10' + high(v);
  function plane(p) { // the axes of each experiment: [from, to] along x and y, and what stands beside them
    const k = scene(), low = (lo, every) => { const l = dots[k] || [], m = Math.min(lo, ...l.map(d => d.y / LN10)); return Math.floor(m / every) * every; }, steps = (a, b, d) => Array.from({ length: Math.round((b - a) / d) + 1 }, (_, j) => a + j * d), parts = { ys: [0, 0.25, 0.5, 0.75, 1], yshow: v => plain(v * 100, 0) + '%' };
    if (k === 'wall') { const few = low(-10, 2) < -12, lo = low(-10, few ? 4 : 2); return [[0, 2], [lo, 0.2], { xs: [0, 0.5, 1, 1.5, 2], ys: steps(lo, 0, few ? 4 : 2), yname: 'chance to get through, for each thickness in nm', yshow: ten }]; }
    if (k === 'tip') { if (s.ruler > 1) twice = true; const lo = low(-8, 2), hi = Math.max(2.3, ...dots.tip.map(d => d.y / LN10 + 0.3)); return [[0.3, twice ? 2.4 : 1.2], [lo, hi], { xs: twice ? [0.4, 0.8, 1.2, 1.6, 2, 2.4] : [0.3, 0.5, 0.7, 0.9, 1.1], ys: steps(lo, 2, 2), yname: 'current in nA, for each distance in nm', yshow: v => v === 0 ? '1' : v === 2 ? '100' : '10' + high(v) }]; }
    if (k === 'glass') return [[0, 1.2], [-42, 0], { xs: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2], ys: [-40, -30, -20, -10, 0], yname: 'chance per knock, for each field in V per nm', yshow: ten }];
    if (k === 'alpha') return [[4, 9.5], [-9, 20], { xs: [4, 5, 6, 7, 8, 9], ys: [-6, 0, 7.499, 16.499], yname: 'time until half are gone, for each energy in MeV', yshow: v => ({ '-6': '1 μs', 0: '1 s', 7.499: '1 year', 16.499: p.small ? '10⁹ y' : '10⁹ years' })[v] }];
    if (k === 'leak') return [[0, 10], [0, 1.04], { xs: [0, 2, 4, 6, 8, 10], ...parts, yname: 'still between the walls, for each time in ps' }];
    if (k === 'cut') return [[0, 1.5], [0, 1.04], { xs: [0, 0.3, 0.6, 0.9, 1.2, 1.5], ...parts, yname: 'get through, for each gap in nm' }];
    const b = show.zoom && found(); if (b) { const g = Math.max(0.05, wide() || 0.7), d = g > 1.5 ? 8 : g > 0.4 ? 3 : g > 0.15 ? 1 : 0.3, c = Number(b.x.toFixed(d < 1 ? 2 : 1)); return [[c - d, c + d], [0, 1.04], { xs: [-0.8, -0.4, 0, 0.4, 0.8].map(j => Number((c + j * d).toFixed(3))), ...parts, yname: 'get through, for each energy in meV', xshow: v => plain(v, 2) }]; }
    return [[0, 300], [0, 1.04], { xs: [0, 50, 100, 150, 200, 250, 300], ...parts, yname: 'get through, for each energy in meV' }];
  }
  let now = null;
  function drawCurve() {
    const p = sheet('curve'); if (!p) return; const { g } = p, k = scene(), [xr, yr, o] = plane(p), q = { ...axes(p, xr, yr, { xname: '', ...o }), lo: yr[0], hi: yr[1] }, r = k === 'tip' ? s.ruler : 1, linear = is('gaas', 'cut'), y = d => linear ? Math.exp(d.y) : d.y / LN10; now = { xr, q };
    const at = s[main()] * r; stroke(g, 'rgba(255,179,71,.5)', 1.6, [[q.X(cap(at, ...xr)), q.y0], [q.X(cap(at, ...xr)), q.y1]]);
    if (k === 'leak') { const l = leak().list.filter(x => x[0] <= s.t * 1000 + 1); if (show.eq) line(q, t => Math.exp(-t / (W.HBAR / eqWidth(s.w, peak().at / 1000))), 0, 10, INK.orange, [6, 5]); l.forEach(([t, v], j) => { if (j % 4 === 0) dot(g, q.X(t / 1000), q.Y(v), 2.6, INK.white); }); if (s.t) ring(g, q.X(s.t), q.Y(left())); return; }
    const list = dots[k], key = other(), inside = d => d.x * r >= xr[0] - 1e-9 && d.x * r <= xr[1] + 1e-9 && y(d) >= yr[0] - 0.01;
    if (k === 'tip' && twice && r === 1) for (const d of mine()) { g.strokeStyle = '#b3a9ee'; g.lineWidth = 1.4; g.beginPath(); g.arc(q.X(d.x * 2), q.Y(y(d)), 2.8, 0, 7); g.stroke(); }       // where the wrong scale put them
    for (const d of list) if (d.key !== key && inside(d)) dot(g, q.X(d.x * r), q.Y(y(d)), 2.6, '#8f86c9');
    if (linear) { const l = list.filter(d => d.key === key && inside(d)); for (let i = 1; i < l.length; i++) if (l[i].x - l[i - 1].x < (k === 'cut' ? 0.021 : 3.01)) stroke(g, 'rgba(244,244,244,.45)', 1.2, [[q.X(l[i - 1].x), q.Y(y(l[i - 1]))], [q.X(l[i].x), q.Y(y(l[i]))]]); }
    for (const d of list) if (d.key === key && inside(d)) dot(g, q.X(d.x * r), q.Y(y(d)), linear ? 2.2 : 3.2, INK.white);
    if (show.exact) line(q, x => x < 0.01 ? 0 : Math.log10(eqExact(x, s.V, s.E)), 0, 2, TEAL, [2, 4]);
    if (show.eq) {
      if (k === 'wall') line(q, x => Math.log10(eqThick(x, s.V, s.E)), 0, 2, INK.orange, [6, 5]);
      if (k === 'tip') { const a = mine()[0]; if (a) line(q, x => (a.y - 2 * kap(s.phi) * (x - a.x)) / LN10, 0.3, 1.2, INK.orange, [6, 5]); }
      if (k === 'glass') line(q, x => -eqArea(x, s.ox) / LN10, 0, 1.2, INK.orange, [6, 5]); if (k === 'alpha') line(q, x => Math.log10(eqHalf(s.atom, x)), 4, 9.5, INK.orange, [6, 5]);
      if (k === 'gaas') { const b = found(); if (b) line(q, x => eqPeak(x, b.x, eqWidth(s.w, b.x / 1000)), ...xr, INK.orange, [6, 5], 1600); } if (k === 'cut') for (const x of [0, 1]) stroke(g, INK.orange, 2, [[q.X(eqGap(x)), q.y0], [q.X(eqGap(x)), q.Y(1)]], [6, 5]);
    }
    const fall = is('wall', 'tip') && slope(); if (fall && k === 'tip') say(g, `φ = ${fixed((fall / r) ** 2 / 4 / W.NM, 2)} eV from the slope`, q.X(xr[1]) - 6, q.Y(yr[1]) + 20, { size: 13, align: 'right', color: TEAL, halo: true }); else if (fall) say(g, `ten times less for every ${fixed(LN10 / fall, 3)} nm`, q.X(0) + 8, q.Y(yr[0]) - 9, { size: 13, color: TEAL, halo: true });
    if (!fresh) { const v = value(), d = { x: at / r, y: v }; if (inside(d)) ring(g, q.X(at), q.Y(y(d))); }
  }
  const ring = (g, x, y) => { g.strokeStyle = TEAL; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.stroke(); };
  const eqGap = n => (n + 0.5) * Math.PI / kap(1);                                                                          // 12.2: 2kL, and a quarter turn back at each bounce, make n whole turns

  // ---------- The white sheet
  function equations() {
    const out = [], add = (name, num, star, ...l) => out.push({ name, num, star, lines: l }), k = scene(), T = canCount() && k !== 'leak' ? Math.exp(lnT()) : null;
    const l = (code, want, got, ok, how = '', wait = 'press “Measure”') => ({ code, res: got === null ? '?' : want, got, wait, ok, how }), close = (a, b, e) => Math.abs(Math.log(a / b)) < e, FRONT = 'without the number in front. Here, it’s between ¼ and 4'; let small, said = 'The left number comes from the equation, and the one on black from the lab.';
    const fall = (per, wait, num) => { const q = slope(); return l('\\Delta d=\\frac{\\ln 10}{2\\kappa}', fixed(LN10 / per, 3) + ' nm', q ? fixed(LN10 / q, 3) + ' nm' : null, q && close(q, per, 0.03), q ? close(q, per, 0.03) ? 'for ten times less' : 'this one needs thick walls' : '', wait); };
    if (k === 'wall') {
      const x = T ? eqExact(s.d, s.V, s.E) : 1, a = T ? eqThick(s.d, s.V, s.E) : 1, kd = kap(s.V - s.E) * s.d; add('One flat wall', '9.4', false, l('\\frac1T=1+\\frac{V_0^2\\sinh^2\\kappa d}{4E(V_0-E)}', chance(x), T && chance(T), T && close(x, T, 0.01)));
      add('A thick wall', '9.5', true, l('T\\simeq\\frac{16E(V_0-E)}{V_0^2}\\,e^{-2\\kappa d}', a > 1 ? 'over 100%' : chance(a), T && chance(T), T && close(a, T, 0.05), T ? close(a, T, 0.05) ? `κd = ${plain(kd, 1)}` : `κd is only ${plain(kd, 1)}. This one needs a thick wall` : ''));
      add('Ten times less', 'from 9.5', false, fall(2 * kap(s.V - s.E), 'three thicknesses')); add('The wavelength', '1.6', false, l('\\lambda=\\frac{h}{\\sqrt{2mE}}', fixed(2 * Math.PI / kap(s.E), 2) + ' nm', T && waved ? fixed(behind(), 2) + ' nm' : null, T && waved && close(2 * Math.PI / kap(s.E), behind(), 0.01), T && waved ? 'the lab: behind the wall' : '', 'press “Read the wave”'));
      small = '★ the one to remember. (9.5) is equation 5 of lecture 9. κ says how fast the wave fades: κ = √(2m(V₀ − E))/ħ.';
    } else if (k === 'tip') {
      const q = slope(), r = q && q / s.ruler, per = 2 * kap(s.phi), wait = 'two distances', wrong = s.ruler > 1, want = x => wrong ? '?' : x; add('The current', '10.4', true, l('I\\propto V\\,e^{-2\\kappa d}', want(fixed(per, 1) + ' per nm'), r ? fixed(r, 1) + ' per nm' : null, r && close(r, per, 0.03), r ? '2κ, the slope of the line' : '', wait), l('e^{2\\kappa\\cdot 0.1\\,\\text{nm}}', want(fixed(Math.exp(per / 10), 1) + ' times'), r ? fixed(Math.exp(r / 10), 1) + ' times' : null, r && close(r, per, 0.03), r ? 'for each 0.1 nm closer' : '', wait));
      add('The work function', '10.6', false, l('\\phi=\\frac{\\hbar^2}{8m}\\left(\\frac{d\\ln I}{dd}\\right)^2', want(fixed(s.phi, 2) + ' eV'), r ? fixed(r * r / 4 / W.NM, 2) + ' eV' : null, r && close(r * r / 4 / W.NM, s.phi, 0.05), r ? wrong ? 'by the wrong scale' : 'on the left: what the metal really has' : '', wait));
      small = '★ the one to remember. (10.4) is equation 4 of lecture 10. φ is the work function: what’s missing to leave the metal. The lab draws the line through its first and its last dot.';
    } else if (k === 'glass') {
      const x2 = s.F > 0 ? W.OXIDE.phi / s.F : Infinity, G = eqArea(s.F, s.ox), got = T && -lnT(); add('The end of the wall', '11.7', false, l(x2 < s.ox ? 'x_2=\\frac{\\Phi}{e\\mathcal E}' : 'x_2=d', fixed(Math.min(x2, s.ox), 1) + ' nm', T && fixed(ends(), 1) + ' nm', T && Math.abs(ends() - Math.min(x2, s.ox)) < 0.06));
      add('Twice the area under κ', '11.2', true, l('-\\ln T\\simeq2\\!\\int_0^{x_2}\\!\\!\\kappa(x)\\,dx', fixed(G, 1), T && fixed(got, 1), T && Math.abs(got - G) < Math.log(4), T ? FRONT : ''));
      if (x2 < s.ox) add('The current', '11.8', false, l('J=A\\,\\mathcal E^2e^{-B/\\mathcal E}', big(eqJ(s.F)) + ' A/m²', T && big(amps()) + ' A/m²', T && close(eqJ(s.F), amps(), Math.log(4)), T ? 'the chance in it has no number in front' : '')); else if (s.F < 1e-9) add('How long it stays', '11.5', false, l('\\frac1\\tau\\simeq10^{15}\\,\\text{s}^{-1}\\cdot T', long(Math.exp(G) / W.KNOCKS), T && long(1 / (W.KNOCKS * T)), T && Math.abs(got - G) < Math.log(4), T ? 'knocks per second, times the chance per knock' : ''));
      small = '★ the one to remember. (11.2) is equation 2 of lecture 11. In glass, an electron moves as if it had 0.42 of its mass, and Φ is 3.1 eV.';
    } else if (k === 'alpha') {
      const G = eqG(s.atom, s.Ea), got = T && -lnT(); add('The end of the wall', '11.3', false, l('b=\\frac{2Ze^2}{4\\pi\\varepsilon_0E}', fixed(eqB(s.atom, s.Ea), 1) + ' fm', T && fixed(farEnd(), 1) + ' fm', T && Math.abs(farEnd() - eqB(s.atom, s.Ea)) < 0.1));
      add('Twice the area under κ', '11.2, 11.4', true, l('-\\ln T\\simeq2G=2\\!\\int_a^b\\!\\!\\kappa(r)\\,dr', fixed(G, 1), T && fixed(got, 1), T && Math.abs(got - G) < Math.log(4), T ? FRONT : '')); add('Knocks, times the chance', '11.5', false, l('t_{1/2}=\\ln2\\cdot\\frac{2a}{v\\,T}', long(eqHalf(s.atom, s.Ea)), T && long(half()), T && close(half(), eqHalf(s.atom, s.Ea), Math.log(4)), T ? near(s.Ea, W.NUCLEI[s.atom].E) ? `measured: ${s.atom === 'U' ? '4.5 billion years' : '0.3 μs'}` : 'again without the number in front' : ''));
      small = '★ the one to remember. (11.4) is (11.2) for this wall. a is the edge of the nucleus, and v is the speed inside. Lengths are in fm: a millionth of a nanometre.';
    } else if (k === 'leak') {
      const G = eqWidth(s.w, peak().at / 1000), tau = W.HBAR / G, t = life(), done = known(); add('One level that leaks', '12.7', false, l('\\tau=\\frac{\\hbar}{\\Gamma}', digits(tau, 3) + ' ps', done ? digits(t, 3) + ' ps' : null, done && close(t, tau, 0.06), done ? 'the lab: when 37% are left, that’s 1/e' : '', s.t > 9.99 ? 'more than 10 ps' : s.t ? 'wait for 37%' : 'let it go'), l('|\\langle r|U(t)|r\\rangle|^2=e^{-t/\\tau}', share(Math.exp(-s.t / tau)), s.t ? share(left()) : null, Math.abs(left() - Math.exp(-s.t / tau)) < 0.02, '', 'let it go'));
      add('Knocks, times the chance', '12.5', false, l('\\Gamma=2\\cdot\\frac{\\hbar v}{2L_{\\text{eff}}}\\,T_1', fixed(G, G < 0.2 ? 3 : 2) + ' meV', done ? fixed(W.HBAR / t, G < 0.2 ? 3 : 2) + ' meV' : null, done && close(W.HBAR / t, G, 0.06), done ? 'the lab: ħ over the lifetime' : '', s.t > 9.99 ? 'more than 10 ps' : s.t ? 'wait for 37%' : 'let it go')); small = '(12.7) is equation 7 of lecture 12. The well counts as a bit wider, because the wave enters each wall: Leff = L + 2/κ.';
      if (!done && s.t > 9.99) { out[0].lines[0].res = digits(tau, 3) + ' ps'; out[1].lines[0].res = fixed(G, G < 0.2 ? 3 : 2) + ' meV'; }       // it stays longer than the lab can watch
    } else {
      const b = found(), g = wide(), cut = k === 'cut', one = T && alone(), eq1 = cut ? eqExact(0.5, 2, 1) : eqExact(s.w, W.GAAS.V, s.Eg / 1000, W.GAAS.mass), none = 'sweep over a peak'; add(cut ? 'One half alone' : 'One wall alone', '9.4', false, l('\\frac1{T_1}=1+\\frac{V_0^2\\sinh^2\\kappa d}{4E(V_0-E)}', chance(eq1), one && chance(one), one && close(one, eq1, 0.01)));
      add('In step', '12.3', false, l('T_{\\max}=\\frac{T_1T_2}{(1-\\sqrt{R_1R_2})^2}', '100%', b && chance(Math.exp(b.y)), b && b.y > Math.log(0.97), b ? 'for two equal walls' : '', none));
      if (cut) add('The best gap', '12.2', false, l('\\theta=2kL-\\pi=2\\pi n', fixed(eqGap(b && b.x > 0.6 ? 1 : 0), 3) + ' nm', b && fixed(b.x, 3) + ' nm', b && Math.abs(b.x - eqGap(b.x > 0.6 ? 1 : 0)) < 0.002, b ? 'here, each bounce turns the hand back by a quarter' : '', none));
      else { const G = b && eqWidth(s.w, b.x / 1000), far = b && Math.abs(s.Eg - b.x) > 12 * G; add('The width', '12.5', false, l('\\Gamma=2\\cdot\\frac{\\hbar v}{2L_{\\text{eff}}}\\,T_1', b ? fixed(G, G < 0.2 ? 3 : 2) + ' meV' : '', b && g ? fixed(g, G < 0.2 ? 3 : 2) + ' meV' : null, g && close(g, G, 0.06), b && g ? 'with T₁ at the peak' : '', none)); if (b) { const q = eqPeak(s.Eg, b.x, G); add('The peak', '12.4', true, l('T(E)=\\frac{\\Gamma_L\\Gamma_R}{(E-E_r)^2+\\Gamma^2/4}', chance(q), far ? null : chance(T), !far && Math.abs(q - T) < 0.03, far ? '' : 'at your energy', 'go to the peak')); } }
      small = cut ? '(12.3) is equation 3 of lecture 12. T₁ and T₂ are the chances of the two halves, and R is 1 − T.' : '★ the one to remember. (12.4) is equation 4 of lecture 12. Electrons in gallium arsenide move as if they had 0.067 of their mass.'; if (!b && !cut) small = small.replace('★ the one to remember. ', '');
    }
    return { out, say: said, small };
  }

  // ---------- The loop of the page
  const refresh = () => { dirty = true; wake(); }, wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const SPEED = { wall: 7, tip: 6, glass: 7, alpha: 7, gaas: 8, cut: 9, leak: 7 };                                         // s for the whole way
  function tick(t) {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (playing) { const k = main(), q = KNOBS[k], was = s[k]; fresh = false; s[k] = Math.min(q.max, was + (q.max - q.min) * dt / SPEED[scene()]); if (k !== 't') trace(was, s[k]); if (s[k] >= q.max - 1e-9) { s[k] = q.max; playing = false; if (k !== 't') measure(); home(); } dirty = true; }
    if (dirty) { dirty = false; draw(); showSettings(); drawCurve(); readings(); if (!eqTimer) eqTimer = setTimeout(() => { eqTimer = 0; LabKit.writeSheet(equations()); remember(); }, playing ? 160 : 40); }
    if ((playing || dirty) && !raf) raf = requestAnimationFrame(tick);
  }
  const home = () => { const b = is('gaas', 'cut') && found(); if (b) s[main()] = b.x; };                                  // after a sweep, the lab goes back to the first peak
  function play(on) { const k = main(), q = KNOBS[k]; if (on && (s[k] >= q.max - 1e-9 || is('gaas', 'cut') && !paused)) s[k] = q.min; paused = !on && playing; if (on && still.matches) { const was = s[k]; s[k] = q.max; fresh = false; if (k !== 't') { trace(was, q.max); measure(); } home(); on = false; } playing = on; refresh(); }
  const quiet = () => { playing = paused = false; show = { eq: false, exact: false, zoom: false }; };
  function open(exp, two) { quiet(); s.exp = exp; if (two) s.two = two; s.t = 0; fresh = !(dots[scene()] || []).some(d => d.key === other() && Math.abs(d.x - s[main()]) < 1e-9); refresh(); }

  // The address holds the settings, so that a teacher can send them to the students. A reload keeps the dots, too
  const TEXT = { exp: ['wall', 'tip', 'glass', 'alpha', 'two'], two: ['gaas', 'cut', 'leak'], atom: ['U', 'Po'] }, RUN = 'run ' + location.pathname;
  function remember() { if (playing) return; try { const x = {}; for (const k in start) if (s[k] !== start[k]) x[k] = typeof s[k] === 'number' ? Number(s[k].toFixed(4)) : s[k]; const u = new URLSearchParams(x).toString(); history.replaceState(null, '', u ? '?' + u : location.pathname); sessionStorage.setItem(RUN, JSON.stringify({ dots, fresh, waved, twice })); } catch { /* not allowed in some frames */ } }
  function recall() { const u = new URLSearchParams(location.search); for (const k in TEXT) if (TEXT[k].includes(u.get(k))) s[k] = u.get(k); if (u.get('ruler') === '2') s.ruler = 2; for (const k in KNOBS) { const v = number(u.get(k) || ''); if (Number.isFinite(v)) s[k] = cap(v, KNOBS[k].min, KNOBS[k].max); } s.E = Math.min(s.E, s.V - 0.1); try { const x = LabKit.again && JSON.parse(sessionStorage.getItem(RUN)); if (x) { Object.assign(dots, x.dots); ({ fresh, waved, twice } = x); } } catch { /* then without them */ } }

  // ---------- Hands on
  for (const key of Object.keys(KNOBS)) { if (!$(key)) continue; $(key + '-r').addEventListener('input', e => { playing = false; set(key, +e.target.value, true); }); $(key).addEventListener('change', e => { playing = false; set(key, number(e.target.value)); e.target.value = KNOBS[key].show(s[key]); }); }
  document.querySelector('.shapes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.exp); });
  const on = (list, act, stop = true) => { for (const b of document.querySelectorAll(list)) b.addEventListener('click', () => { if (stop) playing = false; act(b.dataset); refresh(); }); };
  on('[data-two]', d => open('two', d.two)); on('[data-set]', d => { for (const x of d.set.split(' ')) { const [k, v] = x.split('='); s[k] = TEXT[k] ? v : +v; if (k === 'atom') s.Ea = W.NUCLEI[v].E; if (k === 'w') { s.t = 0; paused = false; } } if (!/^ruler/.test(d.set)) { fresh = false; measure(); } }); on('[data-show]', d => { show[d.show] = !show[d.show]; }, false);
  on('#measure', () => { fresh = false; measure(); }); on('#top', () => { const b = found(); if (b) { s[main()] = b.x; fresh = false; } }); on('#wipe', () => { dots[scene()] = []; fresh = true; waved = twice = false; }); on('#wave', () => { fresh = false; waved = true; measure(); });
  $('go').addEventListener('click', () => play(!playing)); const slide = f => { playing = false; const q = KNOBS[main()]; set(main(), q.min + (q.max - q.min) * cap(f, 0, 1), true); }, at = () => { const q = KNOBS[main()]; return (s[main()] - q.min) / (q.max - q.min); }; $('left').addEventListener('click', () => slide(at() - 0.02)); $('right').addEventListener('click', () => slide(at() + 0.02)); $('clock').addEventListener('input', e => slide(+e.target.value / 1000));
  drag('curve', x => { if (!now) return; const { xr, q } = now, f = cap((x - q.x0) / (q.x1 - q.x0), 0, 1), r = is('tip') ? s.ruler : 1, k = KNOBS[main()], v = (xr[0] + f * (xr[1] - xr[0])) / r; playing = false; set(main(), Math.round(v / k.step) * k.step, true); });

  LabKit.taskBar(({ exp, ...rest }) => { quiet(); Object.assign(s, start, { exp }, rest); for (const k in dots) dots[k] = []; fresh = true; waved = twice = false; if (rest.ready) { delete s.ready; fresh = false; measure(); } refresh(); }, true);
  const sizes = new ResizeObserver(list => { for (const e of list) LabKit.boxes.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); refresh(); }); sizes.observe($('space')); sizes.observe($('curve'));
  LabKit.texOnPage(); recall(); refresh(); document.fonts?.ready.then(refresh);
  window.lab = { s, equations, dots, set, get fresh() { return fresh; }, get playing() { return playing; } };       // for checks in the console
})();
