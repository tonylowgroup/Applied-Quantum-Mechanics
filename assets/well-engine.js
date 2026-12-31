// Lab 4: the physics. One electron in a layer of a crystal, solved step by step. No formula for a level, a shift or a jump
// is used here, so that the page can compare the results with the equations of the lectures.
// Lengths in nm, energies in meV, times in ps, fields in mV on each nm. x is measured from the middle of the well.
const WellEngine = (() => {
  const C = 38.0998212, HBAR = 0.6582119569, H = 2 * Math.PI * HBAR;      // ħ²/2m₀ in meV nm², ħ and h in meV ps
  const LAYER = 0.283, STEP = 0.02;                                       // one layer of atoms, and the step of the walk
  const share = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c)) / (b - a);     // how much of a…b lies in c…d

  // The well on a grid. Each point carries the average of V over its own cell, so that an edge may lie anywhere.
  // `open`: the walls go on for ever, and the wave has to fade in them. Otherwise, a hard box stands `outer` nm away from the
  // well, so that the waves above the walls can be counted too: light can lift the electron up there.
  function build({ L, V0 = Infinity, m = 0.067, mb = m, field = 0, at = 0, depth = 0, outer = 8, open = false }) {
    const real = V0 < 1e6, inside = Math.max(real && !open ? 250 : 500, Math.round(L / STEP)), h = L / inside;
    const out = real ? Math.ceil(outer / h) : 0, N = inside + 2 * out;
    const x = new Float64Array(N + 1), V = new Float64Array(N + 1), M = new Float64Array(N);
    for (let j = 0; j <= N; j++) {
      x[j] = (j - N / 2) * h; const a = x[j] - h / 2, b = x[j] + h / 2, w = share(a, b, -L / 2, L / 2);
      V[j] = (real ? (1 - w) * V0 : 0) + field * Math.min(L / 2, Math.max(-L / 2, x[j]));      // the tilt ends at the walls
      if (depth) V[j] += depth * share(a, b, at - LAYER / 2, at + LAYER / 2);
      if (j < N) M[j] = Math.abs(x[j] + h / 2) < L / 2 ? m : mb;
    }
    return { L, V0, m, mb, field, at, depth, real, open: real && open, h, N, out, x, V, M, top: real ? Math.min(V[0], V[N]) : Infinity };
  }
  // In a flat wall, each step makes a wave that fades smaller by the same factor. The same rule as below, with p, p/q and p/q²,
  // gives q + 1/q = 2 + the bending.
  const factor = (w, E, j) => { const b = 1 + w.h * w.h * w.mb * Math.max(0, w.V[j] - E) / C / 2; return b + Math.sqrt(b * b - 1); };

  // One walk from the left end to the right end, at the energy E. It returns how often the wave crosses zero. In an open
  // well, the wave comes in from a long way off, and the last crossing may lie beyond the right end.
  function walk(w, E, wave) {
    const { N, h, V, M, open } = w; let p = open ? 1 : 0, s = open ? (1 - 1 / factor(w, E, 0)) / (h * M[0]) : 1, turns = 0; if (wave) wave[0] = p;
    for (let j = 0; j < N; j++) {
      if (j || open) s += h * (V[j] - E) / C * p;                                 // the bending: V − E, times the wave
      const q = p + h * M[j] * s; if (j && (q < 0) !== (p < 0)) turns++;
      p = q; if (wave) wave[j + 1] = p;
      if (Math.abs(p) > 1e80) { p *= 1e-80; s *= 1e-80; if (wave) for (let i = 0; i <= j + 1; i++) wave[i] *= 1e-80; }
    }
    if (open) { const next = p + h * M[N - 1] * (s + h * (V[N] - E) / C * p); if ((next - p / factor(w, E, N)) * p < 0) turns++; }
    return turns;
  }
  // The same walk from the right end
  function back(w, E) {
    const { N, h, V, M, open } = w, wave = new Float64Array(N + 1); let p = open ? 1 : 0, s = open ? (1 - 1 / factor(w, E, N)) / (h * M[N - 1]) : 1; wave[N] = p;
    for (let j = N; j > 0; j--) { if (j < N || open) s += h * (V[j] - E) / C * p; p += h * M[j - 1] * s; wave[j - 1] = p; if (Math.abs(p) > 1e80) { p *= 1e-80; s *= 1e-80; for (let i = j - 1; i <= N; i++) wave[i] *= 1e-80; } }
    return wave;
  }

  // How badly a walk from the left fits at the right wall. Zero means that it fits; the sign says which way it runs off.
  // Perfect walls: the height of the wave at the wall. Real walls: how far its slope there is from that of a wave that fades.
  function miss(w, E, wave = new Float64Array(w.N + 1)) {
    walk(w, E, wave); const { N, out } = w, b = N - out; let most = 0; for (let j = out; j <= b; j++) most = Math.max(most, Math.abs(wave[j]));
    if (!w.real) return wave[b] / most;
    const fade = 1 / factor(w, E, N); return (wave[b + 1] - wave[b] * fade) / (1 - fade + 1e-9) / most;
  }

  // The lowest energies at which the wave fits: try an energy, count the zeros, and close in.
  function levels(w, most, top = Infinity) {
    const floor = Math.min(...w.V), found = []; let low = floor;
    if (w.open) { // below the lower wall
      const high = w.top - 1e-9, all = high > floor ? Math.min(most, walk(w, high)) : 0;
      for (let n = 1; n <= all; n++) { let a = low, b = high; for (let i = 0; i < 60 && b - a > 1e-8; i++) { const c = (a + b) / 2; if (walk(w, c) < n) a = c; else b = c; } const E = (a + b) / 2; found.push({ n, E, wave: shape(w, E, n) }); low = a; }
      return found;
    }
    for (let n = 1; n <= most; n++) {
      let a = low, b = Math.max(low, 0) + 40; while (walk(w, b) < n) { a = b; b = floor + 2 * (b - floor); if (a > top) return found; }
      for (let i = 0; i < 60 && b - a > 1e-7; i++) { const c = (a + b) / 2; if (walk(w, c) < n) a = c; else b = c; }
      const E = (a + b) / 2; if (E > top) return found;
      found.push({ n, E, wave: shape(w, E, n) }); low = a;
    }
    return found;
  }
  // The wave of a level: one walk from each end, joined where the wave is large. The chances add up to one.
  function shape(w, E, n) {
    const { N, h, out } = w, l = new Float64Array(N + 1); walk(w, E, l); const r = back(w, E);
    let j0 = out + 1; for (let j = out + 1; j < N - out; j++) if (Math.abs(l[j] * r[j]) > Math.abs(l[j0] * r[j0])) j0 = j;
    const k = l[j0] / r[j0], f = new Float64Array(N + 1); let sum = 0;
    for (let j = 0; j <= N; j++) { f[j] = j <= j0 ? l[j] : k * r[j]; sum += f[j] * f[j] * h; }
    if (w.open) for (const j of [0, N]) sum += f[j] * f[j] * h / (factor(w, E, j) ** 2 - 1 + 1e-12);      // the rest of the wave, further out
    const size = 1 / Math.sqrt(sum); for (let j = 0; j <= N; j++) f[j] *= size;
    return f;
  }

  // Brackets, added up over the grid. `g` is a function of x.
  const bracket = (w, a, g, b) => { let s = 0; for (let j = 0; j <= w.N; j++) s += a[j] * g(w.x[j], j) * b[j]; return s * w.h; };
  const inLayer = (w, f, at) => bracket(w, f, x => share(x - w.h / 2, x + w.h / 2, at - LAYER / 2, at + LAYER / 2), f);
  const inWalls = (w, f) => 1 - bracket(w, f, x => share(x - w.h / 2, x + w.h / 2, -w.L / 2, w.L / 2), f);

  // Light: the floor tilts to and fro as a full cosine. The electron starts on level one. The state is kept as amounts of the
  // levels found above. Each small step turns the hands, pushes, and turns the hands again.
  function shine(w, list, { photon, field, time, samples = 400, perSwing = 48 }) {
    const K = list.length, X = []; for (const a of list) X.push(Float64Array.from(list, b => bracket(w, a.wave, x => x, b.wave)));
    const swing = H / photon, steps = Math.max(8, Math.ceil(time / swing * perSwing)), dt = time / steps, every = Math.max(1, Math.round(steps / samples));
    const re = new Float64Array(K), im = new Float64Array(K), c = list.map(l => Math.cos(l.E * dt / 2 / HBAR)), s = list.map(l => Math.sin(l.E * dt / 2 / HBAR));
    const ar = new Float64Array(K), ai = new Float64Array(K), br = new Float64Array(K), bi = new Float64Array(K), out = { t: [0], re: [], im: [] };
    const keep = () => { out.re.push(Float64Array.from(re)); out.im.push(Float64Array.from(im)); };
    const turn = () => { for (let i = 0; i < K; i++) { const a = re[i]; re[i] = a * c[i] + im[i] * s[i]; im[i] = im[i] * c[i] - a * s[i]; } };
    re[0] = 1; keep();
    for (let j = 0; j < steps; j++) {
      turn(); const q = field * Math.cos(photon / HBAR * (j + 0.5) * dt) * dt / HBAR;
      ar.set(re); ai.set(im);
      for (let k = 1; k <= 4; k++) {                                      // e^(−iqx), as 1 − iqx + …
        for (let i = 0; i < K; i++) { let u = 0, v = 0; const row = X[i]; for (let l = 0; l < K; l++) { u += row[l] * ar[l]; v += row[l] * ai[l]; } br[i] = q / k * v; bi[i] = -q / k * u; }
        for (let i = 0; i < K; i++) { re[i] += ar[i] = br[i]; im[i] += ai[i] = bi[i]; }
      }
      turn(); if (!((j + 1) % every) || j === steps - 1) { out.t.push((j + 1) * dt); keep(); }
    }
    return out;
  }

  return { C, HBAR, H, LAYER, share, build, walk, miss, levels, bracket, inLayer, inWalls, shine };
})();
if (typeof module !== 'undefined') module.exports = WellEngine;
