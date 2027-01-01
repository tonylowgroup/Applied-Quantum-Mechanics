// Lab 3: the page. The engine turns the hands and lets the pairs hop; here are the settings, the pictures, the graphs and the
// equations to compare with.
(() => {
  const { $, INK, plain, fixed, number, put, fill, sheet, stroke, area, dot, arrow, say, ticks, drag, axes } = LabKit, S = LoopEngine;
  const start = { exp: 'coil', flux: 0, core: 'coil', w: 0, B: 45, D: 10, drive: 'I', I: 0, V: 1, wall: 1, Bl: 0, J: 0, weak: 1, view: 'most', t: 0 };
  const s = { ...start }, still = matchMedia('(prefers-reduced-motion: reduce)'), TURN = 2 * Math.PI, TEAL = '#5fd0b8', GOLD = INK.amber, METAL = '#4a505c', EDGE = '#8d939d', NS = 10, STAGES = 120;      // NS: how long the battery run takes, in ns
  const is = (...list) => list.includes(s.exp), cap = (v, a, b) => Math.min(b, Math.max(a, v)), h_e = S.H / S.E, h_2e = S.H / (2 * S.E);
  let show = { eq: false, small: false, big: false, warm: false, plain: false, one: false }, playing = false, dirty = true, raf = 0, last = 0, eqTimer = 0, seed = 1, queue = [], spin = 0, spinEnd = 0, found = {};

  // ---------- Settings
  const KNOBS = {
    flux: { min: 0, max: 9, step: 0.05, show: v => plain(v, 2) }, B: { min: 0, max: 80, step: 1, show: v => plain(v, 1) }, I: { min: 0, max: 60, step: 0.5, show: v => plain(v, 1) },
    V: { min: 0, max: 3, step: 0.05, show: v => plain(v, 2) }, Bl: { min: 0, max: 80, step: 0.5, show: v => plain(v, 1) }, J: { min: 0, max: 80, step: 0.5, show: v => plain(v, 1) } };
  const seen = { coil: new Uint8Array(181), wall1: new Uint8Array(121), wall2: new Uint8Array(121) }, dots = { ring: [], loop: [], volt: [] };                    // what the pen has drawn so far
  const wallName = () => 'wall' + s.wall, BIN = { flux: 0.05, I: 0.5 };
  function pen(key, a, b) { const list = key === 'flux' ? seen.coil : key === 'I' ? seen[wallName()] : null; if (!list) return; const i = Math.round(a / BIN[key]), j = Math.round(b / BIN[key]); for (let k = Math.min(i, j); k <= Math.max(i, j); k++) list[k] = 1; }
  function set(key, v, drawn) { // drawn: the knob has moved there, so the pen draws all the way
    const k = KNOBS[key]; if (k) { if (!Number.isFinite(v)) return refresh(); v = cap(v, k.min, k.max); }
    if (k) pen(key, drawn && !(key === 'flux' && s.core === 'ring') ? s[key] : v, v); if (key === 'flux') s.core = 'coil'; if (['B', 'D'].includes(key) && s[key] !== v && is('ring')) { s.t = 0; playing = false; } const was = s[key]; s[key] = v; if (key === 'Bl' && s.view === 'volt' && drawn && Math.abs(v - was) < 30) between(was, v); refresh();
  }

  // ---------- What the engine has worked out, kept as long as nothing changes
  const kept = new Map(), keep = (name, key, make) => { const old = kept.get(name); if (old && old.key === key) return old.value; const value = make(); kept.set(name, { key, value }); return value; };
  const many = {}, once = (name, key, make) => { const m = many[name] ||= new Map(); if (!m.has(key)) m.set(key, make()); return m.get(key); };
  const nA = 1e-9, uT = 1e-6, um = 1e-6, width = () => s.D * um, area_ = (D = s.D) => Math.PI * (D * um) ** 2 / 4;
  const coldFlux = w => once('cold', w, () => S.cool(w * h_2e / area_(10), 10 * um, 3).flux);                                          // what a cold ring holds, from a run of experiment 2
  const flux = () => s.core === 'coil' ? s.flux * 1e-15 : coldFlux(s.w), pair = (f = flux()) => S.electron(f), square = ([a, b]) => (a[0] + b[0]) ** 2 + (a[1] + b[1]) ** 2;
  const bright = j => once('bright', j, () => square(pair(j * BIN.flux * 1e-15)));
  const ring = () => keep('ring', [s.B, s.D, seed].join(), () => S.cool(s.B * uT, width(), seed, STAGES)), frame_ = () => { const p = ring().pictures; return p[Math.round(s.t / 100 * (p.length - 1))]; };
  const wall = () => S.single(1 / s.wall), arms = (Bl = s.Bl) => S.loop(Bl * uT, width(), s.weak), hops = () => is('loop') ? arms() : wall(), sent = () => (is('loop') ? s.J : s.I) * nA;
  const hopKey = () => is('loop') ? ['l', s.Bl, s.D, s.weak].join() : 'w' + s.wall, meterAt = (I = sent()) => once('meter', hopKey() + '|' + I, () => S.meter(hops(), I)), top = () => once('top', hopKey(), () => S.most(hops()));
  const battery = () => keep('battery', [s.V, s.wall].join(), () => S.run(wall(), { V: s.V * 1e-6, time: NS * 1e-9, every: 2 })), swing = () => { const b = battery(); return b[Math.round(s.t / 100 * (b.length - 1))]; };
  const wheel = () => keep('wheel', hopKey() + sent(), () => { const m = meterAt(), T = 1 / m.turns, dt = Math.min(5e-11, Math.max(S.STEP, T / 4000)); return { T, list: S.run(hops(), { I: sent(), phi: m.phi, time: T, dt, every: Math.max(1, Math.round(T / dt / 400)) }) }; });      // one whole turn, for the moving picture
  const sweeps = () => is('loop') && s.view === 'volt';                 // the graph of the voltage: here the big button turns up the field, and the current stays
  const held = () => is('one') && s.drive === 'V';
  // The moment that the picture shows: voltage, current of the pairs, and the angle between the two pieces
  function moment() {
    if (held()) { const [t, volts, through, phi] = swing(); return { t, volts, mean: s.V * 1e-6, through, phi, runs: s.V > 0 }; }
    const m = meterAt(); if (!m.turns) return { volts: m.volts, mean: m.volts, through: S.counted(S.start(m.phi), hops()), phi: m.phi, runs: false };
    const { T, list } = wheel(), f = spin % 1, [, volts, through, phi] = list[Math.min(list.length - 1, Math.floor(f * list.length))]; return { volts, mean: m.volts, through, phi, runs: true, T };
  }
  const folded = a => a - TURN * Math.round(a / TURN), lean = j => 2 * S.E / S.HBAR * j.along, through = (phi, j) => S.counted(S.start(phi), [j]);                                      // the part of A in the angle of a junction, and the current through it alone

  const volt = (B = s.Bl) => { if (!dots.volt.some(d => d.B === B && d.D === s.D && d.weak === s.weak && d.J === s.J)) dots.volt.push({ B, D: s.D, weak: s.weak, J: s.J, volts: S.meter(arms(B), s.J * nA).volts }); };
  const between = (a, b) => { const d = s.D > 15 ? 0.5 : 1; for (let B = Math.ceil(Math.min(a, b) / d) * d; B <= Math.max(a, b); B += d) volt(B); volt(b); };

  // ---------- What the lab has measured: one swing, and so the charge
  const vertex = (xs, ys) => { // the top of a parabola through some points
    let n = xs.length, m = xs.reduce((a, b) => a + b) / n, a = [0, 0, 0, 0, 0], b = [0, 0, 0]; xs.forEach((x, i) => { const u = x - m; for (let k = 0; k < 5; k++) a[k] += u ** k; for (let k = 0; k < 3; k++) b[k] += ys[i] * u ** k; });
    const d = (p, q, r, t, u, v, w, x, y) => p * (u * y - v * x) - q * (t * y - v * w) + r * (t * x - u * w), D = d(a[0], a[1], a[2], a[1], a[2], a[3], a[2], a[3], a[4]), B = d(a[0], b[0], a[2], a[1], b[1], a[3], a[2], b[2], a[4]) / D, C = d(a[0], a[1], b[0], a[1], a[2], b[1], a[2], a[3], b[2]) / D; return C < 0 ? m - B / (2 * C) : null;
  };
  function firstTop(list, gap) { // list of [x, y], in order. From the top at zero to the next one
    if (list.length < 5 || list[0][0] > 0) return null; let j = 0; while (j < list.length - 1 && list[j + 1][1] <= list[j][1] + 1e-12) { if (list[j + 1][0] - list[j][0] > gap) return null; j++; }
    let k = j; while (k < list.length - 1 && list[k + 1][1] >= list[k][1]) { if (list[k + 1][0] - list[k][0] > gap) return null; k++; } if (k >= list.length - 1) return null;
    const high = list[k][1], low = list[j][1], near = list.filter(([x, y], i) => Math.abs(i - k) <= 12 && y > high - 0.2 * (high - low) && Math.abs(x - list[k][0]) < 0.4 * list[k][0]); return near.length < 3 ? null : vertex(near.map(p => p[0]), near.map(p => p[1]));
  }
  function topToTop(list, gap) { // the voltage is largest in the middle between two steps. Squared, each top is a round hill, so its middle can be read well
    const y = list.map(p => p[1] ** 2), low = Math.min(...y), tops = []; let last = 0;
    for (let k = 1; k < list.length - 1; k++) {
      if (!(y[k] > 0 && y[k] >= y[k - 1] && y[k] > y[k + 1] && y[k] - low > 1e-4 * y[k])) continue;
      const hill = least => { let a = k, b = k; while (a > 0 && y[a - 1] > least && list[a][0] - list[a - 1][0] <= gap) a--; while (b < list.length - 1 && y[b + 1] > least && list[b + 1][0] - list[b][0] <= gap) b++; return a === 0 || b === list.length - 1 ? 'cut' : b - a > 1 ? vertex(list.slice(a, b + 1).map(p => p[0]), y.slice(a, b + 1)) : null; };
      const x = hill(y[k] - 0.35 * (y[k] - low)) ?? hill(0); if (x === 'cut') continue; if (x === null) return null; let whole = tops.length > 0; for (let j = last; j < k; j++) if (list[j + 1][0] - list[j][0] > gap) whole = false; if (!whole) tops.length = 0; tops.push(x); last = k;
    }
    return tops.length > 1 ? (tops.at(-1) - tops[0]) / (tops.length - 1) : null;
  }
  const mine = kind => dots[kind].filter(d => d.D === s.D && (kind === 'ring' || d.weak === s.weak) && (kind !== 'volt' || d.J === s.J)).sort((a, b) => a.B - b.B);
  function measure() {
    if (is('coil')) { const list = []; for (let j = 0; j < 181 && seen.coil[j]; j++) list.push([j * BIN.flux * 1e-15, bright(j)]); const p = firstTop(list, 1e-16); if (p) found.coil = p; return p; }
    if (is('ring')) { let a = 0, b = 0; const l = mine('ring'); for (const d of l) { a += d.flux * d.turns; b += d.turns ** 2; } if (l.length < 10 || !b) return null; return found.ring = a / b; }                 // a staircase needs some dots
    if (is('one')) { const m = moment(); let f = null; if (held()) { const [t, , , phi] = swing(); if (phi >= TURN || s.t >= 100 && phi > 0.1) f = phi / TURN / t; } else if (m.runs) f = meterAt().turns; if (f) found.one = m.mean / f; return f; }
    const p = sweeps() ? topToTop(mine('volt').map(d => [d.B, d.volts * 1e6]), 1.7) : firstTop(mine('loop').map(d => [d.B, d.most]), 2.1); if (p) found.loop = p * uT * area_(); return p;
  }
  const carries = kind => found[kind] ? fixed(S.H / found[kind] / S.E, 2) + ' e' : '?';

  // ---------- Showing the settings, the readings and the note
  const press = (list, on) => { for (const b of document.querySelectorAll(list)) b.setAttribute('aria-pressed', on(b)); };
  const wb = v => fixed(v * 1e15, 2) + ' × 10⁻¹⁵ Wb', uV = v => v && Math.abs(v) < 0.995e-7 ? fixed(v * 1e9, 0) + ' nV' : fixed(v * 1e6, 2) + ' μV', amp = v => fixed(v * 1e9, 1) + ' nA', deg = (v, d = 0) => fixed(v / TURN * 360, d) + '°', hertz = f => f >= 1e9 ? fixed(f / 1e9, 2) + ' billion' : fixed(f / 1e6, f < 9.95e6 ? 1 : 0) + ' million', near = (a, b) => Math.abs(a - b) < 1e-3 * Math.max(1, Math.abs(b));
  const stage = () => { const f = frame_(); return s.t === 0 ? 'warm, field on' : f.cold < 0.02 ? 'warm, field on' : f.cold <= 0.95 ? 'cooling' : f.field > 0.999 ? 'cold, field on' : f.field > 0 ? 'field going off' : 'cold, field off'; };
  const share = () => is('coil') ? flux() * 1e15 / 9 : sweeps() ? s.Bl / 80 : is('loop') ? s.J / 80 : is('one') && !held() ? s.I / 60 : s.t / 100;                       // where the slider at the foot stands
  function showSettings() {
    $('lab').dataset.exp = s.exp; const mode = s.exp === 'one' ? 'one-' + s.drive : s.exp;
    for (const el of document.querySelectorAll('[data-in]')) { const l = el.dataset.in.split(' '); el.hidden = !(l.includes(s.exp) || l.includes(mode)); }
    for (const [k, q] of Object.entries(KNOBS)) { const bar = $(k + '-r'), input = $(k); bar.min = q.min; bar.max = q.max; bar.step = q.step; const v = k === 'flux' ? flux() * 1e15 : s[k]; bar.value = v; fill(bar); if (document.activeElement !== input) input.value = q.show(v); }
    const at = is('loop') ? s.Bl * uT * area_() / h_2e : 0;
    press('.shapes button', b => b.dataset.exp === s.exp); press('[data-flux]', b => s.core === 'coil' && near(s.flux * 1e-15 / h_e, +b.dataset.flux)); press('[data-w]', b => s.core === 'ring' && +b.dataset.w === s.w); press('[data-D]', b => +b.dataset.d === s.D);
    press('[data-drive]', b => b.dataset.drive === s.drive); press('[data-wall]', b => +b.dataset.wall === s.wall); press('[data-step]', b => near(at, +b.dataset.step)); press('[data-weak]', b => +b.dataset.weak === s.weak); press('[data-view]', b => b.dataset.view === s.view); press('[data-show]', b => show[b.dataset.show]);
    put($('go'), playing ? 'Pause' : is('coil') ? 'Turn up the flux' : is('ring') ? s.t >= 100 ? 'Cool it once more' : 'Cool the ring' : held() ? 'Let time run' : sweeps() ? 'Turn up the field' : 'Turn up the current'); $('space-note').setAttribute('aria-live', playing ? 'off' : 'polite');
    const bar = $('clock'), v = 100 * share(); bar.value = v * 10; bar.style.setProperty('--from', '0%'); bar.style.setProperty('--at', v + '%');
    put($('clock-out'), is('coil') ? wb(flux()) : is('ring') ? stage() : held() ? fixed(s.t / 100 * NS, 2) + ' ns' : sweeps() ? fixed(s.Bl, 1) + ' μT' : amp(sent())); $('clock').setAttribute('aria-valuetext', $('clock-out').textContent); $('many').hidden = $('wipe').hidden = !is('ring', 'loop'); put($('many'), is('ring') ? 'At 40 fields' : 'At every field'); $('many').disabled = queue.length > 0; $('wipe').disabled = !(is('ring') ? dots.ring : s.view === 'volt' ? dots.volt : dots.loop).length; $('of-most').hidden = s.view !== 'most'; $('of-volt').hidden = s.view !== 'volt'; document.querySelector('[data-show="one"]').hidden = !is('loop') || s.view === 'volt'; for (const k of ['small', 'big']) document.querySelector(`[data-show="${k}"]`).hidden = !is('ring') || !mine('ring').length && !found.ring;
    put($('found'), 'The charge: h over one swing, or one step'); for (const k of ['coil', 'ring', 'one', 'loop']) { put($('q-' + k), carries(k)); $('q-' + k).parentNode.classList.toggle('here', s.exp === k); }
  }
  function rows(list) { const html = list.map(([a, b, c = '']) => `<tr class="${c}"><th scope="row">${a}</th><td>${b}</td></tr>`).join(''), t = $('reads').tBodies[0]; if (t.dataset.now !== html) { t.dataset.now = html; t.innerHTML = html; } }
  function readings() {
    const got = measure();
    if (is('coil')) {
      const f = flux(), [a, b] = pair(f), angle = S.E / S.HBAR * (S.pastCoil(f, -0.5) - S.pastCoil(f, 0.5)), sq = square([a, b]);
      rows([[s.core === 'ring' ? 'Flux that the ring holds' : 'Flux in the coil', wb(f)], ['Angle between the hands', deg(angle)], ['The middle of the screen', fixed(sq, 2), 'fit'], ['From one top to the next', got ? wb(got) : 'not seen yet']]);
      put($('space-note'), s.core === 'ring' ? `A cold ring stands in the place of the coil. It holds ${s.w ? s.w + (s.w > 1 ? ' steps' : ' step') + ' of flux' : 'no flux'}. The middle of the screen is ${sq > 3.5 ? 'bright' : sq < 0.5 ? 'dark' : 'in between'}.` : !f ? 'No flux yet. Both hands are in step, and the middle is bright.' : `The electron never touches the field, but its two hands turn. The middle of the screen is ${sq > 3.5 ? 'bright' : sq < 0.5 ? 'dark' : 'in between'}.`);
    } else if (is('ring')) {
      const f = frame_(), r = ring(), done = s.t >= 100, sure = f.cold > 0.95;
      rows([['Flux through the warm ring', wb(S.inside(s.B * uT, width()))], ['Turns of the hands', sure ? r.turns : 'no order yet', 'pair'], [done ? 'Flux that has stayed' : 'Flux in the hole now', wb(f.flux), 'fit'], ...(mine('ring').length || found.ring ? [['One step, from your dots', got ? wb(got) : 'needs 10 dots']] : [])]);
      put($('space-note'), s.t === 0 ? 'The ring is warm. The field goes right through it.' : f.cold < 0.02 ? 'Still warm. There are no pairs yet.' : !sure ? 'It’s getting cold. The pairs come together, and their hands line up.' : f.field > 0.999 ? `Cold. Now all the pairs share one wave, and the metal pushes the field out.${r.turns ? ` The hands turn ${r.turns === 1 ? 'once' : r.turns === 2 ? 'twice' : r.turns + ' times'} on the way around.` : ' The hands are all in step.'}` : f.field > 0 ? 'The field outside goes off.' : r.turns ? `The field is off, but ${r.turns} ${r.turns === 1 ? 'step' : 'steps'} of flux stayed in the hole. A current keeps running around.` : 'The field is off, and no flux stayed in the hole.');
    } else {
      const m = moment(), t = top(), list = is('loop') ? arms() : null;
      if (held()) {
        rows([['Voltage', uV(s.V * 1e-6)], ['The angle, so far', fixed(m.phi / TURN, 2) + ' turns', 'pair'], ['Current of the pairs, now', amp(m.through), 'fit'], [got ? 'Swings in a second' : 'With time', got ? hertz(got) : s.V ? 'let it run' : 'nothing changes']]);
        put($('space-note'), !s.V ? 'No voltage. Both rows of clocks run alike.' : !s.t ? 'A battery holds the voltage. Now let time run, a billion times slower than in the metal.' : `The clocks of piece 2 get ahead of piece 1, and the current swings.`);
      } else if (is('one')) {
        const iv = seen[wallName()], both = iv.some((v, j) => v && j * BIN.I * nA > t) && iv.some((v, j) => v && j * BIN.I * nA > 0.9 * t && j * BIN.I * nA < t); if (both) found['top' + s.wall] = t;
        rows([['Angle between the rows', m.runs ? 'it runs' : deg(folded(m.phi)), 'pair'], ['Voltage', uV(m.mean), m.mean ? '' : 'zero'], ...(found['top' + s.wall] ? [['Most without a voltage', amp(t), 'fit']] : []), ...(m.runs ? [['Turns in a second', hertz(got)]] : [])]);
        put($('space-note'), !s.I ? 'No current. Both rows of clocks show the same time.' : m.runs ? 'Too much for the pairs. The angle runs away, and there’s a voltage.' : `The pairs carry all of it, and there’s no voltage. Row 2 is turned by ${deg(folded(m.phi))}.`);
      } else {
        const here = mine('loop').find(d => d.B === s.Bl), f = s.Bl * uT * area_(), rest = m.runs ? null : list.map(j => through(m.phi, j));
        rows([['Flux through the loop', wb(f)], ['Through arm a', rest ? amp(rest[0]) : 'it swings', 'one'], ['Through arm b', rest ? amp(rest[1]) : 'it swings', 'two'], ['Voltage', uV(m.mean), m.mean ? '' : 'zero'], ['Most without a voltage', here ? amp(here.most) : 'not seen yet', 'fit'], ['From one top to the next', got ? fixed(got, 1) + ' μT' : 'not seen yet']]);
        const turned = Math.abs(rest?.[0] || 0) + Math.abs(rest?.[1] || 0) > 0.06 * nA; put($('space-note'), m.runs ? 'More than the loop can carry. Both angles run, and there’s a voltage.' : !s.J ? `No current from outside.${turned ? ' But the flux makes one run around the loop.' : ''}` : `The two arms carry ${amp(s.J * nA)} together, and there’s no voltage.`);
      }
    }
  }

  // ---------- Pieces of the pictures
  const clock = (g, x, y, r, [a, b], strong = 1) => { g.strokeStyle = '#6d717b'; g.lineWidth = 1.2; g.fillStyle = '#202227'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); const l = Math.hypot(a, b); if (l > 0.08) { g.globalAlpha = strong; arrow(g, [x - 0.35 * r * a / Math.max(l, 1), y + 0.35 * r * b / Math.max(l, 1)], [x + 0.92 * r * a / Math.max(l, 1), y - 0.92 * r * b / Math.max(l, 1)], INK.pink, r > 10 ? 2.6 : 2, r * 0.75); g.globalAlpha = 1; } };
  const up = f => [-Math.sin(f), Math.cos(f)];                            // an angle of zero points up, and it grows to the left, as in the lectures
  const cross = (g, x, y, r, color) => { stroke(g, color, 3, [[x - r, y - r], [x + r, y + r]]); stroke(g, color, 3, [[x - r, y + r], [x + r, y - r]]); };
  const goldDot = (g, x, y, strong) => { if (strong < 0.03) return; g.globalAlpha = Math.min(1, 0.25 + 0.75 * strong); dot(g, x, y, 1.2 + 1.6 * Math.sqrt(strong), GOLD); g.globalAlpha = 1; };
  const frame = () => { const p = sheet('space'); return p && { ...p, small: p.w < 440, cut: p.w * (p.w < 440 ? 0.6 : 0.62), size: p.w < 440 ? 13 : 15 }; };
  // Two hands tip to tail, and their sum
  function twoHands(g, bx, by, U, one, two, [c1, c2]) {
    const l1 = Math.hypot(...one), l2 = Math.hypot(...two), same = (one[0] * two[0] + one[1] * two[1]) / (l1 * l2 || 1), off = same < -0.94 ? 7 : 0, t = [bx + U * one[0], by - U * one[1]], a = [t[0] + off * one[1] / (l1 || 1), t[1] + off * one[0] / (l1 || 1)], sum = [one[0] + two[0], one[1] + two[1]], long = Math.hypot(...sum), aside = same > 0.94 ? 9 : 0, sx = aside * sum[1] / (long || 1), sy = aside * sum[0] / (long || 1);
    dot(g, bx, by, 3, INK.white); arrow(g, [bx, by], t, c1, 3.6, 12); arrow(g, a, [a[0] + U * two[0], a[1] - U * two[1]], c2, 3.6, 12);
    if (long * U > 4) arrow(g, [bx + sx, by + sy], [bx + U * sum[0] + sx, by - U * sum[1] + sy], INK.white, 2.8, 10); else dot(g, bx, by, 5, INK.zero); return sum;
  }

  // ---------- Two ways around a coil
  function drawCoil(v) {
    const { g, w, h, small, cut, size } = v, cy = h * 0.5, x0 = 20, x1 = cut - (small ? 16 : 26), mid = (x0 + x1) / 2, ry = h * 0.29, f = flux(), [a, b] = pair(f), wide = small ? 16 : 24, reach = h * 0.44, strong = Math.min(1, f / h_e);
    area(g, '#5f6672', [[x0 - 14, cy - 8], [x0 - 6, cy - 8], [x0, cy - 4], [x0, cy + 4], [x0 - 6, cy + 8], [x0 - 14, cy + 8]]);
    stroke(g, INK.blue, 2.4, [[x0, cy], [mid, cy - ry], [x1, cy]]); stroke(g, INK.violet, 2.4, [[x0, cy], [mid, cy + ry], [x1, cy]]);
    say(g, 'way 1', mid, cy - ry - 9, { color: INK.blue, size, weight: 800, align: 'center' }); say(g, 'way 2', mid, cy + ry + size + 6, { color: INK.violet, size, weight: 800, align: 'center' });
    if (s.core === 'ring') { g.lineWidth = 11; g.strokeStyle = METAL; g.beginPath(); g.arc(mid, cy, 21, 0, 7); g.stroke(); for (const r of [15.5, 26.5]) { g.lineWidth = 1.2; g.strokeStyle = EDGE; g.beginPath(); g.arc(mid, cy, r, 0, 7); g.stroke(); } const n = s.w; for (let j = 0; j < n; j++) { const q = TURN * j / n + 1.57; goldDot(g, mid + (n > 1 ? 7 : 0) * Math.cos(q), cy + (n > 1 ? 7 : 0) * Math.sin(q), 1); } }
    else { dot(g, mid, cy, 19, '#5f6672'); dot(g, mid, cy, 14, '#24211b'); g.globalAlpha = 0.85 * strong; dot(g, mid, cy, 14, '#6e4c19'); g.globalAlpha = 1; for (const [p, q] of [[0, 0], [-7, 4], [7, 4], [0, -8], [-6, -5], [6, -5], [0, 8]]) goldDot(g, mid + p, cy + q, strong); }
    // the screen, with stripes that slide. The middle is where both ways are equally long
    const ahead = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]); for (let y = -reach; y < reach; y += 1) { const k = 4 * TURN * y / (2 * reach), I = (2 + 2 * Math.cos(ahead + k)) / 4; g.fillStyle = `rgba(244,244,244,${0.06 + 0.9 * I * Math.cos(1.2 * y / reach) ** 2})`; g.fillRect(x1, cy + y, wide, 1.2); }
    stroke(g, '#777b85', 1.2, [[x1, cy - reach], [x1 + wide, cy - reach], [x1 + wide, cy + reach], [x1, cy + reach], [x1, cy - reach]]); g.strokeStyle = INK.orange; g.lineWidth = 2.4; g.beginPath(); g.roundRect(x1 - 4, cy - 5, wide + 8, 10, 4); g.stroke();
    // the two hands, in the middle of the screen
    const cx = (cut + 10 + w) / 2, U = Math.min(small ? 34 : 52, h * 0.19), base = cy + U; say(g, small ? 'in the middle' : 'the hands in the middle', cx, 16, { color: INK.orange, size: 13, weight: 650, align: 'center' }); twoHands(g, cx, base, U, up(Math.atan2(b[1], b[0])), up(Math.atan2(a[1], a[0])), [INK.blue, INK.violet]);
    say(g, `squared: ${fixed(square([a, b]), 2)}`, cx, h - 12, { size, weight: 800, align: 'center' });
  }

  // ---------- The ring, from above
  function drawRing(v) {
    const { g, w, h, small, cut, size } = v, f = frame_(), cx = cut / 2, cy = h / 2, R = Math.min(h * 0.43, cut * 0.45), r = R * 0.62, m = (R + r) / 2, unit = S.inside(26e-6, 10 * um), now = f.field * s.B / 45, hole = f.flux / area_() / 45e-6, gap = small ? 17 : 21, rand = Math.max(R + 6, 0);
    g.lineWidth = R - r; g.strokeStyle = f.cold > 0.5 ? METAL : '#54463f'; g.beginPath(); g.arc(cx, cy, m, 0, 7); g.stroke(); for (const q of [R, r]) { g.lineWidth = 1.4; g.strokeStyle = EDGE; g.beginPath(); g.arc(cx, cy, q, 0, 7); g.stroke(); }
    for (let x = cx % gap; x < cut; x += gap) for (let y = cy % gap; y < h; y += gap) { const d = Math.hypot(x - cx, y - cy); if (d < r - 4) goldDot(g, x, y, cap(hole, 0, 1.6)); else if (d > rand) goldDot(g, x, y, cap(now, 0, 1.6)); else if (d > r + 3 && d < R - 3) goldDot(g, x, y, cap(now * (1 - f.cold), 0, 1.6)); }
    const n = 16, list = f.hands; for (let j = 0; j < n; j++) { const q = TURN * j / n, hand = list[Math.round(j * S.PLACES / n) % S.PLACES], l = Math.hypot(...hand); clock(g, cx + m * Math.cos(q), cy - m * Math.sin(q), (R - r) * 0.36, [hand[0], hand[1]], 0.4 + 0.6 * Math.min(1, l)); }
    if (f.cold > 0.9 && Math.abs(f.flux - f.from) > 0.05 * h_2e) { const back = f.flux < f.from, a0 = -0.5, a1 = 0.5; g.strokeStyle = TEAL; g.lineWidth = 2.6; g.beginPath(); g.arc(cx, cy, r - 5, a0, a1); g.stroke(); const e = back ? a1 : a0, x = cx + (r - 5) * Math.cos(e), y = cy + (r - 5) * Math.sin(e), t = back ? 1 : -1; area(g, TEAL, [[x - 5 * Math.cos(e), y - 5 * Math.sin(e)], [x + 5 * Math.cos(e), y + 5 * Math.sin(e)], [x - t * 9 * Math.sin(e), y + t * 9 * Math.cos(e)]]); }
    say(g, stage(), cx, cy + 5, { size: small ? 12 : 14, weight: 750, align: 'center', halo: true });
    // walk around once: how far have the hands turned?
    const x0 = cut + (small ? 22 : 34), x1 = w - 8, y1 = small ? 44 : 50, y0 = h - 34, most = Math.max(1, Math.ceil(Math.max(ring().turns, S.inside(s.B * uT, width()) / h_2e))), Y = q => y0 - (y0 - y1) * q / (most + 0.35), pts = [[x0, Y(0)]]; let sum = 0;
    for (let j = 0; j < S.PLACES; j++) { const p = list[j], q = list[(j + 1) % S.PLACES]; sum += Math.atan2(p[1] * q[0] - p[0] * q[1], p[0] * q[0] + p[1] * q[1]) / TURN; pts.push([x0 + (x1 - x0) * (j + 1) / S.PLACES, cap(Y(sum), y1 - 12, h - 20)]); }
    say(g, small ? 'Walk around once:' : 'Walk around the hole once:', x0 - (small ? 14 : 20), 15, { size: 13, weight: 650, color: INK.soft }); say(g, f.cold > 0.95 ? `${ring().turns} ${ring().turns === 1 ? 'turn' : 'turns'}` : 'no order yet', x0 - (small ? 14 : 20), 33, { size, weight: 800, color: INK.pink });
    const by = Math.max(1, Math.ceil(most / 6)); for (let q = 0; q <= most; q += by) { stroke(g, q ? INK.rule : '#6d717b', 1.2, [[x0, Y(q)], [x1, Y(q)]]); say(g, plain(q), x0 - 6, Y(q) + 5, { size: 13, color: INK.soft, align: 'right', weight: 500 }); }
    if (f.cold > 0.4) { stroke(g, INK.pink, 2.6, pts); dot(g, ...pts[pts.length - 1], 4, INK.pink); } say(g, small ? 'way around' : 'on the way around', x1, h - 14, { size: 13, color: INK.soft, align: 'right', weight: 500 });
  }

  // ---------- One junction, and its valley
  function drawOne(v) {
    const { g, w, h, small, cut, size } = v, m = moment(), y0 = h * 0.6, tall = h * 0.24, mid = cut / 2, x0 = small ? 18 : 30, x1 = cut - x0, thin = s.wall > 1 ? 13 : 8, n = small ? 3 : 4, r = Math.min(tall * 0.36, (mid - x0) / n * 0.42), top_ = h * 0.27, run = held() ? s.V * 1e-6 / S.R : sent() - m.through;
    // the wire, and the resistor beside the junction
    stroke(g, EDGE, 2, [[2, y0], [x0, y0]]); stroke(g, EDGE, 2, [[x1, y0], [cut - 2, y0]]); const a = mid - 26, b = mid + 26, zig = [[x0 + 10, y0 - tall / 2], [x0 + 10, top_], [a, top_]]; for (let j = 0; j < 8; j++) zig.push([a + (j + 0.5) * 52 / 8, top_ + (j % 2 ? 6 : -6)]); zig.push([b, top_], [x1 - 10, top_], [x1 - 10, y0 - tall / 2]); stroke(g, EDGE, 2, zig);
    say(g, `50 Ω: ${amp(run)}`, mid, top_ - 14, { size: 13, weight: 650, align: 'center', color: Math.abs(run) > 0.05 * nA ? INK.white : INK.soft });
    // two pieces, one wave each
    for (const [p, q] of [[x0, mid - thin / 2], [mid + thin / 2, x1]]) { g.fillStyle = METAL; g.beginPath(); g.roundRect(p, y0 - tall / 2, q - p, tall, 5); g.fill(); } g.fillStyle = '#cfd3da'; g.fillRect(mid - thin / 2, y0 - tall / 2 - 5, thin, tall + 10);
    for (let j = 0; j < n; j++) { const d = (mid - x0 - 8) * (j + 0.5) / n + 6; clock(g, mid - thin / 2 - d, y0, r, up(0)); clock(g, mid + thin / 2 + d, y0, r, up(m.phi)); }
    say(g, 'piece 1', x0 + 18, y0 - tall / 2 - 7, { size: 13, weight: 750, color: INK.blue }); say(g, 'piece 2', x1 - 18, y0 - tall / 2 - 7, { size: 13, weight: 750, color: INK.violet, align: 'right' });
    // the current of the pairs. It's counted from 2 to 1, because the pairs are negative
    const y2 = y0 + tall / 2 + 13, y3 = y2 + 15, long = m.through / (30 * nA) * (mid - x0) * 0.9; if (Math.abs(long) > 3) { arrow(g, [mid - long / 2, y2], [mid + long / 2, y2], INK.pink, 3, 10); arrow(g, [mid + long / 2, y3], [mid - long / 2, y3], TEAL, 3.6, 12); } else { dot(g, mid, y2, 2.5, INK.pink); dot(g, mid, y3, 3, TEAL); }
    say(g, 'pairs', mid - Math.abs(long) / 2 - 9, y2 + 5, { size: 13, weight: 750, align: 'right', color: INK.pink }); say(g, `current ${amp(m.through)}`, mid, y3 + 20, { size, weight: 800, align: 'center', color: TEAL }); say(g, `voltage ${uV(m.mean)}`, mid, 15, { size, weight: 800, align: 'center', color: m.mean ? INK.white : INK.zero });
    valley(v, m.phi, held() ? 0 : sent(), held() ? 'the phase moves on evenly' : m.runs ? 'the ball rolls' : 'the ball rests at ' + deg(folded(m.phi)));
  }
  // The energy of the hop against the angle, tilted by the current. The ball stands for the angle, and not for a place in the chip
  function valley({ g, w, h, small, cut }, phi, I, words) {
    const x0 = cut + (small ? 6 : 16), x1 = w - 4, y0 = h * 0.52, list = hops(), high = 2 * S.PAIRS * S.WALL, U = h * 0.13, a = phi - 0.75 * TURN, b = phi + 1.35 * TURN, E = q => (S.energy(list, q) - S.HBAR / (2 * S.E) * I * q) / high, zero = E(phi), X = q => x0 + (x1 - x0) * (q - a) / (b - a), pts = [];
    g.save(); g.beginPath(); g.rect(x0, 24, x1 - x0, h - 60); g.clip(); for (let j = 0; j <= 160; j++) { const q = a + (b - a) * j / 160; pts.push([X(q), y0 - U * (E(q) - zero)]); } area(g, 'rgba(120,126,140,.16)', [...pts, [x1, h * 3], [x0, h * 3]]); stroke(g, INK.white, 2.2, pts); const slope = (E(phi + 0.01) - E(phi - 0.01)) / 0.02 * U / ((x1 - x0) / (b - a)), c = Math.hypot(1, slope), R = small ? 7 : 9; dot(g, X(phi) - R * slope / c, y0 - R / c, R, INK.pink); g.restore();
    say(g, small ? 'energy, angle' : 'energy against the angle, in turns', (x0 + x1) / 2, 15, { size: 13, weight: 650, color: INK.soft, align: 'center' }); let edge = -99; for (let q = Math.ceil(a / TURN); q * TURN < b; q++) { const x = X(q * TURN), t = plain(q); if (x < x0 + 6 || x > x1 - 6 || x - edge < 22) continue; stroke(g, '#6d717b', 1, [[x, h - 34], [x, h - 30]]); say(g, t, x, h - 17, { size: 13, color: INK.soft, align: 'center', weight: 500 }); edge = x; } say(g, small ? 'turns' : words, (x0 + x1) / 2, h - 2, { size: 13, weight: 650, color: small ? INK.soft : INK.pink, align: 'center' });
  }

  // ---------- The loop with two junctions
  function drawLoop(v) {
    const { g, w, h, small, cut, size } = v, m = moment(), list = arms(), fa = lean(list[0]), fb = lean(list[1]), cx = cut / 2, cy = h * 0.5, R = Math.min(h * 0.36, cut * 0.36), thick = small ? 20 : 25, n = 4, r = thick * 0.42, hole = s.Bl / 45, gap = small ? 17 : 21, ia = through(m.phi, list[0]), ib = through(m.phi, list[1]);
    for (let x = cx % gap; x < cut; x += gap) for (let y = cy % gap; y < h; y += gap) { const d = Math.hypot(x - cx, y - cy); if (d < R - thick / 2 - 4 || d > R + thick / 2 + 5) goldDot(g, x, y, cap(hole, 0, 1.6)); }
    stroke(g, METAL, thick * 0.7, [[0, cy], [cx - R, cy]]); stroke(g, METAL, thick * 0.7, [[cx + R, cy], [cut, cy]]); g.lineWidth = thick; g.strokeStyle = METAL; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    // the clocks. Inside the thick arms, the hands wind with A, so that nothing flows there
    for (let j = 0; j < n; j++) for (const [side, f] of [[1, fa], [-1, fb]]) { const q = Math.PI / 2 * (j + 0.35) / n, part = q / Math.PI; clock(g, cx - R * Math.cos(q), cy + side * R * Math.sin(q), r, up(-part * f)); if (j || side > 0 || true) clock(g, cx + R * Math.cos(q), cy + side * R * Math.sin(q), r, up(m.phi + part * f)); }
    for (const [side, c, share_] of [[1, INK.blue, 1], [-1, INK.violet, s.weak]]) { const y = cy + side * R; g.fillStyle = '#cfd3da'; g.fillRect(cx - 2.5, y - thick / 2 - 3, 5, thick + 6); cross(g, cx, y, share_ < 1 ? 5.5 : 8, c); }
    const label = (t, i, c, y, on) => { say(g, t, cx, y, { size, weight: 800, color: c, align: 'center', halo: true }); const long = i / (30 * nA) * R * 0.7; if (on && Math.abs(long) > 3) arrow(g, [cx + long, y + (y > cy ? -size - 5 : 9)], [cx - long, y + (y > cy ? -size - 5 : 9)], c, 3, 10); };
    const room = Math.sqrt(Math.max(0, (R - thick / 2) ** 2 - (small ? 50 : 58) ** 2)); label(`arm b: ${amp(ib)}`, ib, INK.violet, cy - Math.max(38, room - size), true); label(`arm a: ${amp(ia)}`, ia, INK.blue, cy + Math.max(46, room - 3), true); say(g, `voltage ${uV(m.mean)}`, cx, cy + 5, { size, weight: 800, align: 'center', color: m.mean ? INK.white : INK.zero, halo: true });
    // each current as a hand: its height is what the arm carries
    const bx = (cut + 8 + w) / 2, U = Math.min((w - cut) * 0.21, h * 0.17), by = h * 0.56, x0 = cut + 10, x1 = w - 4; say(g, small ? 'height: current' : 'the height is the current', bx, 15, { size: 13, weight: 650, color: INK.soft, align: 'center' }); stroke(g, '#6d717b', 1.2, [[x0, by], [x1, by]], [4, 4]);
    const sum = twoHands(g, bx, by, U, [Math.cos(m.phi + fa), Math.sin(m.phi + fa)], [s.weak * Math.cos(m.phi + fb), s.weak * Math.sin(m.phi + fb)], [INK.blue, INK.violet]); if (Math.abs(sum[1] * U) > 6) stroke(g, TEAL, 2, [[bx + U * sum[0], by], [bx + U * sum[0], by - U * sum[1]]], [2, 4]);
    say(g, `together: ${amp(ia + ib)}`, bx, h - 12, { size, weight: 800, align: 'center', color: TEAL });
  }

  // ---------- The graph
  const mark = (g, x, y) => { g.strokeStyle = TEAL; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.stroke(); };                    // where you are now: a ring, so that no dot is hidden
  function drawCurve() {
    const p = sheet('curve'); if (!p) return; const { g } = p, line = (q, f, a, b, color, dash, n = 300) => { const out = []; for (let j = 0; j <= n; j++) { const x = a + (b - a) * j / n; out.push([q.X(x), q.Y(f(x))]); } stroke(g, color, 2, out, dash); };
    if (is('coil')) {
      const q = axes(p, [0, 9], [0, 4.3], { xs: ticks(0, 9, 9), ys: [0, 1, 2, 3, 4], xname: 'flux in 10⁻¹⁵ Wb', yname: 'one way alone: 1' }); let part = []; const end = () => { if (part.length > 1) stroke(g, INK.white, 2.4, part); else if (part.length) dot(g, ...part[0], 2.6, INK.white); part = []; };
      for (let j = 0; j < 181; j++) seen.coil[j] ? part.push([q.X(j * BIN.flux), q.Y(bright(j))]) : end(); end(); if (show.eq) line(q, x => eqSquare(x * 1e-15), 0, 9, INK.orange, [6, 5]); dot(g, q.X(flux() * 1e15), q.Y(square(pair())), 6, s.core === 'ring' ? INK.pink : INK.white);
    } else if (is('ring')) {
      const full = 80e-6 * area_(), most = full * 1e15 * 1.05, q = axes(p, [0, 80], [0, most], { xs: ticks(0, 80, 8), ys: ticks(0, most, 4), xname: 'μT while it was cooled', yname: 'flux that stayed, in 10⁻¹⁵ Wb' }); for (const [on, unit, c, dash] of [[show.small, h_2e, INK.orange, [6, 5]], [show.big, h_e, INK.soft, [2, 5]]]) if (on) for (let j = 1; j * unit < full * 1.05; j++) stroke(g, c, 1.8, [[q.x0, q.Y(j * unit * 1e15)], [q.x1, q.Y(j * unit * 1e15)]], dash);
      if (show.warm) line(q, x => S.inside(x * uT, width()) * 1e15, 0, 80, INK.soft, []); stroke(g, 'rgba(255,179,71,.5)', 1.6, [[q.X(s.B), q.y1], [q.X(s.B), q.y0]]); for (const d of mine('ring')) dot(g, q.X(d.B), q.Y(d.flux * 1e15), 4, INK.pink); if (s.t >= 100) { g.strokeStyle = INK.white; g.lineWidth = 2; g.beginPath(); g.arc(q.X(s.B), q.Y(ring().flux * 1e15), 7, 0, 7); g.stroke(); }
    } else if (held()) {
      const q = axes(p, [0, NS], [-34, 34], { xs: ticks(0, NS, 10), ys: [-20, 0, 20], xname: 'time in ns', yname: 'current of the pairs, in nA' }), b = battery(), n = Math.round(s.t / 100 * (b.length - 1)); if (n) stroke(g, TEAL, 2.4, b.slice(0, n + 1).filter((_, j) => j % 2 === 0 || j === n).map(x => [q.X(x[0] * 1e9), q.Y(x[2] * 1e9)])); if (show.eq) line(q, t => eqTop() * 1e9 * Math.sin(TURN * eqTurns(s.V * 1e-6) * t * 1e-9), 0, NS, INK.orange, [6, 5], 600); dot(g, q.X(b[n][0] * 1e9), q.Y(b[n][2] * 1e9), 5, TEAL);
    } else if (is('one')) {
      const q = axes(p, [0, 60], [0, 3.1], { xs: ticks(0, 60, 6), ys: [0, 1, 2, 3], xname: 'current in nA', yname: 'voltage in μV' }), list = seen[wallName()]; if (show.plain) line(q, x => S.R * x * 1e-3, 0, 60, INK.soft, [2, 5]);
      let part = []; const end = () => { if (part.length > 1) stroke(g, INK.white, 2.6, part); else if (part.length) dot(g, ...part[0], 2.6, INK.white); part = []; }, t = top() * 1e9; for (let j = 0; j < 121; j++) { const x = j * BIN.I; if (!list[j]) { end(); continue; } if (x > t && x - BIN.I < t && part.length) part.push([q.X(t), q.Y(0)]); part.push([q.X(x), q.Y(meterAt(x * nA).volts * 1e6)]); } end(); if (show.eq) line(q, x => eqVolts(x * nA, eqTop(), S.R) * 1e6, 0, 60, INK.orange, [6, 5], 600); dot(g, q.X(s.I), q.Y(meterAt().volts * 1e6), 6, INK.white);
    } else if (s.view === 'volt') {
      const q = axes(p, [0, 80], [0, 2.1], { xs: ticks(0, 80, 8), ys: [0, 0.5, 1, 1.5, 2], xname: 'field in μT', yname: `voltage in μV, with ${plain(s.J, 1)} nA` }), step = s.D > 15 ? 0.8 : 1.6; let part = []; const end = () => { if (part.length > 1) stroke(g, INK.white, 2.4, part); else if (part.length) dot(g, ...part[0], 2.6, INK.white); part = []; }; let was = -9;
      for (const d of mine('volt')) { if (d.B - was > step) end(); part.push([q.X(d.B), q.Y(d.volts * 1e6)]); was = d.B; } end(); if (show.eq) line(q, x => eqVolts(s.J * nA, eqMost(x), S.R / 2) * 1e6, 0, 80, INK.orange, [6, 5], 400); mark(g, q.X(s.Bl), q.Y(meterAt().volts * 1e6));
    } else {
      const q = axes(p, [0, 80], [0, 62], { xs: ticks(0, 80, 8), ys: [0, 20, 40, 60], xname: 'field in μT', yname: 'most without a voltage, in nA' }), y = q.Y(Math.min(61, s.J)); stroke(g, 'rgba(95,208,184,.45)', 1.6, [[q.x0, y], [q.x1, y]]); if (show.one) line(q, x => 14 * square(S.electron(S.inside(x * uT, width()))), 0, 80, INK.soft, [2, 5], 400);
      for (const d of dots.loop) if (d.D === s.D && d.weak !== s.weak) dot(g, q.X(d.B), q.Y(d.most * 1e9), 2.6, '#6d717b'); for (const d of mine('loop')) dot(g, q.X(d.B), q.Y(d.most * 1e9), 4, INK.white); if (show.eq) line(q, x => eqMost(x) * 1e9, 0, 80, INK.orange, [6, 5], 400); mark(g, q.X(s.Bl), y);
    }
  }

  // ---------- The equations of the lectures, for the sheet and the dashed curves
  const eqSquare = f => 2 + 2 * Math.cos(TURN * f / h_e), eqTop = (part = 1 / s.wall) => 4 * S.E * S.WALL * part * S.PAIRS / S.HBAR, eqTurns = V => 2 * S.E * V / S.H, eqVolts = (I, top_, R_) => R_ * Math.sqrt(Math.max(0, I * I - top_ * top_));                    // 1.2 with 24.3, and 27.2
  const eqMost = Bl => { const a = eqTop(1), b = s.weak * a; return Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(TURN * Bl * uT * area_() / h_2e)); };                                // 27.5, and for unequal arms the length of the sum
  const B = a => `\\textcolor{#1c5fae}{${a}}`, P = a => `\\textcolor{#6a3fc4}{${a}}`, R = a => `\\textcolor{#a3287f}{${a}}`, F = a => `\\textcolor{#8a4f00}{${a}}`, G = a => `\\textcolor{#0c6b58}{${a}}`;
  function equations() {
    const out = [], add = (name, num, star, ...lines) => out.push({ name, num, star, lines }), got = measure();
    const line = (code, value, seen_, how, { d = 2, u = '', near: n = 0.006, floor = 0.006, wait } = {}) => ({ code, res: seen_ === null || seen_ === undefined ? '?' : fixed(value, d) + u, got: seen_ === null || seen_ === undefined ? null : fixed(seen_, d) + u, wait, ok: seen_ !== null && seen_ !== undefined && (Math.abs(seen_ - value) <= Math.max(n * Math.abs(value), floor) || fixed(seen_, d) === fixed(value, d)), how });
    const wbs = { u: ' × 10⁻¹⁵ Wb' }; let said = 'The left number comes from the equation, and the one on black from the lab.', small;
    if (is('coil')) {
      const f = flux(); add('Once around the coil', '24.3', true, line(`${R('\\Delta\\varphi')}=\\frac{e${F('\\Phi')}}{\\hbar}`, 360 * f / h_e, 360 / TURN * S.E / S.HBAR * (S.pastCoil(f, -0.5) - S.pastCoil(f, 0.5)), 'the lab: A, added up along both ways', { d: 0, u: '°', floor: 0.6 }));
      add('Add, then square', '1.2', true, line(`|\\psi|^2=|${B('\\psi_1')}|^2+|${P('\\psi_2')}|^2+2|${B('\\psi_1')}||${P('\\psi_2')}|\\cos${R('\\Delta\\varphi')}`, eqSquare(f), square(pair()), 'in the middle of the screen, where one way alone counts as 1', { floor: 0.012 }));
      add('One whole swing', '24.3', false, line(`${F('\\Phi')}=\\frac h${got ? 'e' : 'q'}`, h_e * 1e15, got && got * 1e15, got ? 'measured from one top to the next' : 'q: the charge of whatever runs around', { ...wbs, wait: 'not seen yet' })); small = '★ the ones to remember. (24.3) is equation 3 of lecture 24. For a whole swing, the angle has to grow by one whole turn.';
    } else if (is('ring')) {
      const r = ring(), done = s.t >= 100, x = S.inside(s.B * uT, width()) / h_2e, edge = Math.abs(x - Math.floor(x) - 0.5) < 0.14, known = !!(got || found.ring), some = known || mine('ring').length > 0, q = known ? '2e' : 'q', turns = done ? `w = ${r.turns}, counted by walking around the ring` : 'w: whole turns on the way around';
      add(some ? 'Whole turns only' : 'The flux and the hands', '26.7', false, known ? line(`${F('\\Phi')}=w\\,\\frac{h}{2e}`, r.turns * h_2e * 1e15, done ? r.flux * 1e15 : null, turns, { ...wbs, near: 0.01, floor: 0.02, wait: 'cool it first' }) : { code: `${F('\\Phi')}=w\\,\\frac{h}{q}`, res: '?', got: done ? fixed(r.flux * 1e15, 2) + wbs.u : null, wait: 'cool it first', how: turns, same: true });
      if (some) add('One step', '26.7', false, line(`${F('\\Phi')}=\\frac{h}{${q}}`, h_2e * 1e15, got && got * 1e15, got ? 'from all your dots' : known ? 'you have measured this step before' : 'q: the charge of whatever runs around', { ...wbs, wait: 'needs 10 dots' }));
      if (known) add('Which w?', '26.7', false, line(`w\\simeq\\frac{${F('B')}\\,\\pi D^2/4}{h/2e}\\;\\text{, to the nearest}`, Math.round(x), done ? r.turns : null, !done ? 'the field through the warm hole, counted in steps' : edge ? `${fixed(x, 2)} steps: close to the middle between two, so chance has a say` : `${fixed(x, 2)} steps went through the warm hole`, { d: 0, floor: 0.1, wait: 'cool it first' }));
      small = known ? `(26.7) is equation 7 of lecture 26. With a hole ${s.D} μm across, one step is a field of ${fixed(h_2e / area_() * 1e6, s.D > 15 ? 2 : 1)} μT.` : '(26.7) is equation 7 of lecture 26. The lecture leaves the charge q open at first, too. Your dots will tell.';
    } else if (held()) {
      const [, , now, phi] = swing(), turns = Math.floor(phi / TURN), rest = (phi / TURN - turns) * 360;
      add('The voltage turns the phase', '27.2', true, line(`\\frac{d${R('\\varphi')}}{dt}=\\frac{2eV}{\\hbar}\\;\\Rightarrow\\;f=\\frac{2eV}{h}`, eqTurns(s.V * 1e-6) / 1e6, got && got / 1e6, got ? 'swings in a second, counted by the lab' : 'f: whole turns of the angle in a second', { d: 0, u: ' MHz', floor: 0.6, wait: s.V ? 'let time run' : 'no voltage' }));
      add('The phase drives a current', '27.2', true, line(`${G('I')}=I_c\\sin${R('\\varphi')}`, eqTop() * Math.sin(phi) * 1e9, now * 1e9, `right now: ${fixed(eqTop() * 1e9, 1)} nA · sin ${fixed(rest, 0)}°`, { d: 1, u: ' nA', floor: 0.06 }));
      add('Backwards: the charge', '27.2', false, line('\\frac{hf}{V}=2e', 2, got && S.H * got / (s.V * 1e-6) / S.E, 'the second half of (27.2), read backwards', { u: ' e', wait: s.V ? 'let time run' : 'no voltage' })); small = '★ the one to remember: (27.2) is equation 2 of lecture 27, and it has two halves. ' + (got && s.wall > 1 ? 'The second one knows nothing about the metal or the wall. ' : '') + 'The current is counted from piece 2 to piece 1, because the pairs are negative.';
    } else if (is('one')) {
      const m = moment(), k = found['top' + s.wall]; add('The phase drives a current', '27.2', true, line(`${G('I')}=I_c\\sin${R('\\varphi')}`, eqTop() * Math.sin(m.phi) * 1e9, m.runs ? null : m.through * 1e9, m.runs ? 'the angle keeps turning, so this swings' : `${fixed(eqTop() * 1e9, 1)} nA · sin ${deg(folded(m.phi))}`, { d: 1, u: ' nA', floor: 0.06, wait: 'it swings' })); if (m.runs) out[0].lines[0].res = '';
      add('How much gets through?', '27.2', false, line('I_c=\\frac{4eKN}{\\hbar}', eqTop() * 1e9, k ? k * 1e9 : null, k ? 'the lab: the last current without a voltage' : 'the most that the pairs can carry', { d: 1, u: ' nA', near: 0.004, floor: 0.06, wait: 'turn it up' }));
      if (m.runs) add('The voltage above the edge', '27.2 with the resistor', false, line('V=R\\sqrt{I^2-I_c^2}', eqVolts(s.I * nA, eqTop(), S.R) * 1e6, m.mean * 1e6, 'on average, with R = 50 Ω', { d: m.mean < 0.995e-7 ? 3 : 2, u: ' μV', floor: 0.006 }));
      add('The voltage turns the phase', '27.2', true, line(`\\frac{d${R('\\varphi')}}{dt}=\\frac{2eV}{\\hbar}\\;\\Rightarrow\\;f=\\frac{2eV}{h}`, eqTurns(m.mean) / 1e6, (m.runs ? got : 0) / 1e6, m.runs ? 'with the average voltage' : 'the angle rests, so the voltage is zero', { d: 0, u: ' MHz', floor: 0.6 }));
      small = `★ the one to remember: (27.2) is equation 2 of lecture 27. K is the hopping energy of one pair, and N is the number of pairs in each piece. ${m.runs ? 'The voltage above the edge isn’t in the lecture. It follows from (27.2) and the resistor. ' : ''}The lab sets K so that the wall carries what (27.3) says for ${s.wall > 1 ? '20.6' : '10.3'} kΩ. The lecture rounds ${fixed(eqTop() * 1e9, 1)} nA to ${s.wall > 1 ? 14 : 28} nA.`;
    } else {
      const m = moment(), list = arms(), x = s.Bl * uT * area_() / h_2e, fa = lean(list[0]), fb = lean(list[1]), here = mine('loop').find(d => d.B === s.Bl), equal = s.weak === 1, known = !!(got || found.loop), step = known ? 'h/2e' : 'h/q';
      add('Once around the loop', '27.5', false, line(`${B('\\varphi_a')}-${P('\\varphi_b')}=2\\pi\\,\\frac{${F('\\Phi')}}{${step}}`, 360 * x, 360 / TURN * (fa - fb), 'the lab: A, added up along both arms', { d: 0, u: '°', floor: 0.6 }));
      add(equal ? 'The most that the loop can carry' : 'Unequal arms: the length of the sum', equal ? '27.5' : '1.2, 27.5', false, line(equal ? `I_{\\max}=2I_c\\left|\\cos\\frac{\\pi${F('\\Phi')}}{${step}}\\right|` : `I_{\\max}^2=${B('I_a')}^2+${P('I_b')}^2+2${B('I_a')}${P('I_b')}\\cos(${B('\\varphi_a')}-${P('\\varphi_b')})`, eqMost(s.Bl) * 1e9, here ? here.most * 1e9 : null, equal ? 'like the hands at the two slits, but not squared' : 'at the most 28 and 14 nA in the two arms', { d: 1, u: ' nA', near: 0.004, floor: 0.12, wait: sweeps() ? 'see the other graph' : 'turn it up' }));
      if (m.runs) add('The voltage above the edge', '27.5 with the resistors', false, line('V=\\frac R2\\sqrt{I^2-I_{\\max}^2}', eqVolts(s.J * nA, eqMost(s.Bl), S.R / 2) * 1e6, m.mean * 1e6, 'on average, with R = 50 Ω beside each junction', { d: m.mean < 0.995e-7 ? 3 : 2, u: ' μV', floor: 0.006 }), line(`f=\\frac{2eV}{h}`, eqTurns(m.mean) / 1e6, meterAt().turns / 1e6, 'turns in a second, with this voltage', { d: 0, u: ' MHz', floor: 0.6 })); else add('The two currents add', '27.2', true, line(`${G('I')}=${B('I_a\\sin\\varphi_a')}+${P('I_b\\sin\\varphi_b')}`, (eqTop(1) * Math.sin(m.phi + fa) + eqTop(s.weak) * Math.sin(m.phi + fb)) * 1e9, m.through * 1e9, `the angles rest at ${deg(folded(m.phi + fa))} and ${deg(folded(m.phi + fb))}`, { d: 1, u: ' nA', floor: 0.06 }));
      add('One whole swing', '27.5', false, line(`${F('B')}=\\frac{${step}}{\\pi D^2/4}`, h_2e / area_() * 1e6, got, got ? 'measured from one top to the next' : 'q: the charge of whatever runs around', { d: 1, u: ' μT', near: 0.012, floor: 0.12, wait: s.D < 8 ? 'beyond 80 μT' : sweeps() && mine('volt').length > 40 ? 'send more current' : 'not seen yet' })); small = `(27.5) is equation 5 of lecture 27.${known ? ' The flux h/2e = 2.07 × 10⁻¹⁵ Wb is one step. Data sheets call it the flux quantum, and write Φ₀ for it.' : ''}${m.runs ? '' : ' ★ (27.2) is the one to remember.'}`;
    }
    return { out, say: said, small };
  }

  // ---------- The loop of the page
  const refresh = () => { dirty = true; spin = 0; spinEnd = performance.now() + 9000; wake(); }, wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, turning = () => !still.matches && !playing && (is('loop') || is('one') && !held()) && performance.now() < spinEnd && meterAt().turns > 0;
  function draw() { const v = frame(); if (v) ({ coil: drawCoil, ring: drawRing, one: drawOne, loop: drawLoop })[s.exp](v); }
  function addDot() { if (is('ring')) { const r = ring(); if (!dots.ring.some(d => d.B === s.B && d.D === s.D && d.seed === seed)) dots.ring.push({ B: s.B, D: s.D, flux: r.flux, turns: r.turns, seed }); } else { dots.loop = dots.loop.filter(d => !(d.B === s.Bl && d.D === s.D && d.weak === s.weak)); dots.loop.push({ B: s.Bl, D: s.D, weak: s.weak, most: top() < 0.03 * nA ? 0 : top() }); } }
  function tick(t) {
    raf = 0; const dt = Math.min(0.05, (t - last) / 1000); last = t;
    if (playing) {
      if (is('coil')) { set('flux', s.flux + 9 * dt / 5.5, true); if (s.flux >= 9) playing = false; }
      else if (is('ring')) { s.t = Math.min(100, s.t + 100 * dt / 5.5); if (s.t >= 100) { playing = false; addDot(); } }
      else if (held()) { s.t = Math.min(100, s.t + 100 * dt / 8); if (s.t >= 100) playing = false; }
      else if (is('one')) { set('I', s.I + 60 * dt / 6, true); if (s.I >= 60) playing = false; }
      else if (sweeps()) { set('Bl', s.Bl + 80 * dt / 9, true); if (s.Bl >= 80) playing = false; }
      else { set('J', s.J + 60 * dt / 5); if (meterAt().turns || s.J >= 80) { playing = false; addDot(); } }
      dirty = true;
    }
    if (queue.length) { const stop = performance.now() + 12; do { const q = queue.shift(); if (q.ring) { const r = S.cool(q.B * uT, q.D * um, q.seed); dots.ring.push({ B: q.B, D: q.D, flux: r.flux, turns: r.turns, seed: q.seed }); } else if (q.volt) volt(q.B); else { const x = S.most(S.loop(q.B * uT, q.D * um, q.weak)); dots.loop = dots.loop.filter(d => !(d.B === q.B && d.D === q.D && d.weak === q.weak)); dots.loop.push({ B: q.B, D: q.D, weak: q.weak, most: x < 0.03 * nA ? 0 : x }); } } while (queue.length && performance.now() < stop); dirty = true; }
    if (dirty) { dirty = false; if (is('loop') && s.view === 'volt' && !playing) volt(); showSettings(); draw(); drawCurve(); readings(); showSettings(); if (!eqTimer) eqTimer = setTimeout(() => { eqTimer = 0; LabKit.writeSheet(equations()); remember(); }, playing || queue.length ? 160 : 40); }
    else if (turning()) { const { T } = wheel(); spin += dt / Math.min(3, Math.max(1, T * 1e9)); draw(); }
    if ((playing || queue.length || dirty || turning()) && !raf) raf = requestAnimationFrame(tick);
  }
  function play(on) {
    if (on) {
      if (is('coil')) { if (s.core === 'ring' || s.flux >= 9) { s.core = 'coil'; s.flux = 0; } pen('flux', s.flux, s.flux); } else if (is('ring')) { if (s.t >= 100) { s.t = 0; seed++; } } else if (held()) { if (s.t >= 100) s.t = 0; } else if (is('one')) { if (s.I >= 60) s.I = 0; pen('I', s.I, s.I); } else if (sweeps()) { if (s.Bl >= 80) s.Bl = 0; volt(); } else if (meterAt().turns || s.J >= 80) s.J = 0;
    }
    playing = on;
    if (on && still.matches) { playing = false; if (is('coil')) { pen('flux', 0, 9); s.flux = 9; } else if (is('ring')) { s.t = 100; addDot(); } else if (held()) s.t = 100; else if (is('one')) { pen('I', 0, 60); s.I = 60; } else if (sweeps()) { between(0, 80); s.Bl = 80; } else { s.J = Math.min(80, Math.ceil(top() * 1e9 * 2 + 0.5) / 2); addDot(); } } refresh();
  }
  function open(exp) { playing = false; queue = []; show = { eq: false, small: false, big: false, warm: false, plain: false, one: false }; s.exp = exp; s.t = 0; refresh(); }

  // The address holds the settings, so that a teacher can send them to the students
  const TEXT = { exp: ['coil', 'ring', 'one', 'loop'], core: ['coil', 'ring'], drive: ['I', 'V'], view: ['most', 'volt'] }, LIST = { w: [0, 1, 2, 3], D: [5, 10, 20], wall: [1, 2], weak: [1, 0.5] };
  function remember() { if (playing || queue.length) return; try { const x = {}; for (const k in start) if (s[k] !== start[k]) x[k] = typeof s[k] === 'number' ? Number(s[k].toFixed(4)) : s[k]; const u = new URLSearchParams(x).toString(); history.replaceState(null, '', u ? '?' + u : location.pathname); } catch { /* not allowed in some frames */ } }
  function recall() {
    const u = new URLSearchParams(location.search); for (const k in TEXT) if (TEXT[k].includes(u.get(k))) s[k] = u.get(k); for (const k in LIST) if (u.has(k) && LIST[k].includes(number(u.get(k)))) s[k] = number(u.get(k));
    for (const k in KNOBS) { const v = number(u.get(k) || ''); if (Number.isFinite(v)) { s[k] = cap(v, KNOBS[k].min, KNOBS[k].max); pen(k, s[k], s[k]); } } const t = number(u.get('t') || ''); if (Number.isFinite(t)) s.t = cap(t, 0, 100); if (is('ring') && s.t >= 100) addDot();
  }

  // ---------- Hands on
  for (const key of Object.keys(KNOBS)) { $(key + '-r').addEventListener('input', e => { playing = false; set(key, +e.target.value, true); }); $(key).addEventListener('change', e => { playing = false; set(key, number(e.target.value)); e.target.value = KNOBS[key].show(s[key]); }); }
  document.querySelector('.shapes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b.dataset.exp); });
  const on = (list, act) => { for (const b of document.querySelectorAll(list)) b.addEventListener('click', () => { playing = false; act(b.dataset); refresh(); }); };
  on('[data-flux]', d => set('flux', +d.flux * h_e * 1e15)); on('[data-w]', d => { s.core = 'ring'; s.w = +d.w; }); on('[data-D]', d => { set('D', +d.d); queue = []; }); on('[data-drive]', d => { s.drive = d.drive; s.t = 0; }); on('[data-wall]', d => { set('wall', +d.wall); if (!held()) pen('I', s.I, s.I); });
  const fields = () => { const n = s.D > 15 ? 160 : 80, l = Array.from({ length: n + 1 }, (_, j) => 80 * j / n); return l.includes(s.Bl) ? l : [s.Bl, ...l]; };                        // a wide loop swings faster, so it needs more dots
  on('[data-step]', d => set('Bl', +d.step * h_2e / area_() * 1e6)); on('[data-weak]', d => { s.weak = +d.weak; queue = []; }); on('[data-view]', d => { queue = []; s.view = d.view; }); on('[data-show]', d => { show[d.show] = !show[d.show]; });
  on('#many', () => { queue = is('ring') ? Array.from({ length: 40 }, (_, j) => ({ ring: true, B: 2 * j + 1, D: s.D, seed: ++seed })) : fields().map(B => ({ B, D: s.D, weak: s.weak, volt: s.view === 'volt' })); if (is('ring')) s.t = 0; }); on('#wipe', () => { queue = []; if (is('ring')) dots.ring = []; else if (s.view === 'volt') dots.volt = []; else dots.loop = []; });
  $('go').addEventListener('click', () => play(!playing));
  const slide = v => { playing = false; v = cap(v, 0, 1); if (is('coil')) set('flux', 9 * v, true); else if (sweeps()) set('Bl', 80 * v, true); else if (is('loop')) set('J', 80 * v); else if (is('one') && !held()) set('I', 60 * v, true); else { const was = s.t; s.t = 100 * v; if (is('ring') && s.t >= 100 && was < 100) addDot(); refresh(); } };
  const nudge = is_ => slide(share() + is_ * (is('coil') ? 0.05 / 9 : is('loop') ? 0.5 / 80 : is('one') && !held() ? 0.5 / 60 : 0.01)); $('left').addEventListener('click', () => nudge(-1)); $('right').addEventListener('click', () => nudge(1)); $('clock').addEventListener('input', e => slide(+e.target.value / 1000));
  drag('curve', (x, y, w) => { const a = w < 560 ? 46 : 58, f = cap((x - a) / (w - 14 - a), 0, 1); playing = false; if (is('coil')) set('flux', Math.round(f * 180) / 20, true); else if (is('ring')) set('B', Math.round(80 * f)); else if (is('loop')) set('Bl', Math.round(80 * f), true); else if (held()) { s.t = 100 * f; refresh(); } else set('I', Math.round(120 * f) / 2, true); });

  LabKit.taskBar(({ exp, tab, half, fresh, ...rest }) => { playing = false; queue = []; seed = 1; show = { eq: false, small: false, big: false, warm: false, plain: false, one: false }; seen.coil.fill(0); seen.wall1.fill(0); seen.wall2.fill(0); Object.assign(s, start, { exp }, rest); if (half !== undefined) s.Bl = half * h_2e / area_() * 1e6; pen('flux', s.flux, s.flux); pen('I', s.I, s.I); if (is('loop')) { if (!rest.keep) dots.loop = []; dots.volt = []; } if (is('ring') && !rest.keep) { dots.ring = []; if (fresh) delete found.ring; } delete s.keep; refresh(); });
  const sizes = new ResizeObserver(list => { for (const e of list) LabKit.boxes.set(e.target, { w: e.contentRect.width, h: e.contentRect.height }); refresh(); }); sizes.observe($('space')); sizes.observe($('curve'));
  LabKit.texOnPage(); pen('flux', 0, 0); pen('I', 0, 0); recall(); refresh(); document.fonts?.ready.then(refresh);
  window.lab = { s, equations, found, dots, moment, top, get queue() { return queue; }, get playing() { return playing; } };       // for checks in the console
})();
