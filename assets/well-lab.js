// Lab 1: the page. The engine solves the well; here are the settings, the picture, the graphs and the equations to compare with.
(() => {
  const { $, INK, neat, plain, fixed, sig, percent, number, put, fill, tex, sheet, stroke, area, dot, arrow, say, ticks, drag } = LabKit, W = WellEngine;
  const start = { exp: 'fit', L: 10, V0: 0, mb: 0.067, E: 20, at: 0, dep: -70, F: 0, aim: 2, hw: 168.4, F0: 0.1, T: 1, S: 0 };
  const s = { ...start }, still = matchMedia('(prefers-reduced-motion: reduce)');
  const NAMES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], LEVEL = [INK.blue, INK.violet, INK.soft];
  let see = 'chance', tab = { layer: '1', tilt: '1', light: 'time' }, withEq = false, playing = false, now = 1, raf = 0, last = 0;
  let found = new Set(), seen = new Set(), whole = false, dirty = true, eqTimer = 0;
  const is = (...list) => list.includes(s.exp), cap = (v, a, b) => Math.min(b, Math.max(a, v)), perfect = () => !s.V0;

  // ---------- What the engine has solved, kept until the memory is full
  // `held` has the levels that the well holds: below the lower wall. `all` also has waves above the walls, in a wide box
  // around the well, because light and the sums of 21.2 need them.
  const kept = { held: new Map(), all: new Map() };
  function solve(push = {}, kind = 'held') {
    const all = kind === 'all', o = { L: s.L, V0: s.V0 || Infinity, mb: s.V0 ? s.mb : 0.067, ...push }, key = JSON.stringify([o.L, s.V0, o.mb, o.field, o.at, o.depth]), box = kept[kind];
    if (!box.has(key)) { if (box.size > (all ? 8 : 400)) box.clear(); const w = W.build(all ? { ...o, outer: room() } : { ...o, open: true }); box.set(key, { w, list: perfect() ? W.levels(w, all ? 8 : 4) : W.levels(w, all ? 40 : 9, all ? s.V0 + 300 : undefined) }); }
    return box.get(key);
  }
  const room = () => { if (perfect()) return 0; const l = solve().list, E = l[l.length - 1].E; return Math.min(70, Math.max(25, 3.2 / Math.sqrt(s.mb * (s.V0 - E) / W.C))); };      // a level close to the top reaches far out
  const lit = () => s.S ? { field: s.S } : {}, flat = () => solve(), push = () => is('layer') ? { at: s.at, depth: s.dep } : is('tilt') ? { field: s.F } : is('light') ? lit() : {};
  const bent = () => is('light') ? many() : solve(push()), many = () => solve(lit(), 'all'), bound = () => perfect() ? 8 : solve(lit()).list.length, lonely = () => is('light') && bound() < 2;
  const shift = (q, n) => q.list[n] && flat().list[n] ? q.list[n].E - flat().list[n].E : NaN;
  const place = q => W.bracket(q.w, q.list[0].wave, x => x, q.list[0].wave), gap = (q, n = 1) => q.list[n] ? q.list[n].E - q.list[0].E : NaN;
  const wavelength = meV => 1239.842 / meV;                                    // in μm

  // ---------- Settings
  const top = () => { const l = flat().list; return perfect() ? 1.27 * l[2].E : s.V0 * 1.13; };        // the top of the picture
  const KNOBS = {
    E: { min: () => 0, max: () => perfect() ? Math.ceil(top()) : s.V0, step: 0.5, show: v => plain(v, 1) }, at: { min: () => 0.15 - s.L / 2, max: () => s.L / 2 - 0.15, step: 0.05, show: v => plain(v, 2) },
    dep: { min: () => -100, max: () => 100, step: 5, show: v => plain(v, 1) }, F: { min: () => -20, max: () => 20, step: 0.5, show: v => plain(v, 2) },
    hw: { min: () => 5, max: () => perfect() ? Math.ceil(1.1 * gap(flat(), 2)) : Math.ceil(s.V0), step: 0.1, show: v => plain(v, 1) }, F0: { min: () => 0.02, max: () => 2, step: 0.01, show: v => plain(v, 2) },
    T: { min: () => 0.25, max: () => 4, step: 0.25, show: v => plain(v, 2) }, L: { min: () => 4, max: () => 20, step: 0.5, show: v => plain(v, 1) } };
  const log = { F0: true };                                                   // this slider goes by ratio
  const toBar = (k, v) => log[k] ? 1000 * Math.log(v / KNOBS[k].min()) / Math.log(KNOBS[k].max() / KNOBS[k].min()) : v;
  const fromBar = (k, v) => log[k] ? Number((KNOBS[k].min() * (KNOBS[k].max() / KNOBS[k].min()) ** (v / 1000)).toPrecision(2)) : v;

  function set(key, v, typed = false) {
    const q = KNOBS[key]; if (q) { if (!Number.isFinite(v)) return refresh(); v = cap(v, q.min(), q.max()); }
    if (key === 'E') { // close to a level, the energy snaps into place, but not on the way out
      const l = flat().list.find(a => typed ? Math.abs(a.E - v) < 0.5 : (Math.abs(a.E - v) < 0.0035 * top() && Math.abs(a.E - v) < Math.abs(a.E - s.E)) || (a.E - v) * (a.E - s.E) < 0 && Math.abs(v - s.E) < 0.02 * top()); if (l) { v = l.E; found.add(l.n); }
    }
    s[key] = v;
    if (key === 'hw') s.aim = 0;
    if (['L', 'V0', 'mb'].includes(key)) { found.clear(); clear(); if (is('fit')) s.E = 0; for (const k of ['at', 'E']) s[k] = cap(s[k], KNOBS[k].min(), KNOBS[k].max()); }
    if (key === 'dep') clear();
    if (['L', 'V0', 'mb', 'S', 'aim'].includes(key)) tune();
    if (is('light') && key !== 'see' && !playing) now = s.T;
    visit(); refresh();
  }
  const tune = () => { if (!s.aim) return; if (bound() < s.aim) s.aim = 2; const g = gap(bent(), s.aim - 1); if (Number.isFinite(g)) s.hw = Number(g.toFixed(1)); else { s.aim = 2; s.hw = Number(gap(bent(), 1).toFixed(1)) || s.hw; } };
  const target = () => { const l = bent().list.slice(0, Math.max(2, bound())); let best = 1; for (let n = 1; n < l.length; n++) if (Math.abs(gap(bent(), n) - s.hw) < Math.abs(gap(bent(), best) - s.hw)) best = n; return best; };

  // The graph only shows where the student has been: E, the place of the layer, or the field, in 160 boxes
  const range = () => is('fit') ? [0, KNOBS.E.max()] : is('layer') ? [-s.L / 2, s.L / 2] : [-20, 20], value = () => is('fit') ? s.E : is('layer') ? s.at : s.F;
  const box = v => { const [a, b] = range(); return Math.round(160 * (v - a) / (b - a)); }, unbox = j => { const [a, b] = range(); return a + (b - a) * j / 160; };
  let came = null;
  const clear = () => { seen.clear(); whole = false; came = null; };
  function visit() { if (is('light')) return; const j = box(value()); if (playing && came !== null) for (let i = Math.min(j, came); i <= Math.max(j, came); i++) seen.add(i); seen.add(j); came = j; }

  // ---------- The wave at an energy that may not fit: one walk from the left
  function trial() {
    const { w, list } = flat(), l = list.find(a => Math.abs(a.E - s.E) < 1e-6), wave = l ? l.wave : new Float64Array(w.N + 1); if (!l) W.walk(w, Math.max(s.E, 1e-6), wave);
    let most = 0; const a = w.out, b = w.N - w.out; for (let j = a; j <= b; j++) most = Math.max(most, Math.abs(wave[j]));
    let half = NaN; for (let j = a + 2; j < b; j++) if (wave[j] * wave[j + 1] <= 0 && w.x[j + 1] - w.x[a] > 0.3) { const first = w.x[j] + w.h * wave[j] / (wave[j] - wave[j + 1]); half = perfect() ? first - w.x[a] : NaN; break; }
    if (l && perfect()) half = s.L / l.n;
    return { w, wave, most, l, miss: l ? 0 : wave[b] / most, half };
  }
  const missAt = E => { const { w } = flat(); if (trialAt.length <= w.N) trialAt = new Float64Array(w.N + 1); const v = W.miss(w, Math.max(E, 1e-6), trialAt); return perfect() ? v : v / (1 + Math.abs(v)); };
  let trialAt = new Float64Array(9000), missKey = '', missList = [];
  const misses = () => { const key = [s.L, s.V0, s.mb].join(); if (key !== missKey) { missKey = key; missList = Array.from({ length: 161 }, (_, j) => missAt(unbox(j))); } return missList; };

  // ---------- Light: the run for the settings, and a sweep over the colours
  let run = null, runKey = '', sweep = null, before = null;
  function shine() {
    const key = JSON.stringify([s.L, s.V0, s.mb, s.S, s.hw, s.F0, s.T]);
    if (key !== runKey) { runKey = key; const q = many(); run = W.shine(q.w, q.list, { photon: s.hw, field: s.F0, time: s.T, samples: 500, perSwing: s.V0 ? 32 : 48 }); }
    return run;
  }
  const index = (r, t) => { let a = 0, b = r.t.length - 1; while (b - a > 1) { const c = (a + b) >> 1; r.t[c] <= t ? a = c : b = c; } return t >= r.t[b] ? b : a; };
  const chance = (r, j, n) => r.re[j] && n < r.re[j].length ? r.re[j][n] ** 2 + r.im[j][n] ** 2 : 0;
  function sweeping() { // a few colours in each frame
    const f = target(), key = JSON.stringify([s.L, s.V0, s.mb, s.S, s.F0, s.T, f]); if (!f) return null;
    if (!sweep || sweep.key !== key) {
      const mid = gap(bent(), f), wide = 14, half = s.T > 2 ? 112 : 56; if (sweep && sweep.done && sweep.f === f && sweep.T !== s.T && sweep.F0 === s.F0) before = sweep; else if (sweep && sweep.T === s.T) before = null;
      sweep = { key, f, T: s.T, F0: s.F0, mid, wide, half, x: Array.from({ length: 2 * half + 1 }, (_, j) => mid + wide * (j / half - 1)), y: [], done: false };
    }
    if (!sweep.done) { const q = many(), few = q.list.slice(0, s.V0 ? 10 : 6); for (const t0 = performance.now(); performance.now() - t0 < 12 && sweep.y.length < sweep.x.length;) { const r = W.shine(q.w, few, { photon: sweep.x[sweep.y.length], field: s.F0, time: s.T, samples: 1, perSwing: 24 }); sweep.y.push(chance(r, r.t.length - 1, f)); } sweep.done = sweep.y.length === sweep.x.length; }
    return sweep;
  }

  // ---------- Showing the settings, the readings and the note
  const press = (list, on) => { for (const b of document.querySelectorAll(list)) b.setAttribute('aria-pressed', on(b)); };
  function showSettings() {
    $('lab').dataset.exp = s.exp;
    for (const el of document.querySelectorAll('[data-in]')) el.hidden = !el.dataset.in.split(' ').includes(s.exp);
    for (const [k, q] of Object.entries(KNOBS)) {
      const bar = $(k + '-r'), input = $(k); if (log[k]) { bar.min = 0; bar.max = 1000; bar.step = 1; } else { bar.min = q.min(); bar.max = q.max(); bar.step = q.step === 0.5 && k === 'E' ? 0.5 : q.step; }
      bar.value = toBar(k, s[k]); fill(bar); if (document.activeElement !== input) input.value = q.show(s[k]);
    }
    press('.shapes button', b => b.dataset.exp === s.exp); press('[data-see]', b => b.dataset.see === see); press('[data-tab]', b => b.dataset.tab === tab[s.exp]);
    press('[data-V0]', b => +b.dataset.v0 === s.V0); press('[data-dep]', b => +b.dataset.dep === s.dep); press('[data-F]', b => +b.dataset.f === s.F); press('[data-S]', b => +b.dataset.s === s.S);
    $('space-note').setAttribute('aria-live', playing ? 'off' : 'polite'); press('[data-aim]', b => b.dataset.aim === 'off' ? Math.abs(s.hw - gap(bent(), 1) - 4.1) < 0.08 : +b.dataset.aim === s.aim); press('[data-mb]', b => +b.dataset.mb === s.mb);
    document.querySelector('[data-aim="3"]').disabled = is('light') && bound() < 3;
    $('of-mass').hidden = perfect(); $('key-eq').setAttribute('aria-pressed', withEq); $('all').hidden = is('light') || whole; $('key-eq').hidden = is('light') && tab.light === 'colour' && !sweep;
    const [name, by] = { fit: ['Energy', 'Turn the energy up'], layer: ['Place of the layer', 'Move the layer across'], tilt: ['Field', 'Rock the floor'], light: ['Time', 'Play'] }[s.exp];
    put($('scrub-name'), name); put($('go'), playing ? 'Pause' : by);
    put($('graph-name'), { fit: 'At the right wall', layer: 'Shift of', tilt: 'Shift of', light: `Chance in level ${NAMES[target()] || 'two'}` }[s.exp]);
  }
  function clock() {
    const bar = $('clock'), [a, b, v, text] = is('light') ? [0, s.T, now, fixed(now, 2) + ' ps'] : [...range(), value(), is('fit') ? plain(s.E, 1) + ' meV' : is('layer') ? plain(s.at, 2) + ' nm' : plain(s.F, 1) + ' mV/nm'];
    bar.value = 1000 * (v - a) / (b - a); bar.style.setProperty('--from', (is('layer', 'tilt') ? Math.min(50, bar.value / 10) : 0) + '%'); bar.style.setProperty('--at', (is('layer', 'tilt') ? Math.max(50, bar.value / 10) : bar.value / 10) + '%'); put($('clock-out'), text);
  }
  function rows(list) { const html = list.map(([a, b, c = '']) => `<tr class="${c}"><th scope="row">${a}</th><td>${b}</td></tr>`).join(''), t = $('reads').tBodies[0]; if (t.dataset.now !== html) { t.dataset.now = html; t.innerHTML = html; } }
  const meV = v => Number.isFinite(v) ? sig(v) + ' meV' : 'none', by = v => !Number.isFinite(v) ? 'not in this well' : Math.abs(v) < 0.005 ? '0 meV' : fixed(v, 2) + ' meV';
  const light = v => Number.isFinite(v) ? `${sig(v)} meV, ${sig(wavelength(v))} μm` : 'none';
  function readings() {
    const q = bent(), a = flat();
    if (is('fit')) {
      const t = trial(), up = t.wave[t.w.N - t.w.out] > 0;
      rows([['Energy', meV(s.E)], ...(perfect() ? [['Half a wave is', Number.isNaN(t.half) ? 'longer than the well' : fixed(t.half, 1) + ' nm']] : []),
        ['At the right wall', t.l ? 'it fits' : perfect() ? 'misses by ' + percent(Math.abs(t.miss), 0) : 'runs off, ' + (t.wave[t.w.N] > 0 ? 'up' : 'down'), t.l ? 'fit' : 'zero'], ...(t.l && !perfect() ? [['Chance to be in the walls', percent(W.inWalls(t.w, t.wave))]] : []),
        ['Levels found', found.size ? [...found].sort().map(n => NAMES[n - 1]).join(', ') : 'none yet']]);
      put($('space-note'), t.l ? `It fits. This is level ${NAMES[t.l.n - 1]}${perfect() ? `: ${t.l.n === 1 ? 'one half wave' : NAMES[t.l.n - 1] + ' half waves'} from wall to wall` : ', and its wave fades in both walls'}.` : s.E < 0.01 && perfect() ? 'With no energy, the wave doesn’t bend. It’s a straight line, and it misses.' : perfect() ? `The wave starts at zero on the left. On the right, it has to be zero again, but it ends ${Math.abs(t.miss) > 0.02 ? '' : 'a little '}${up ? 'above' : 'below'} zero.` : 'Inside the right wall, the wave has to fade. Here, it runs off instead.');
    } else if (is('layer')) {
      const c = n => a.list[n] ? percent(W.inLayer(a.w, a.list[n].wave, s.at)) : 'not in this well';
      const move_ = n => q.list[n] && !a.list[n] ? 'only with the layer' : by(shift(q, n));
      rows([['Shift of level one', move_(0), 'one'], ['Shift of level two', move_(1), 'two'], ['Shift of level three', move_(2)], ['In the layer, level one', c(0)], ['In the layer, level two', c(1)], ['Light, one to two', light(gap(q))], ['without the layer', light(gap(a))]]);
      put($('space-note'), !s.dep ? 'No layer yet: the well is plain gallium arsenide.' : `One layer, ${plain(W.LAYER, 2)} nm thick. Its floor is ${plain(Math.abs(s.dep), 0)} meV ${s.dep < 0 ? 'lower' : 'higher'}.${zoomed()}`);
    } else if (is('tilt')) {
      rows([['Shift of level one', by(shift(q, 0)), 'one'], ['Shift of level two', by(shift(q, 1)), 'two'], ['Average place', fixed(place(q), 2) + ' nm'], ['Share of level two', s.F ? a.list[1] ? percent(W.bracket(q.w, a.list[1].wave, x => 1, q.list[0].wave) ** 2) : 'not in this well' : '0%'], ['Light, one to two', light(gap(q))]]);
      put($('space-note'), !s.F ? 'The floor is flat.' : `From wall to wall, the floor rises by ${plain(Math.abs(s.F) * s.L, 0)} meV to the ${s.F > 0 ? 'right' : 'left'}. The white mark is the average place.${lost()}${zoomed()}`);
    } else if (lonely()) {
      rows([['Levels in this well', 'one']]); put($('space-note'), 'This well holds only one level, so light has no second level to lift the electron to. Make it wider.');
    } else {
      const r = shine(), j = index(r, now), f = target(), off = s.hw - gap(q, f);
      rows([['Up to level ' + (NAMES[f] || 'two'), meV(gap(q, f))], ['One photon brings', light(s.hw)], ['Out of step by', Math.abs(off) < 0.06 ? 'nothing' : plain(Math.abs(off), 1) + ' meV' + (off > 0 ? ' too much' : ' too little')],
        ['Chance in level one', percent(chance(r, j, 0)), 'one'], ['Chance in level two', percent(chance(r, j, 1), 2), 'two'], ['Chance in level three', bound() < 3 ? 'not in this well' : percent(chance(r, j, 2), 2)]]);
      put($('space-note'), `After ${fixed(now, 2)} ps, or ${plain(now / (W.H / s.hw), 0)} swings of the light. The white mark is the average place of the electron.${over()}`);
    }
  }
  const over = () => { if (perfect()) return ''; const r = shine(), j = index(r, now); let held = 0; for (let n = 0; n < bound(); n++) held += chance(r, j, n); return held > 0.99 ? '' : ` This light also lifts part of the electron over the walls, about ${percent(1 - held, 0)} here. That part would fly away, but the lab keeps it near the well, so the chances are only rough.`; };
  const lost = () => { const n = bent().list.length; return n < Math.min(3, flat().list.length) ? ` The lower wall doesn’t hold level ${NAMES[n]} any more.` : ''; };
  let zoom = 1; const zoomed = () => zoom > 1 && is('layer', 'tilt') && (is('layer') || s.F) ? ` Shifts are drawn ${zoom} times larger.` : '';

  // ---------- The picture: energy upwards, place across
  function frame() {
    const p = sheet('space'); if (!p) return null; const { g, w, h, small } = p, hi = top(), q = bent();
    const tilt = is('tilt') ? 20 * s.L / 2 : is('light') ? Math.abs(s.S) * s.L / 2 : 0, lo = is('layer') ? -Math.max(0.05 * hi, Math.min(105, 0.24 * hi)) : -Math.max(0.05 * hi, tilt * 1.1);
    const half = Math.max(7.4, s.L / 2 + 2.6), x0 = small ? 44 : 58, x1 = w - (small ? 74 : 104), X = x => x0 + (x1 - x0) * (x + half) / (2 * half), Y = E => h - 26 - (h - 40) * (E - lo) / (hi - lo);
    return { g, w, h, small, hi, lo, half, x0, x1, X, Y, q };
  }
  let view = null;
  function drawSpace() {
    const v = view = frame(); if (!v) return; const { g, h, small, hi, lo, half, x0, x1, X, Y, q } = v, a = flat(), top_ = 14, foot = h - 26, wall = x => perfect() ? 1.2 * hi : s.V0 + floor(x);
    const rock = is('light') && (playing || now < s.T) ? Math.cos(2 * Math.PI * s.hw / W.H * now) * Math.min(0.045 * hi, 22) * Math.min(1, 0.6 + Math.log10(s.F0 / 0.1) * 0.4) : 0;
    const floor = x => is('tilt') ? s.F * x : is('light') ? s.S * x + rock * x / (s.L / 2) : 0, l = -s.L / 2, r = s.L / 2;
    // the walls and what lies under the floor
    g.save(); g.beginPath(); g.rect(x0, top_ - 4, x1 - x0, foot - top_ + 4); g.clip();
    area(g, '#2b2d33', [[X(-half), foot], [X(-half), Y(wall(l))], [X(l), Y(wall(l))], [X(l), Y(floor(l))], [X(r), Y(floor(r))], [X(r), Y(wall(r))], [X(half), Y(wall(r))], [X(half), foot]]);
    if (is('layer') && s.dep) { const e = Math.max(W.LAYER / 2, 1.6 / (X(1) - X(0))); if (s.dep < 0) area(g, '#191a1d', [[X(s.at - e), Y(0)], [X(s.at + e), Y(0)], [X(s.at + e), Y(s.dep)], [X(s.at - e), Y(s.dep)]]); area(g, 'rgba(143,208,108,.4)', [[X(s.at - e), Y(0)], [X(s.at + e), Y(0)], [X(s.at + e), Y(s.dep)], [X(s.at - e), Y(s.dep)]]); }
    stroke(g, '#8b8f99', 2, [[X(-half), Y(wall(l))], [X(l), Y(wall(l))], [X(l), Y(floor(l))]]); stroke(g, '#8b8f99', 2, [[X(r), Y(floor(r))], [X(r), Y(wall(r))], [X(half), Y(wall(r))]]);
    if (is('layer') && s.dep) { const e = Math.max(W.LAYER / 2, 1.6 / (X(1) - X(0))); stroke(g, '#8b8f99', 2, [[X(l), Y(0)], [X(s.at - e), Y(0)]]); stroke(g, '#8b8f99', 2, [[X(s.at + e), Y(0)], [X(r), Y(0)]]); stroke(g, INK.green, 2.2, [[X(s.at - e), Y(0)], [X(s.at - e), Y(s.dep)], [X(s.at + e), Y(s.dep)], [X(s.at + e), Y(0)]]); }
    else stroke(g, is('tilt', 'light') && (s.F && is('tilt') || is('light')) ? INK.green : '#8b8f99', 2.4, [[X(l), Y(floor(l))], [X(r), Y(floor(r))]]);
    g.restore();
    // the scale on the left
    for (const E of ticks(lo, hi, 5)) { if (Y(E) > foot - 6) continue; stroke(g, INK.rule, 1, [[x0 - 5, Y(E)], [x0, Y(E)]]); say(g, plain(E, 0), x0 - 9, Y(E) + 5, { color: INK.soft, size: 13, align: 'right', weight: 500 }); }
    say(g, 'meV', x0 + 6, 24, { color: INK.soft, size: 13, weight: 500 });
    for (const x of ticks(-half, half, small ? 5 : 8)) say(g, plain(x), X(x), h - 8, { color: INK.soft, size: 13, align: 'center', weight: 500 }); say(g, 'nm', x1 + 8, h - 8, { color: INK.soft, size: 13, weight: 500 });
    is('fit') ? drawTrial(v) : is('light') && !lonely() ? drawLight(v, rock) : drawLevels(v);
  }
  const lineOf = (v, w, wave, at, tall, f = y => y) => { const out = [], step = Math.max(1, Math.round(w.N / 420)); for (let j = 0; j <= w.N; j += step) { const x = w.x[j]; if (x >= -v.half && x <= v.half) out.push([v.X(x), at - tall * f(wave[j])]); } if (perfect()) out.push([v.X(s.L / 2), at - tall * f(wave[w.N])]); return out; };
  const nameAt = (v, n, E, y, color) => { say(v.g, 'level ' + NAMES[n], v.x1 + 8, y - 3, { color, size: v.small ? 13 : 15, weight: 800 }); say(v.g, (E >= 1000 ? fixed(E, 0) : sig(E)) + ' meV', v.x1 + 8, y + 13, { color: INK.white, size: v.small ? 12.5 : 14 }); };
  function drawTrial(v) {
    const { g, X, Y, x0, x1 } = v, t = trial(), tall = Math.min(46, 0.13 * v.h), y = Y(s.E), b = t.w.N - t.w.out;
    for (const l of flat().list) if (found.has(l.n) && l !== t.l && l.E < v.hi) { const at = Y(l.E); stroke(g, '#d7d9de', 1.6, [[X(-s.L / 2), at], [X(s.L / 2), at]]); g.globalAlpha = 0.4; stroke(g, LEVEL[l.n - 1] || INK.soft, 2, lineOf(v, t.w, l.wave, at, tall * Math.sqrt(s.L / 2))); g.globalAlpha = 1; if (Math.abs(at - y) > 30) nameAt(v, l.n - 1, l.E, at, LEVEL[l.n - 1] || INK.soft); }
    g.save(); g.beginPath(); g.rect(x0, 6, x1 - x0, v.h - 32); g.clip();
    stroke(g, t.l ? INK.white : INK.soft, t.l ? 2 : 1.4, [[X(-v.half), y], [X(v.half), y]], t.l ? [] : [6, 5]);
    const line = lineOf(v, t.w, t.wave, y, tall / t.most); if (!t.l && !perfect()) { const cut = line.findIndex(([x, p]) => x > X(s.L / 2) && Math.abs(p - y) > 3 * tall); if (cut > 0) line.length = cut + 1; }
    stroke(g, t.l ? LEVEL[t.l.n - 1] || INK.soft : INK.blue, 3, line); dot(g, X(-s.L / 2), y, 4, INK.white); g.restore();
    if (!t.l && perfect()) { const e = y - tall * t.wave[b] / t.most; stroke(g, INK.zero, 4, [[X(s.L / 2), y], [X(s.L / 2), e]]); dot(g, X(s.L / 2), e, 4.5, INK.zero); if (Math.abs(t.miss) > 0.05) say(g, 'misses', X(s.L / 2) + 9, (y + e) / 2 + 5, { color: INK.zero, size: 15, weight: 800, halo: true }); }
    if (!t.l && !perfect()) { const [x, p] = line[line.length - 1]; say(g, 'runs off', Math.min(x + 8, x1 - 58), cap(p, 22, v.h - 40) + 5, { color: INK.zero, size: 15, weight: 800, halo: true }); }
    if (t.l) nameAt(v, t.l.n - 1, t.l.E, y, LEVEL[t.l.n - 1] || INK.soft); else say(g, plain(s.E, 1) + ' meV', x1 + 8, y + 5, { size: v.small ? 13 : 15, weight: 800 });
  }
  function drawLevels(v) { // the levels with and without the push, and the shift between them
    const { g, X, Y, q } = v, a = flat(), list = q.list.slice(0, lonely() ? 1 : 3), px = Y(0) - Y(1), most = Math.max(0.01, ...list.map((l, n) => Math.abs(shift(q, n)) || 0));
    zoom = [10, 5, 2, 1].find(k => k * most * px < 46 && k * Math.abs(shift(q, 0)) < 0.8 * a.list[0].E) || 1; const tall = is('tilt') && s.L > 14 ? 150 : 210;
    list.forEach((l, n) => {
      const old = a.list[n], d = old ? shift(q, n) : 0, y0 = Y(old ? old.E : l.E), y = y0 - zoom * d * px, color = LEVEL[n], chance_ = see === 'chance', size = chance_ ? tall * s.L / 10 : 34 * Math.sqrt(s.L / 2), f = chance_ ? p => p * p : p => p;
      if (y > v.h - 20 || y < 0) return;
      const sign = old && W.bracket(q.w, old.wave, () => 1, l.wave) < 0 ? -1 : 1, line = lineOf(v, q.w, l.wave, y, size * (chance_ ? 1 : sign), f);
      if (Math.abs(d) > 0.02) { stroke(g, '#8b8f99', 1.4, [[X(-s.L / 2), y0], [X(s.L / 2), y0]], [5, 5]); if (is('tilt') && old) { g.globalAlpha = 0.6; stroke(g, '#8b8f99', 1.4, lineOf(v, a.w, old.wave, y, size, f), [3, 4]); g.globalAlpha = 1; } }
      if (chance_) { g.globalAlpha = 0.85; area(g, 'rgba(244,244,244,.2)', [[line[0][0], y], ...line, [line[line.length - 1][0], y]]); g.globalAlpha = 1; }
      stroke(g, INK.white, 1.6, [[X(-s.L / 2), y], [X(s.L / 2), y]]); stroke(g, color, 2.6, line);
      if (is('layer') && s.dep && chance_ && old) { const e = Math.max(W.LAYER / 2, 1.5 / (X(1) - X(0))), j = Math.round((s.at - q.w.x[0]) / q.w.h), p = y - size * l.wave[j] ** 2; area(g, INK.amber, [[X(s.at - e), y], [X(s.at - e), p], [X(s.at + e), p], [X(s.at + e), y]]); }
      if (is('tilt') && n === 0 && Math.abs(place(q)) > 0.02) { const m = X(place(q)); area(g, INK.white, [[m, y + 3], [m - 6, y + 13], [m + 6, y + 13]]); }
      nameAt(v, n, l.E, y, color);
    });
  }
  function drawLight(v, rock) { // the cloud on each level, as strong as its share, and where the electron is right now
    const { g, X, Y, q, x1 } = v, r = shine(), j = index(r, now), full = many(), tall = 200 * s.L / 10, px = Y(0) - Y(1);
    full.list.slice(0, Math.min(3, bound())).forEach((l, n) => {
      if (l.E > v.hi) return; const y = Y(l.E), p = chance(r, j, n), line = lineOf(v, full.w, l.wave, y, tall, a => a * a), strong = p < 0.0005 ? 0 : 0.12 + 0.5 * Math.sqrt(p);
      area(g, `rgba(244,244,244,${strong * 0.75})`, [[line[0][0], y], ...line, [line[line.length - 1][0], y]]); g.globalAlpha = p < 0.0005 ? 0.35 : 1; stroke(g, LEVEL[n], 2, line, p < 0.0005 ? [3, 4] : []); g.globalAlpha = 1; stroke(g, INK.white, 1.6, [[X(-s.L / 2), y], [X(s.L / 2), y]]);
      say(g, 'level ' + NAMES[n], x1 + 8, y - 3, { color: LEVEL[n], size: v.small ? 13 : 15, weight: 800 }); say(g, percent(p, p < 0.1 ? 2 : 1), x1 + 8, y + 14, { size: v.small ? 13 : 15, weight: 800 });
    });
    const f = target(), l = q.list, from = Y(l[0].E), to = Y(l[0].E + s.hw), x = X(-s.L / 2) + 18, off = Math.abs(s.hw - gap(q, f)) > 0.06; if (to > 0) { arrow(g, [x, from], [x, to], INK.amber, 3, 11); say(g, 'one photon', x + 9, from + 0.62 * (to - from) + 5, { color: INK.amber, size: 14, weight: 700, halo: true }); if (off && l[f]) stroke(g, INK.zero, 2, [[x - 9, to], [x + 9, to]]); }
    let mean = 0; const K = full.list.length; run.X ||= full.list.map(a => full.list.map(b => W.bracket(full.w, a.wave, z => z, b.wave))); for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) mean += run.X[a][b] * (r.re[j][a] * r.re[j][b] + r.im[j][a] * r.im[j][b]);
    const m = X(mean), y = Y(0) + 4; area(g, INK.white, [[m, y], [m - 7, y + 12], [m + 7, y + 12]]);
  }

  // ---------- The graph
  function axes(p, [a, b], [lo, hi], { xs, ys, xname, yname, xshow = v => plain(v), yshow = v => plain(v) }) {
    const { g, w, h, small } = p, x0 = small ? 46 : 58, x1 = w - 14, y0 = h - 24, y1 = 24, X = v => x0 + (x1 - x0) * (v - a) / (b - a), Y = v => y0 - (y0 - y1) * (v - lo) / (hi - lo);
    for (const v of ys) { stroke(g, v ? INK.rule : '#6d717b', v ? 1 : 1.4, [[x0, Y(v)], [x1, Y(v)]]); say(g, yshow(v), x0 - 8, Y(v) + 5, { color: INK.soft, size: 13, align: 'right', weight: 500 }); }
    let edge = -99; const wide = say(g, xname, x1, h - 6, { color: INK.soft, size: 13, align: 'right', weight: 500 }); for (const v of xs) { const x = X(v), t = xshow(v); if (x - edge < 30 || x > x1 - wide - 16) continue; stroke(g, '#6d717b', 1, [[x, y0], [x, y0 + 4]]); say(g, t, x, h - 6, { color: INK.soft, size: 13, align: 'center', weight: 500 }); edge = x; }
    say(g, yname, x0 - 8 > 0 ? 4 : 0, 13, { color: INK.soft, size: 13, weight: 500 }); return { ...p, X, Y, x0, x1, y0, y1 };
  }
  const visited = f => { const out = []; for (let j = 0; j <= 160; j++) if (whole || seen.has(j)) out.push([unbox(j), j]); return out.map(([x, j]) => [x, f(x, j), j]); };
  function trace(p, points, color) { let row = []; const flush = () => { if (row.length > 1) stroke(p.g, color, 2.6, row); else if (row.length) dot(p.g, ...row[0], 3.2, color); row = []; }; let was = -9; for (const [x, y, j] of points) { if (j !== was + 1) flush(); if (Number.isFinite(y)) row.push([p.X(x), p.Y(y)]); was = j; } flush(); }
  const signed = (most, n = 4) => { const t = ticks(-most, most, n); return t; };
  function drawCurve() {
    const p = sheet('curve'); if (!p) return; const { g } = p, [a, b] = range();
    if (is('fit')) {
      const y = misses(), q = axes(p, [a, b], [-1, 1], { xs: ticks(a, b, 6), ys: [0], xname: 'energy in meV', yname: perfect() ? 'how far the wave misses' : 'which way the wave runs off' }), pts = visited((x, j) => y[j]);
      say(g, perfect() ? 'ends above zero' : 'runs off, up', q.x1, q.y1 + 6, { color: INK.soft, size: 13, align: 'right', weight: 500 }); say(g, perfect() ? 'ends below zero' : 'runs off, down', q.x0 + 6, q.y0 - 6, { color: INK.soft, size: 13, weight: 500 });
      trace(q, pts, INK.blue); for (const l of flat().list) if (found.has(l.n) && l.E <= b) { dot(g, q.X(l.E), q.Y(0), 5.5, INK.white); say(g, sig(l.E), q.X(l.E), q.Y(0) - 11, { size: 14, weight: 800, align: 'center', halo: true }); }
      const t = trial(), v = t.l ? 0 : missAt(s.E); dot(g, q.X(s.E), q.Y(v), 6, t.l ? '#7fe0ca' : INK.zero); return;
    }
    if (lonely()) return say(g, 'Only one level', p.w / 2, p.h / 2, { color: INK.soft, align: 'center' });
    if (is('light')) return tab.light === 'time' ? drawTime(p) : drawColour(p);
    const kind = tab[s.exp], n = kind === 'gap' ? 0 : +kind - 1, at = x => is('layer') ? solve({ at: cap(x, KNOBS.at.min(), KNOBS.at.max()), depth: s.dep }) : solve({ field: x });
    const f = kind === 'gap' ? x => gap(at(x)) - gap(flat()) : kind === 'place' ? x => place(at(x)) : x => shift(at(x), n), eq = kind === 'gap' ? x => first(1, x) - first(0, x) : kind === 'place' ? x => leanBy(x) : is('layer') ? x => first(n, x) : x => second(n, x);
    if (kind !== 'gap' && kind !== 'place' && !flat().list[n]) return say(g, 'This well has no such level.', p.w / 2, p.h / 2, { color: INK.soft, align: 'center' });
    const size = is('layer') ? Math.max(1, Math.abs(s.dep || 70) * 2.35 * W.LAYER / s.L) : kind === 'place' ? 1.15 * Math.abs(f(20)) + 0.05 : 1.2 * Math.abs(f(20)) + 0.05, sign = is('layer') ? Math.sign(s.dep || -1) : Math.sign(f(20));
    const span = kind === 'gap' || kind === 'place' ? [-size, size] : sign < 0 ? [-size, 0.22 * size] : [-0.22 * size, size];
    const q = axes(p, [a, b], span, { xs: is('layer') ? ticks(a, b, 8) : [-20, -10, 0, 10, 20], ys: ticks(...span, kind === 'gap' || kind === 'place' ? 6 : 4), xname: is('layer') ? 'place in nm' : 'mV on each nm', yname: kind === 'place' ? 'average place in nm' : kind === 'gap' ? 'a photon needs more or less, in meV' : `shift of level ${NAMES[n]} in meV` });
    trace(q, visited(f), kind === '2' ? INK.violet : kind === '1' || kind === 'place' ? INK.blue : INK.white);
    if (withEq) { const pts = []; for (let j = 0; j <= 160; j++) pts.push([q.X(unbox(j)), q.Y(eq(unbox(j)))]); g.save(); g.beginPath(); g.rect(q.x0, q.y1 - 8, q.x1 - q.x0, q.y0 - q.y1 + 12); g.clip(); stroke(g, INK.orange, 2, pts, [6, 5]); g.restore(); }
    const v = f(value()); if (Number.isFinite(v)) { dot(g, q.X(value()), q.Y(v), 6, INK.white); say(g, fixed(v, Math.abs(v) < 0.2 || kind === 'place' ? 2 : 1), cap(q.X(value()), q.x0 + 26, q.x1 - 26), q.Y(v) + (q.Y(v) < q.y0 - 34 ? 24 : -12), { size: 15, weight: 800, align: 'center', halo: true }); }
  }
  function drawTime(p) {
    const r = shine(), f = target(), y = r.t.map((_, j) => chance(r, j, f)), most = Math.max(0.0005, ...y) * 1.2, { g } = p, q = axes(p, [0, s.T], [0, most], { xs: ticks(0, s.T, 6), ys: ticks(0, most, 3), xname: 'ps', yname: 'chance to find it there', yshow: v => plain(v * 100, 3) + '%' });
    if (withEq) stroke(g, INK.orange, 2, Array.from({ length: 161 }, (_, j) => [q.X(s.T * j / 160), Math.max(4, q.Y(weak(f, s.hw, s.T * j / 160)))]), [6, 5]);
    const j1 = index(r, now), pts = []; for (let j = 0; j <= j1; j++) pts.push([q.X(r.t[j]), q.Y(y[j])]); stroke(g, f === 1 ? INK.violet : INK.soft, 2.8, pts);
    const e = pts[pts.length - 1]; dot(g, ...e, 6, INK.white); say(g, percent(y[j1], 1), cap(e[0], q.x0 + 26, q.x1 - 26), Math.max(24, e[1] - 11), { size: 15, weight: 800, align: 'center', halo: true });
  }
  function drawColour(p) {
    const c = sweeping(); if (!c) return; const { g } = p, most = Math.max(0.0005, ...c.y, ...(before ? before.y : [])) * 1.15, q = axes(p, [c.mid - c.wide, c.mid + c.wide], [0, most], { xs: ticks(c.mid - c.wide, c.mid + c.wide, 7), ys: ticks(0, most, 3), xname: 'photon, meV', yname: `chance after ${plain(s.T, 2)} ps`, yshow: v => plain(v * 100, 3) + '%' });
    if (before) { g.globalAlpha = 0.6; stroke(g, INK.soft, 1.8, before.x.map((x, j) => [q.X(x), q.Y(before.y[j])])); g.globalAlpha = 1; say(g, `after ${plain(before.T, 2)} ps`, q.X(c.mid) + 5.4 * (q.x1 - q.x0) / 28, q.Y(Math.max(...before.y) * 0.45), { color: INK.soft, size: 13 }); }
    if (withEq) stroke(g, INK.orange, 2, Array.from({ length: 225 }, (_, j) => { const x = c.mid + c.wide * (j / 112 - 1); return [q.X(x), Math.max(4, q.Y(weak(c.f, x, s.T)))]; }), [6, 5]);
    stroke(g, c.f === 1 ? INK.violet : INK.soft, 2.8, c.y.map((y, j) => [q.X(c.x[j]), q.Y(y)])); if (Math.abs(s.hw - c.mid) < c.wide) stroke(g, INK.amber, 1.6, [[q.X(s.hw), q.y1], [q.X(s.hw), q.y0]], [4, 4]);
    if (!c.done) refresh();
  }
  function drawChain() { // the amount of the upper level, with its own turning taken out: the pieces of 22.1, one after the other
    const p = sheet('chain'); if (!p) return; if (lonely()) return; const { g, w, h } = p, r = shine(), f = target(), E = many().list[f].E, end = index(r, now), n = 22, pts = [];
    const amount = j => { const a = E * r.t[j] / W.HBAR, x = r.re[j][f], y = r.im[j][f], c = Math.cos(a), k = Math.sin(a); return [-(x * k + y * c), x * c - y * k]; };      // times i, so that a chain in step runs to the right
    const all = r.t.map((_, j) => amount(j)), size = Math.max(0.004, ...all.map(q => Math.hypot(...q))), xs = all.map(q => q[0]), ys = all.map(q => q[1]), lo = Math.min(0, ...xs), hi = Math.max(size * 0.5, ...xs), dn = Math.min(-0.1 * size, ...ys), up = Math.max(0.1 * size, ...ys), k = Math.min((w - 50) / (hi - lo), (h - 46) / (up - dn));
    const X = q => 18 + k * (q[0] - lo), Y = q => h / 2 + 8 + k * ((up + dn) / 2 - q[1]);
    for (let i = 0; i <= n; i++) { const j = Math.round(i * (r.t.length - 1) / n); if (j > end) break; pts.push(all[j]); } if (pts.length && pts[pts.length - 1] !== all[end]) pts.push(all[end]);
    for (let i = 1; i < pts.length; i++) arrow(g, [X(pts[i - 1]), Y(pts[i - 1])], [X(pts[i]), Y(pts[i])], INK.amber, 2.6, 8);
    const e = all[end]; if (Math.hypot(...e) * k > 6) stroke(g, INK.white, 1.8, [[X([0, 0]), Y([0, 0])], [X(e), Y(e)]], [5, 4]); dot(g, X([0, 0]), Y([0, 0]), 4, INK.white);
    say(g, `from start to end: ${fixed(Math.hypot(...e), 3)}, squared: ${percent(Math.hypot(...e) ** 2, 2)}`, 0, 14, { size: 14 });
  }

  // ---------- The equations of the lectures, for the sheet and the dashed curves
  const unit = () => Math.PI ** 2 * W.C / (0.067 * s.L ** 2), En = n => n * n * unit();                                             // 6.2
  const xBox = (m, n) => (m + n) % 2 ? 8 * s.L * m * n / (Math.PI ** 2 * (m * m - n * n) ** 2) : 0;                              // |⟨m|x|n⟩| in a box, 6.5
  const near = (n, x) => { const a = x - W.LAYER / 2, b = x + W.LAYER / 2, k = 2 * n * Math.PI / s.L, z = q => Math.sin(k * (q + s.L / 2)) / k; return (b - a - z(b) + z(a)) / s.L; };       // the chance to be in the layer, from 6.2
  const first = (n, x) => s.dep * (perfect() ? near(n + 1, x) : W.inLayer(flat().w, flat().list[n]?.wave || [], x));           // 21.2, first order
  const sums = {}; // the brackets of x between the flat waves. A steady voltage tilts only the well (cut), but light tilts everything (x)
  function table() {
    const key = [s.L, s.V0, s.mb].join(); if (sums.key === key) return sums; sums.key = key; const { w, list } = solve({}, 'all'), all = f => list.map(a => list.map(b => W.bracket(w, a.wave, f, b.wave)));
    if (perfect()) { sums.E = list.map((_, n) => En(n + 1)); sums.x = sums.cut = list.map((_, m) => list.map((_, n) => -xBox(m + 1, n + 1))); }
    else { const m = matched(); sums.E = list.map((l, n) => m[n] ? m[n][0] : l.E); sums.x = all(x => x); sums.cut = all(x => cap(x, -s.L / 2, s.L / 2)); }      // the levels from 6.7 or 6.9, the waves from the lab
    return sums;
  }
  const second = (n, F) => { const t = table(); let d = 0; t.E.forEach((E, m) => { if (m !== n) d += (F * t.cut[m][n]) ** 2 / (t.E[n] - E); }); return d; };       // 21.2, second order
  const leanBy = F => { const t = table(); let d = 0; t.E.forEach((E, m) => { if (m) d += 2 * F * t.cut[m][0] * t.x[m][0] / (t.E[0] - E); }); return d; };       // from 21.3
  const reach = f => { // ⟨f|x|1⟩: for the flat well from 6.5, for the tilted one with the neighbours of 21.3
    const t = table(); let d = Math.abs(t.x[f][0]); if (!s.S || (f + 1) % 2 === 0) return d;
    d = 0; t.E.forEach((E, m) => { if (m) d += t.x[f][m] * t.cut[m][0] * s.S / (t.E[0] - E); if (m !== f) d += t.cut[f][m] * t.x[m][0] * s.S / (t.E[f] - E); }); return Math.abs(d); };
  const weak = (f, hw, t) => { const b = s.F0 * reach(f) / 2 / W.HBAR, d = (gap(bent(), f) - hw) / W.HBAR / 2; return b * b * (Math.abs(d * t) < 1e-6 ? t * t : (Math.sin(d * t) / d) ** 2); };     // 22.2
  function matched() { // 6.7, or with two masses 6.9: k tan(kL/2) = κ for even levels, −k cot(kL/2) = κ for odd ones
    const out = [], K = E => Math.sqrt(0.067 * E / W.C), Q = E => Math.sqrt(s.mb * (s.V0 - E) / W.C), f = [E => K(E) / 0.067 * Math.sin(K(E) * s.L / 2) - Q(E) / s.mb * Math.cos(K(E) * s.L / 2), E => K(E) / 0.067 * Math.cos(K(E) * s.L / 2) + Q(E) / s.mb * Math.sin(K(E) * s.L / 2)];
    for (const [odd, q] of f.entries()) for (let j = 0; j < 4000; j++) { let a = s.V0 * (j + 1e-6) / 4000, b = s.V0 * (j + 1) / 4000; if (q(a) * q(b) >= 0 || odd && j === 0 && K(b) * s.L / 2 < 1.5) continue; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; q(a) * q(c) <= 0 ? b = c : a = c; } out.push([a, odd]); }
    return out.sort((a, b) => a[0] - b[0]);
  }

  const G = a => `\\textcolor{#2f6d12}{${a}}`, A = a => `\\textcolor{#8a4f00}{${a}}`, T = (v, d = 1) => fixed(v, d).replace('−', '-'), mev = '\\;\\text{meV}', nm = '\\;\\text{nm}';
  // Each line has its equation, the value with its unit, and the lab's reading. `near` tells how far the two may differ:
  // 0.2% for an exact equation, and 3% for one that needs a small push.
  function equations() {
    const list = flat().list, q = bent(), out = [], add = (name, num, star, ...lines) => out.push({ name, num, star, lines });
    const line = (code, value, got, how, { d = 1, u = ' meV', near = 0.002, floor = 0.006, same = false } = {}) => ({ code, same, res: same ? '' : fixed(value, d) + u, got: got === null ? null : fixed(got, d) + u, ok: got !== null && !same && (Math.abs(got - value) <= Math.max(near * Math.abs(value), floor) || fixed(got, d) === fixed(value, d)), how });
    const last = 'the lab, small steps', tell = { say: 'The left number comes from the equation, and the one on black from the lab.', small: '★ the ones to remember. (' + { fit: perfect() ? '6.2) is equation 2 of lecture 6' : '6.7) is equation 7 of lecture 6', layer: '21.2) is equation 2 of lecture 21', tilt: '21.2) is equation 2 of lecture 21', light: '22.2) is equation 2 of lecture 22' }[s.exp] + ', as on its cheat sheet.' };
    if (is('fit')) {
      const hide = (n, l) => { if (!found.has(n)) { l.got = null; l.wait = 'find it first'; l.res = '?'; l.code = l.short; } return l; };
      if (perfect()) {
        add('The levels of a box', '6.2', true, ...[1, 2, 3].map(n => hide(n, { ...line(`E_${n}=${n > 1 ? n + '^2\\,' : ''}\\frac{h^2}{8m^*L^2}`, En(n), list[n - 1].E, n === 1 ? last : ''), short: `E_${n}=${n > 1 ? n + '^2\\,' : ''}\\frac{h^2}{8m^*L^2}` })));
        const t = trial(); if (t.l) add('The wave of this level', '6.2', false, line(`\\langle x|${t.l.n}\\rangle_{\\text{top}}=\\sqrt{\\tfrac{2}{L}}`, Math.sqrt(2 / s.L), t.most, 'its highest point', { d: 3, u: '' }));
        if (found.has(1) && found.has(2)) add('From one to two', '6.5', false, line('E_2-E_1=hf', En(2) - En(1), gap(flat()), `light of ${sig(wavelength(gap(flat())))} μm`));
        tell.small += ' Here, m* = 0.067 m, and the walls are perfect.';
      } else {
        const same = s.mb === 0.067, m = matched();
        list.forEach((l, n) => { const code = m[n]?.[1] ? (same ? '-k\\cot\\tfrac{kL}{2}=\\kappa' : '-\\tfrac{k}{m_w}\\cot\\tfrac{kL}{2}=\\tfrac{\\kappa}{m_b}') : (same ? 'k\\tan\\tfrac{kL}{2}=\\kappa' : '\\tfrac{k}{m_w}\\tan\\tfrac{kL}{2}=\\tfrac{\\kappa}{m_b}'); const e = hide(n + 1, { ...line(code, m[n] ? m[n][0] : NaN, l.E, n ? '' : last), short: code }); if (!n) add(same ? 'Levels where both curves meet' : 'The same, with two masses', same ? '6.7' : '6.9', true, e); else out[0].lines.push(e); });
        add('How many levels', '6.8', false, line('N=1+\\Big\\lfloor\\frac{L\\sqrt{2mV_0}}{\\pi\\hbar}\\Big\\rfloor', 1 + Math.floor(s.L * Math.sqrt((same ? 0.067 : 0.067) * s.V0 / W.C) / Math.PI), found.size === list.length ? list.length : null, found.size === list.length ? '' : 'find them all first', { d: 0, u: '' }));
        tell.small += ` k is for the well, κ for the walls. ${same ? 'Both have the mass 0.067 m.' : 'The mass is 0.067 m in the well (w), and 0.092 m in the walls (b, for barrier).'}`;
      }
    } else if (is('layer')) {
      add('The average push', '21.2', true, ...[0, 1, 2].filter(n => list[n] && q.list[n]).map(n => line(`\\Delta E_${n + 1}\\simeq ${A(`\\langle ${n + 1}|`)}${G("H'")}${A(`|${n + 1}\\rangle`)}=${G(T(s.dep, 0))}\\times ${T(s.dep ? first(n, s.at) / s.dep : 0, 4)}`, first(n, s.at), shift(q, n), n ? '' : 'depth, times the chance to be there', { d: 2, near: 0.045, floor: 0.02 })));
      if (list[1] && q.list[1]) add('Light from one to two', '21.2', false, line('\\Delta E_2-\\Delta E_1', first(1, s.at) - first(0, s.at), gap(q) - gap(flat()), 'minus means redder', { d: 2, near: 0.045, floor: 0.02 }));
      tell.say = 'First order: the push, averaged over the old wave. The lab solves the whole well with its layer.'; tell.small += ' This one holds for a small push, so a tick means that the two agree within 4.5%, or 0.02 meV.' + (perfect() ? '' : ' With real walls, the old waves come from the lab.');
    } else if (is('tilt')) {
      const t = table(), b = s.F * Math.abs(t.cut[1]?.[0] || 0), d = t.E[1] - t.E[0], small = b / d;
      add('First order', '21.5', false, line(`${A('\\langle 1|')}${G("e\\mathcal E x")}${A('|1\\rangle')}`, 0, s.F * W.bracket(flat().w, list[0].wave, x => x, list[0].wave), 'left cancels right', { d: 2 }));
      const wide = solve({}, 'all'), two = list[1], mine = two ? Math.abs(s.F * W.bracket(wide.w, wide.list[0].wave, x => cap(x, -s.L / 2, s.L / 2), wide.list[1].wave)) : 0;
      if (two) add('The bracket, and the distance', '21.5', false, perfect() ? line(`|${A('\\langle 2|')}${G("H'")}${A('|1\\rangle')}|=\\frac{16\\,${G('e\\mathcal E')}L}{9\\pi^2}`, Math.abs(b), mine, 'from the lab’s flat waves') : line(`|${A('\\langle 2|')}${G("H'")}${A('|1\\rangle')}|`, mine, mine, 'measured on the lab’s flat waves', { same: true }), line('E_2-E_1', d, gap(flat()), perfect() ? '' : 'on the left, from lecture 6'));
      if (two) out.push({ name: 'When it works', num: '21.4', lines: [{ code: `${T(Math.abs(b))}\\ll ${T(d)}\\;?`, res: percent(Math.abs(small), 0), got: Math.abs(small) < 0.15 ? 'small enough' : Math.abs(small) < 0.4 ? 'only roughly' : 'not small', ok: Math.abs(small) < 0.15, how: 'the bracket over the distance' }] });
      add('Down, with the square of the field', '21.2', true, line(`\\Delta E_1\\simeq\\sum_m\\frac{|${A('\\langle m|')}${G("H'")}${A('|1\\rangle')}|^2}{E_1-E_m}`, second(0, s.F), shift(q, 0), two ? 'level two does nearly all of it' : 'all from waves above the walls', { d: 2, near: 0.03, floor: 0.012 }), ...(two && q.list[1] ? [line('\\Delta E_2', second(1, s.F), shift(q, 1), 'pushed by one from below, by three from above', { d: 2, near: 0.045, floor: 0.012 })] : []));
      add('The wave leans', '21.3', false, line(`\\langle x\\rangle\\simeq 2\\,\\frac{${A('\\langle 2|')}${G("H'")}${A('|1\\rangle')}}{E_1-E_2}\\,\\langle1|x|2\\rangle`, leanBy(s.F), place(q), 'the average place of the electron', { d: 2, u: ' nm', near: 0.03, floor: 0.012 }));
      tell.say = 'The equations use the flat well and a small push. The lab solves the tilted one.'; tell.small += ' Here, a tick means that the two agree within 3%, or 4.5% for level two.' + (perfect() ? '' : ' With real walls, the brackets come from the lab’s own flat waves.');
    } else if (!lonely()) {
      const t = table(), f = target(), r = shine(), full = many(), x = Math.abs(W.bracket(full.w, full.list[0].wave, z => z, full.list[f].wave)), p = chance(r, r.t.length - 1, f), n = f + 1, e = weak(f, s.hw, s.T), off = Math.abs(s.hw - gap(q, f)), small = e < 0.12 && s.F0 * reach(f) / 2 * s.T / W.HBAR < 0.9;
      add('In step', '22.1', false, line(`\\hbar\\omega_{${n}1}=E_${n}-E_1`, t.E[f] - t.E[0] + (s.S ? second(f, s.S) - second(0, s.S) : 0), gap(q, f), (Math.abs(off) < 0.06 ? 'the light is in step' : `the light is ${plain(off, 1)} meV off`) + (s.S ? ', with the shifts of 21.2' : perfect() ? '' : ', levels from lecture 6'), { near: s.S ? 0.005 : 0.002 }));
      add('Can light make this jump?', '22.4', false, line(`|${A(`\\langle ${n}|`)}x${A('|1\\rangle')}|`, reach(f), x, (!s.S && n % 2 ? 'both waves are even, so it’s zero' : s.S ? 'with the neighbours of 21.3' : 'one is even, one is odd') + (perfect() || s.S ? '' : ', measured on the lab’s waves'), { d: 3, u: ' nm', near: 0.03, floor: 0.0006, same: !perfect() && !s.S }));
      const chance_ = line(`P_${n}=\\frac{|${A(`\\langle ${n}|`)}${G("H'")}${A('|1\\rangle')}|^2}{\\hbar^2}\\,\\frac{\\sin^2(\\delta t/2)}{(\\delta/2)^2}`, 100 * e, 100 * p, small ? `with H′ = eℰ₀x/2, after ${plain(s.T, 2)} ps` : 'the push isn’t weak any more', { d: 2, u: '%', near: 0.05, floor: 0.012 }); if (e > 1) chance_.res = 'over 100%'; add('The chance after your time', '22.2', true, chance_);
      let zero = null; if (sweep && sweep.done && sweep.f === f && sweep.T === s.T) { for (let j = sweep.half + 1; j < 2 * sweep.half; j++) if (sweep.y[j] < sweep.y[j - 1] && sweep.y[j] <= sweep.y[j + 1]) { const [a, b, c] = [sweep.y[j - 1], sweep.y[j], sweep.y[j + 1]]; zero = sweep.x[j] - sweep.mid + (sweep.x[1] - sweep.x[0]) * (a - c) / (a - 2 * b + c) / 2; break; } }
      const w = line('h/t', W.H / s.T, zero, zero === null ? 'press “against the colour” to measure it' : small ? 'from the middle of the peak to its first zero' : 'with a strong push, the peak has another shape', { d: 1, near: 0.07 }); if (zero === null) w.wait = 'not yet'; add('How sharp the light must be', '22.2', false, w);
      tell.say = 'The equation adds up small pieces, as if level one stayed full. The lab follows every level through the whole swing.'; tell.small += ' For the chance, a tick means that the two agree within 5% of its value, and for h/t, within 7%.';
    }
    return { out, ...tell };
  }
  const drawn = []; // what stands on the sheet now, so that only what changes is set again
  function writeEquations() {
    const { out, say: said, small } = equations(), ol = $('equations'); put($('eq-say'), said); put($('eq-small'), small);
    while (ol.children.length > out.length) ol.lastChild.remove();
    out.forEach((eq, i) => {
      let li = ol.children[i]; if (!li) { li = document.createElement('li'); ol.append(li); }
      li.className = eq.star ? 'star' : ''; const head = `${eq.name}${eq.star ? ' ★' : ''} <small>(${eq.num})</small>`; if (!li.firstChild) li.append(document.createElement('h3')); if (li.dataset.head !== head) { li.dataset.head = head; li.firstChild.innerHTML = head; }
      while (li.children.length > eq.lines.length + 1) li.lastChild.remove();
      eq.lines.forEach((l, k) => {
        let ln = li.children[k + 1]; if (!ln) { ln = document.createElement('div'); ln.className = 'ln'; ln.innerHTML = '<div class="tex"></div><output class="res"></output><output class="chip"></output><div class="how"></div>'; li.append(ln); }
        const [t, res, chip, how] = ln.children; if (ln.dataset.code !== l.code) { ln.dataset.code = l.code; ln.classList.remove('wide'); tex(t, l.code); }
        put(res, l.res); put(chip, l.got === null ? l.wait || 'not yet' : l.got); chip.className = 'chip' + (l.got === null ? ' none' : l.same ? ' same' : l.ok ? ' ok' : ''); put(how, l.how || ''); how.hidden = !l.how;
        if (!ln.classList.contains('wide') && t.scrollWidth > t.clientWidth + 1) ln.classList.add('wide');
      });
    });
  }

  // ---------- The loop
  function draw() {
    drawSpace(); drawCurve(); if (is('light')) drawChain(); readings(); clock();
  }
  const refresh = () => { dirty = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function tick(t) {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (playing) { move(dt); dirty = true; }
    if (dirty) { dirty = false; showSettings(); draw(); if (!eqTimer) eqTimer = setTimeout(() => { eqTimer = 0; writeEquations(); remember(); }, playing ? 160 : 40); }
    if ((playing || dirty) && !raf) raf = requestAnimationFrame(tick);      // the colour graph may have asked for the next frame already
  }
  let from = 0;
  function move(dt) {
    if (is('fit')) { const next = flat().list.find(l => l.E > from + 1e-6 && l.E > s.E - 1e-9), to = s.E + dt * top() / 9; if (next && to >= next.E) { s.E = next.E; found.add(next.n); playing = false; } else { s.E = Math.min(to, KNOBS.E.max()); if (s.E >= KNOBS.E.max()) playing = false; } }
    else if (is('layer')) { s.at += dt * s.L / 7; if (s.at >= KNOBS.at.max()) { s.at = KNOBS.at.max(); playing = false; } }
    else if (is('tilt')) { from += dt / 8; s.F = 20 * Math.sin(2 * Math.PI * from); if (from >= 1) { s.F = 0; playing = false; } }
    else { now += dt / 8; if (now >= s.T) { now = s.T; playing = false; } }
    if (!is('light')) { if (is('tilt')) { visit(); } else visit(); } if (!playing) came = null;
  }
  function play(on) {
    playing = on; came = null; if (on) {
      if (is('fit')) { from = s.E; if (s.E >= KNOBS.E.max() - 1e-9) { s.E = 0; from = 0; } } if (is('layer') && s.at >= KNOBS.at.max() - 0.01) s.at = KNOBS.at.min();
      if (is('tilt')) from = Math.asin(cap(s.F / 20, -1, 1)) / (2 * Math.PI); if (is('light') && now >= s.T - 1e-9) now = 0;
      if (still.matches) { // no motion: go straight to where it would end
        if (is('fit')) { const l = flat().list.find(a => a.E > s.E + 1e-6); s.E = l ? l.E : KNOBS.E.max(); if (l) found.add(l.n); } else if (is('light')) now = s.T; else { whole = true; } playing = false; visit();
      }
    }
    refresh();
  }
  function open(exp) { playing = false; s.exp = exp; if (!is('fit') && s.V0 && s.V0 < 300) s.V0 = 0;      // so shallow a well can’t hold the electron in a strong field
    clear(); withEq = false; if (is('light')) { tune(); now = s.T; } visit(); refresh(); }

  // The address holds the settings, so that a teacher can send a certain well to the students
  function remember() { if (playing) return; try { const x = {}; for (const k in start) if (s[k] !== start[k] && !(k === 'hw' && s.aim)) x[k] = typeof s[k] === 'number' ? Number(s[k].toFixed(3)) : s[k]; if (tab[s.exp] && tab[s.exp] !== { layer: '1', tilt: '1', light: 'time' }[s.exp]) x.tab = tab[s.exp]; const u = new URLSearchParams(x).toString(); history.replaceState(null, '', u ? '?' + u : location.pathname); } catch { /* not allowed in some frames */ } }
  function recall() {
    const u = new URLSearchParams(location.search); if (['fit', 'layer', 'tilt', 'light'].includes(u.get('exp'))) s.exp = u.get('exp');
    const V0 = number(u.get('V0') || ''); if (V0 >= (is('fit') ? 5 : 300) && V0 <= 1000) s.V0 = V0; if (u.get('mb') === '0.092') s.mb = 0.092; const S = number(u.get('S') || ''); if (Math.abs(S) <= 20) s.S = S;
    for (const k of ['L', 'E', 'at', 'dep', 'F', 'F0', 'T', 'hw']) { const v = number(u.get(k) || ''); if (Number.isFinite(v)) s[k] = cap(v, KNOBS[k].min(), KNOBS[k].max()); }
    if (u.has('aim')) s.aim = cap(Math.round(number(u.get('aim'))) || 0, 0, 3); if (u.has('hw') && !u.has('aim')) s.aim = 0; const t = u.get('tab'); if (t && document.querySelector(`[data-tab="${CSS.escape(t)}"]`)) tab[s.exp] = t; const l = flat().list.find(a => Math.abs(a.E - s.E) < 0.01); if (l && is('fit')) found.add(l.n), s.E = l.E;
    if (s.L !== start.L || s.V0 && !is('fit') || s.mb !== start.mb) $('of-well').open = true; tune(); now = s.T;
  }

  // ---------- Hands on
  for (const key of Object.keys(KNOBS)) {
    $(key + '-r').addEventListener('input', e => { playing = false; set(key, fromBar(key, +e.target.value)); e.target.value = toBar(key, s[key]); });
    $(key).addEventListener('change', e => { playing = false; set(key, number(e.target.value), true); e.target.value = KNOBS[key].show(s[key]); });
  }
  document.querySelector('.shapes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.exp); });
  const on = (list, act) => { for (const b of document.querySelectorAll(list)) b.addEventListener('click', () => { playing = false; act(b.dataset); refresh(); }); };
  on('[data-V0]', d => set('V0', +d.v0)); on('[data-dep]', d => set('dep', +d.dep)); on('[data-F]', d => set('F', +d.f)); on('[data-S]', d => set('S', +d.s)); on('[data-mb]', d => set('mb', +d.mb));
  on('[data-aim]', d => { if (d.aim === 'off') { s.aim = 0; set('hw', Number((gap(bent(), 1) + 4.136).toFixed(1))); } else set('aim', +d.aim); }); on('[data-see]', d => { see = d.see; }); on('[data-tab]', d => { tab[s.exp] = d.tab; });
  $('key-eq').addEventListener('click', () => { withEq = !withEq; refresh(); }); $('all').addEventListener('click', () => { playing = false; whole = true; refresh(); });
  $('book').addEventListener('click', () => { playing = false; s.L = 10; s.mb = 0.067; set('V0', 0); });
  $('go').addEventListener('click', () => play(!playing));
  const nudge = way => { playing = false; if (is('light')) { now = cap(now + way * s.T / 40, 0, s.T); refresh(); } else if (is('fit')) { // past a level, not back onto it
    const v = s.E + way * 1; s.E = cap(v, 0, KNOBS.E.max()); const l = flat().list.find(a => Math.abs(a.E - s.E) < 0.5); if (l) { s.E = l.E; found.add(l.n); } visit(); refresh(); } else is('layer') ? set('at', Number((s.at + way * 0.1).toFixed(2))) : set('F', Math.round(s.F * 2 + way) / 2); };
  $('left').addEventListener('click', () => nudge(-1)); $('right').addEventListener('click', () => nudge(1));
  $('clock').addEventListener('input', e => { playing = false; const v = +e.target.value / 1000, [a, b] = is('light') ? [0, s.T] : range(), x = a + (b - a) * v; if (is('light')) { now = x; refresh(); } else if (is('fit')) { set('E', x); e.target.value = 1000 * s.E / b; } else if (is('layer')) set('at', Number(x.toFixed(2))); else set('F', Math.round(x * 2) / 2); });
  drag('space', (x, y) => { if (!view) return; playing = false; if (is('fit')) set('E', Math.round(2 * (view.lo + (view.hi - view.lo) * (view.h - 26 - y) / (view.h - 40))) / 2); else if (is('layer')) set('at', Number(((x - view.x0) / (view.x1 - view.x0) * 2 * view.half - view.half).toFixed(2))); }, (x, y) => is('fit') && view && Math.abs(y - view.Y(s.E)) < 30);

  LabKit.taskBar(task => {
    const { exp, found: got = [], tab: which, seen: been = [], well, eq, ...rest } = task; playing = false; before = null; sweep = null;
    Object.assign(s, start, { exp }, rest); found = new Set(got); clear(); withEq = !!eq; if (which) tab[exp] = which; see = 'chance'; $('of-well').open = !!well;
    if (is('fit')) { const l = flat().list.find(a => Math.abs(a.E - s.E) < 0.01); if (l) s.E = l.E; } tune(); now = s.T; for (const v of been) seen.add(box(v)); visit(); refresh();
  });
  new ResizeObserver(list => { for (const e of list) LabKit.boxes.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); refresh(); }).observe($('space'));
  const more = new ResizeObserver(list => { for (const e of list) LabKit.boxes.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); refresh(); }); more.observe($('curve')); more.observe($('chain'));
  LabKit.texOnPage(); recall(); visit(); refresh(); document.fonts?.ready.then(refresh);
  window.lab = { s, get found() { return found; }, get now() { return now; }, solve, equations };       // for checks in the console
})();
