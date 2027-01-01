// Lab 3: the physics. A coil between two ways, a ring that's cooled, one junction, and a loop with two junctions.
//
// There is no flux quantum in here, and Josephson's two equations aren't in here either. The lab knows three things. A field turns
// a hand by q/ħ times the sum of A along its way (lecture 24, 24.2). All the pairs of one piece of superconductor share one wave,
// and a pair has the charge 2e (lecture 26, 26.4). And a pair can hop to the next piece (lecture 27, 27.1). The lab lets the hands
// turn and the pairs hop, in small steps of time, and counts what gets across.
//
// Lengths are in metres, times in seconds, currents in amperes and fluxes in webers. x points to the right. Way a is the lower
// one, way b the upper one, and a positive flux points towards the reader, as in lecture 27.
const LoopEngine = (() => {
  const H = 6.62607015e-34, HBAR = H / (2 * Math.PI), E = 1.602176634e-19, TURN = 2 * Math.PI;

  // ---------- A along a way
  // The coil: A runs around it and falls off as 1/r. The way goes from the source at (−1, 0) to the screen at (1, 0), past the point (0, side)
  function pastCoil(flux, side) {
    const n = 400, points = [[-1, 0], [0, side], [1, 0]]; let sum = 0;
    for (let leg = 0; leg < 2; leg++) { const [[x0, y0], [x1, y1]] = [points[leg], points[leg + 1]], dx = (x1 - x0) / n, dy = (y1 - y0) / n; for (let j = 0; j < n; j++) { const x = x0 + (j + 0.5) * dx, y = y0 + (j + 0.5) * dy; sum += (x * dy - y * dx) / (x * x + y * y); } }
    return flux * sum / TURN;
  }
  // The two hands of one electron behind the coil. Its charge is −e
  const electron = flux => [-1, 1].map(side => { const f = -E / HBAR * pastCoil(flux, 0.5 * side); return [Math.cos(f), Math.sin(f)]; });
  // An even field B through a loop of the width D: A = B r/2, all the way around. Half of the loop, from left to right, below (−1) or above (+1)
  function alongArm(B, D, side) {
    const n = 360, r = D / 2; let sum = 0;
    for (let j = 0; j < n; j++) { const a = Math.PI * (1 - (j + 0.5) / n), x = r * Math.cos(a), y = side * r * Math.sin(a), dx = r * Math.sin(a) * Math.PI / n, dy = -side * r * Math.cos(a) * Math.PI / n; sum += B / 2 * (x * dy - y * dx); }
    return sum;
  }
  const inside = (B, D) => B * Math.PI * D * D / 4;                       // the flux that a field sends through the loop

  // ---------- The ring: 32 places, each with one hand for the pairs there
  // Warm, a hand shrinks, and the heat shakes it. Cold, it grows, and it lines up with its neighbours, because pairs hop between them.
  // Whatever current runs around makes a flux of its own. The colder it gets, the thinner is the skin where it runs, and the smaller is the
  // misfit of the hands that's left deep inside the thick metal. So STIFF grows: the flux of the ring, compared with the misfit.
  const PLACES = 32, STIFF = 500;
  function noise(seed) { let a = seed >>> 0; const one = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return () => Math.sqrt(-2 * Math.log(1 - one())) * Math.cos(TURN * one()); }
  // One run: warm in the field, cooled in the field, then the field goes off. It keeps `keep` pictures of the way there
  function cool(B, D, seed = 1, keep = 0) {
    const n = PLACES, re = new Float64Array(n), im = new Float64Array(n), dr = new Float64Array(n), di = new Float64Array(n), gauss = noise(seed * 7919 + 13), out = [], steps = 3600, dt = 0.05, hop = 9, shake = 0.0005, unit = HBAR / (2 * E);
    let flux = inside(B, D);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, cold = Math.min(1, Math.max(0, (t - 0.12) / 0.5)), a = -0.6 + 1.6 * cold, field = t < 0.74 ? 1 : Math.max(0, 1 - (t - 0.74) / 0.14), from = inside(B * field, D), stiff = STIFF * 200 ** (cold ** 4);
      // The flux in the hole: what comes from outside, and what the current of the pairs adds. The current is the same all around
      let cr = 0, ci = 0; for (let j = 0; j < n; j++) { const m = (j + 1) % n; cr += (re[j] * re[m] + im[j] * im[m]) / n; ci += (im[j] * re[m] - re[j] * im[m]) / n; }
      // The charge is −2e, so on each step around, A wants the next hand to lag behind by 2eA/ħ times the length of the step: that's `link`
      let link = flux / unit / n; for (let r = 0; r < 4; r++) { const c = Math.cos(link), s = Math.sin(link), run = ci * c - cr * s, slope = -(ci * s + cr * c), miss = link - from / unit / n - stiff * run, d = 1 - stiff * slope; link -= miss / d; }      // run: how much more than that it lags behind
      flux = link * n * unit;
      if (keep && (k % Math.round(steps / keep) === 0)) out.push({ t, cold, field, flux, from, hands: Array.from({ length: n }, (_, j) => [re[j], im[j]]) });
      const c = Math.cos(link), s = Math.sin(link), heat = shake * Math.sqrt(dt) * (1.05 - cold);
      for (let j = 0; j < n; j++) {
        const l = (j + n - 1) % n, m = (j + 1) % n, size = re[j] * re[j] + im[j] * im[j], g = a - size - 2 * hop;
        dr[j] = g * re[j] + hop * (re[m] * c - im[m] * s + re[l] * c + im[l] * s); di[j] = g * im[j] + hop * (im[m] * c + re[m] * s + im[l] * c - re[l] * s);
      }
      for (let j = 0; j < n; j++) { re[j] += dt * dr[j] + heat * gauss(); im[j] += dt * di[j] + heat * gauss(); }
    }
    return { flux, turns: turns(re, im), hands: Array.from({ length: n }, (_, j) => [re[j], im[j]]), pictures: out };
  }
  // Walk around the ring once, the way A runs, and add up how much the hands fall behind from place to place
  function turns(re, im) { let sum = 0; for (let j = 0; j < re.length; j++) { const m = (j + 1) % re.length; sum += Math.atan2(im[j] * re[m] - re[j] * im[m], re[j] * re[m] + im[j] * im[m]); } return Math.round(sum / TURN); }

  // ---------- Two pieces of superconductor, and a hop between them
  // Each piece has PAIRS pairs, and one wave for all of them. K is the energy of the hop, for one pair. It's set for the wall of lecture 27, with
  // 10.3 kΩ in a warm room: 3.2 × 10⁻¹⁵ eV, tiny, but there are billions of pairs. How much gets through, the lab finds by counting.
  const PAIRS = 9e9, WALL = 5.0760e-34, R = 50, STEP = 5e-12;
  // One step of time for the two waves: Schrödinger's equation with H = (μ₁, −k*; −k, μ₂), solved exactly for a short time. k = [re, im] is the sum of all hops from 1 to 2
  function step(psi, mu1, mu2, k, dt) {
    const [ar, ai, br, bi] = psi, m = (mu1 + mu2) / 2, d = (mu1 - mu2) / 2, w = Math.hypot(d, k[0], k[1]) || 1e-60, c = Math.cos(w * dt / HBAR), s = Math.sin(w * dt / HBAR) / w;
    // ψ′ = e^(−i m dt/ħ) (c − i s (H − m)) ψ
    const h1r = d * ar - (k[0] * br + k[1] * bi), h1i = d * ai - (k[0] * bi - k[1] * br), h2r = -d * br - (k[0] * ar - k[1] * ai), h2i = -d * bi - (k[0] * ai + k[1] * ar);
    let a = c * ar + s * h1i, b = c * ai - s * h1r, e = c * br + s * h2i, f = c * bi - s * h2r; const p = Math.cos(m * dt / HBAR), q = -Math.sin(m * dt / HBAR);
    return [a * p - b * q, a * q + b * p, e * p - f * q, e * q + f * p];
  }
  // The hops: one entry for each junction, with its strength and with the sum of A on the way from piece 1 to piece 2
  const single = share => [{ k: WALL * share, along: 0 }];
  const loop = (B, D, weak = 1) => [{ k: WALL, along: alongArm(B, D, -1) }, { k: WALL * weak, along: alongArm(B, D, 1) }];
  const hopOf = j => { const f = 2 * E / HBAR * j.along; return [j.k * Math.cos(f), -j.k * Math.sin(f)]; };        // a pair has the charge −2e, so A turns its hand by −2eA/ħ
  const all = js => js.map(hopOf).reduce((s, k) => [s[0] + k[0], s[1] + k[1]], [0, 0]);
  const start = phi => { const a = Math.sqrt(PAIRS); return [a, 0, a * Math.cos(phi), a * Math.sin(phi)]; };
  // Count how many pairs get to piece 2 in a short time, through one junction or through all of them. Each one carries 2e
  function counted(psi, js, dt = STEP) { const after = step(psi, 0, 0, all(js), dt), was = psi[2] ** 2 + psi[3] ** 2, is = after[2] ** 2 + after[3] ** 2; return 2 * E * (is - was) / dt; }
  const angle = psi => Math.atan2(psi[3] * psi[0] - psi[2] * psi[1], psi[2] * psi[0] + psi[3] * psi[1]);              // θ₂ − θ₁
  const refill = psi => { const a = Math.sqrt(PAIRS / (psi[0] ** 2 + psi[1] ** 2)), b = Math.sqrt(PAIRS / (psi[2] ** 2 + psi[3] ** 2)); return [a * psi[0], a * psi[1], b * psi[2], b * psi[3]]; };     // the wires keep both sides equally full

  // Let time run. Either the source sends the current I, and what doesn't get across as pairs has to go through the resistor beside each junction, or a
  // battery holds the voltage V. It gives back what the meters show: [time, voltage, current of the pairs, angle], and the angle goes on counting whole turns
  function run(js, { I = null, V = 0, time = 1e-8, phi = 0, every = 1, dt = STEP }) {
    const out = [], n = Math.round(time / dt), r = R / js.length; let psi = start(phi), sum = phi, last = phi, volts = V, through = 0; const hops = all(js);
    for (let i = 0; i <= n; i++) {
      through = counted(psi, js); if (I !== null) volts = r * (I - through);
      if (i % every === 0) out.push([i * dt, volts, through, sum]);
      psi = refill(step(psi, E * volts, -E * volts, hops, dt)); const a = angle(psi); let d = a - last; d -= TURN * Math.round(d / TURN); sum += d; last = a;
    }
    return out;
  }
  // Without a current from outside, the angle rests where the hop has its lowest energy
  const lowest = js => { const [a, b] = all(js); return Math.hypot(a, b) < 1e-6 * WALL ? 0 : Math.atan2(b, a); };
  // The same as `run`, but only until the angle rests, or has made some whole turns. The steps get longer when little happens
  function follow(js, I, phi, laps, limit = 40000) {
    const hops = all(js), r = R / js.length, most = Math.abs(counted(start(lowest(js) + TURN / 4), js)), long = Math.min(1e-9, 0.08 * HBAR / (2 * E * r * Math.max(most, 1e-15))); let psi = start(phi), sum = phi, last = angle(psi), t = 0, area = 0, volts = 0;
    for (let i = 0; i < limit; i++) {
      volts = r * (I - counted(psi, js)); if (Math.abs(volts) < 1e-11) return { rest: true, phi: sum };
      const rate = 2 * E * Math.abs(volts) / HBAR, dt = Math.min(long, Math.max(2e-12, 0.03 / rate)); psi = refill(step(psi, E * volts, -E * volts, hops, dt)); const a = angle(psi); let d = a - last; d -= TURN * Math.round(d / TURN); last = a;
      if (Math.abs(sum + d - phi) >= laps * TURN) { const f = (laps * TURN - Math.abs(sum - phi)) / Math.abs(d); return { rest: false, phi: sum + f * d, time: t + f * dt, volts: (area + f * dt * volts) / (t + f * dt) }; }
      sum += d; t += dt; area += dt * volts;
    }
    return { rest: true, phi: sum };
  }
  // What a slow voltmeter shows: zero if the angle comes to rest, and otherwise the average over whole turns
  function meter(js, I) {
    const first = follow(js, I, lowest(js), 1); if (first.rest) return { volts: 0, turns: 0, phi: first.phi };
    const laps = first.time > 2e-8 ? 1 : 4, x = follow(js, I, first.phi, laps); return { volts: x.volts, turns: laps / x.time, phi: x.phi };
  }
  // The most that gets across without a voltage: halve the range again and again, and see each time whether the angle comes to rest
  function most(js) {
    let lo = 0, hi = 60e-9 * js.length, phi = lowest(js);
    for (let i = 0; i < 15; i++) { const I = (lo + hi) / 2, x = follow(js, I, phi, 1, 6000); x.rest ? (lo = I, phi = x.phi) : hi = I; }
    return lo;
  }
  // The energy of the hop, averaged over all pairs, at the angle φ: ⟨H⟩ for each of the 2N pairs
  const energy = (js, phi) => { const [kr, ki] = all(js); return -2 * PAIRS * (kr * Math.cos(phi) + ki * Math.sin(phi)); };

  return { H, HBAR, E, R, PAIRS, WALL, STEP, pastCoil, electron, alongArm, inside, cool, PLACES, single, loop, all, hopOf, start, step, counted, angle, lowest, run, meter, most, energy };
})();
if (typeof module !== 'undefined') module.exports = LoopEngine;
