// Lab 5: the physics. Schrödinger's equation for one energy, walked back in small steps from the exit to the entrance, for a
// wall of any shape. A second part lets an electron leak out of a level in small steps of time. No matrices of layers, no
// area under κ, no sum of echoes: those are the equations that the lab is compared with.
const WallEngine = (() => {
  const H = 1.054571817e-34, E0 = 1.602176634e-19, M = 9.1093837e-31;
  const NM = 2 * M * E0 / (H * H) * 1e-18;                  // 2m/ħ² for an electron, per eV and nm²
  const HBAR = H / E0 * 1e15;                               // ħ in eV fs
  const KNOCKS = 1e15;                                      // an electron on the floating gate knocks about this often each second (lecture 11)

  // A wall is a list of pieces [from, to, V(x), mass], with a flat ground on both sides: {left: V, right: V, mass}.
  // The walk: ψ and q = ψ'/mass have no jump. It starts behind the wall with one wave that runs to the right, and it goes
  // back with the method of Runge and Kutta. Long walks are scaled, and `log` keeps the logarithm of the scale.
  function walk({ pieces, left, right, mass = 1, unit = NM, E, step, exit, keep }) {
    const kR = Math.sqrt(unit * mass * (E - right)), kL = Math.sqrt(unit * mass * (E - left)), out = keep ? [] : null;
    let a = 1, b = 0, [c, d] = exit || [0, kR / mass], log = 0;            // ψ = a + ib, q = c + id
    const end = pieces.at(-1)[1]; if (keep) out.push([end, a, b, 0]);
    for (let j = pieces.length - 1; j >= 0; j--) {
      const [x0, x1, V, m] = pieces[j], n = Math.max(4, Math.ceil((x1 - x0) / step)), h = -(x1 - x0) / n, u = unit;
      for (let i = 0; i < n; i++) {
        const x = x1 + i * h, v1 = u * (V(x) - E), v2 = u * (V(x + h / 2) - E), v3 = u * (V(x + h) - E);
        const s = (p, q) => {                                 // one step of ψ' = m q, q' = 2(V - E)/ħ² ψ
          const k1 = m * q, l1 = v1 * p, k2 = m * (q + h / 2 * l1), l2 = v2 * (p + h / 2 * k1), k3 = m * (q + h / 2 * l2), l3 = v2 * (p + h / 2 * k2), k4 = m * (q + h * l3), l4 = v3 * (p + h * k3);
          return [p + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), q + h / 6 * (l1 + 2 * l2 + 2 * l3 + l4)];
        };
        [a, c] = s(a, c); [b, d] = s(b, d);
        const big = Math.abs(a) + Math.abs(b); if (big > 1e60) { a /= big; b /= big; c /= big; d /= big; log += Math.log(big); }
        if (keep) out.push([x + h, a, b, log]);
      }
    }
    // In front of the wall there are two waves. Ar + iAi comes in, and the rest goes back
    const Ar = (a + mass * d / kL) / 2, Ai = (b - mass * c / kL) / 2, flow = exit ? exit[1] * mass : kR, lnT = Math.log(flow / kL) - Math.log(Ar * Ar + Ai * Ai) - 2 * log;
    const Br = a - Ar, Bi = b - Ai;
    return { lnT, T: Math.exp(lnT), A: [Ar, Ai], B: [Br, Bi], log, kL, kR, points: out, start: pieces[0][0], end };
  }
  // The wave for the picture, with the incoming wave of length one: a list of [x, real part, imaginary part]
  function wave(w, from, to, n = 400) {
    const r = walk({ ...w, keep: true }), [Ar, Ai] = r.A, N = Ar * Ar + Ai * Ai, out = [], unitless = (a, b, lg) => { const f = Math.exp(lg - r.log); return [(a * Ar + b * Ai) / N * f, (b * Ar - a * Ai) / N * f]; };
    for (let i = 0; i < n; i++) { const x = from + (r.start - from) * i / n, p = r.kL * (x - r.start), c = Math.cos(p), s = Math.sin(p), [Br, Bi] = r.B; out.push([x, ...unitless(Ar * c - Ai * s + Br * c + Bi * s, Ai * c + Ar * s + Bi * c - Br * s, r.log)]); }
    const P = r.points, skip = Math.max(1, Math.floor(P.length / n)); for (let i = P.length - 1; i >= 0; i -= skip) { const [x, a, b, lg] = P[i]; out.push([x, ...unitless(a, b, lg)]); }
    for (let i = 0; i <= n; i++) { const x = r.end + (to - r.end) * i / n, p = r.kR * (x - r.end); out.push([x, ...unitless(Math.cos(p), Math.sin(p), 0)]); }
    return { ...r, list: out };
  }

  // ---------- The walls of the lectures. Lengths in nm, energies in eV
  const flat = (d, V0, E) => ({ pieces: [[0, d, () => V0, 1]], left: 0, right: 0, E, step: 0.004 });
  const FERMI = 5;                                          // the electrons in the tip and in the metal: 5 eV above the lowest level
  const gap = (d, phi) => flat(d, FERMI + phi, FERMI);
  const OXIDE = { phi: 3.1, mass: 0.42, sea: 1 };           // the wall of glass stands 3.1 eV above the topmost electrons, and these lie 1 eV above the lowest ones
  const glass = (d, F, below = 0) => ({ pieces: [[0, d, x => OXIDE.sea + OXIDE.phi - F * x, OXIDE.mass]], left: 0, right: -F * d, E: OXIDE.sea - below, step: 0.02 });
  function current(d, F) { // A per m²: each electron of the sea knocks with its own energy along x, w below the top. Where the sea on the other side is filled too, as many come back
    const end = OXIDE.sea * 0.98, c = Math.min(end, F * d), part = (a, b) => { const n = 2 * Math.ceil((b - a) / 0.04), h = (b - a) / n; let sum = 0; for (let i = 0; i <= n; i++) { const w = a + i * h; sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * Math.min(w, F * d) * walk(glass(d, F, w)).T; } return n ? sum * h / 3 : 0; };
    return E0 * M / (2 * Math.PI ** 2 * H ** 3) * (part(0, c) + part(c, end)) * E0 * E0;
  }
  const GAAS = { V: 0.3, mass: 0.067 };
  const two = (w, L, E, { V = GAAS.V, mass = GAAS.mass, step = 0.02 } = {}) => ({ pieces: [[0, w, () => V, mass], [w, w + L, () => 0, mass], [w + L, 2 * w + L, () => V, mass]], left: 0, right: 0, mass, E, step });
  const single = (w, E, { V = GAAS.V, mass = GAAS.mass } = {}) => ({ pieces: [[0, w, () => V, mass]], left: 0, right: 0, mass, E, step: 0.02 });

  // ---------- A nucleus. Lengths in fm, energies in MeV. Outside, only the electric push is left
  const NUCLEI = { U: { name: 'uranium-238', Z: 90, A: 234, E: 4.27 }, Po: { name: 'polonium-212', Z: 82, A: 208, E: 8.95 } };
  const PUSH = 1.439964, HC = 197.32698, ALPHA = 3727.379, NUCLEON = 931.494;
  const edge = A => 1.2 * (Math.cbrt(A) + Math.cbrt(4)), reduced = A => ALPHA * A * NUCLEON / (ALPHA + A * NUCLEON);
  function nucleus(key, E) {
    const { Z, A } = NUCLEI[key], a = edge(A), mu = reduced(A), unit = 2 * mu / HC ** 2, V = r => 2 * Z * PUSH / r, far = 5 * 2 * Z * PUSH / E;
    const k = Math.sqrt(unit * (E - V(far))), dk = unit * V(far) / far / (2 * k);       // far outside, the wave runs out, and its wavelength still shrinks slowly
    return { pieces: [[a, far, V, 1]], left: 0, right: V(far), unit, E, step: 0.02, exit: [-dk / (2 * k), k], V, a, mu };
  }
  const speed = (key, E) => 2.99792458e8 * Math.sqrt(2 * E / reduced(NUCLEI[key].A));       // m/s, inside
  const halfLife = (key, E) => { const n = nucleus(key, E); return Math.LN2 * 2 * n.a * 1e-15 / speed(key, E) * Math.exp(-walk(n).lnT); };       // s: knocks per second, times the chance per knock

  // Where the peak is, and how wide it is at half its height: look at many energies, and then more and more closely
  function peak(f, a, b, n = 120) {
    let best = a, top = -Infinity; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, v = f(x); if (v > top) { top = v; best = x; } }
    let w = (b - a) / n; while (w > (b - a) * 1e-9) { for (const x of [best - w, best - w / 2, best + w / 2, best + w]) { const v = f(x); if (v > top) { top = v; best = x; } } w /= 2; }
    const half = top - Math.LN2, side = s => { let lo = 0, hi = (b - a) * 1e-7; while (f(best + s * hi) > half && hi < b - a) hi *= 1.6; for (let i = 0; i < 46; i++) { const m = (lo + hi) / 2; f(best + s * m) > half ? lo = m : hi = m; } return lo; };
    return { at: best, top: Math.exp(top), width: side(-1) + side(1) };
  }

  // ---------- One electron in the level between two walls, and then it's let go. Time in fs. Each step of time solves one system of
  // equations (Crank and Nicolson). At both ends, a wave with the energy of the level can leave
  function leak(w, L, Er, { time = 10000, steps = 1600, dx = 0.1, side = 8, shots = 200 } = {}) {
    const { V, mass } = GAAS, n = Math.round((2 * w + L + 2 * side) / dx) + 1, c = 1 / (NM * mass * dx * dx), x0 = -side, dt = time / steps, g = dt / (2 * HBAR), k = Math.sqrt(NM * mass * Er);
    const box = x => { const lap = (p, q) => Math.max(0, Math.min(x + dx / 2, q) - Math.max(x - dx / 2, p)) / dx; return V * (lap(0, w) + lap(w + L, 2 * w + L)); }, U = new Float64Array(n); for (let i = 0; i < n; i++) U[i] = box(x0 + i * dx);
    // the start: the level of the well when the walls never end
    const mid = w + L / 2, kap = Math.sqrt(NM * mass * (V - Er)), kw = Math.sqrt(NM * mass * Er); let pr = new Float64Array(n), pi = new Float64Array(n), norm = 0;
    for (let i = 0; i < n; i++) { const y = Math.abs(x0 + i * dx - mid); pr[i] = y < L / 2 ? Math.cos(kw * y) : Math.cos(kw * L / 2) * Math.exp(-kap * (y - L / 2)); norm += pr[i] ** 2; }
    // (1 + ig(H - Er)) ψ' = (1 - ig(H - Er)) ψ, with ψ' = ± ikψ at the ends
    const dr = new Float64Array(n), di = new Float64Array(n); for (let i = 0; i < n; i++) { dr[i] = 2 * c + U[i] - Er; }
    const t = 2 * Math.asin(Math.min(1, k * dx / 2)); for (const i of [0, n - 1]) { dr[i] -= c * Math.cos(t); di[i] -= c * Math.sin(t); }       // the neighbour outside: ψ e^(ik dx)
    const cr = new Float64Array(n), ci = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n); // the forward sweep, done once
    { let zr = 1 - g * di[0], zi = g * dr[0], q = zr * zr + zi * zi; br[0] = zr / q; bi[0] = -zi / q; for (let i = 1; i < n; i++) { cr[i - 1] = g * c * bi[i - 1]; ci[i - 1] = -g * c * br[i - 1]; zr = 1 - g * di[i] - g * c * ci[i - 1]; zi = g * dr[i] + g * c * cr[i - 1]; q = zr * zr + zi * zi; br[i] = zr / q; bi[i] = -zi / q; } }
    const inside = () => { let s = 0; for (let i = 0; i < n; i++) { const x = x0 + i * dx; if (x >= 0 && x <= 2 * w + L) s += pr[i] ** 2 + pi[i] ** 2; } return s / norm; };
    const first = inside(), list = [[0, 1]], each = Math.round(steps / shots), waves = [[pr.slice(), pi.slice()]], rr = new Float64Array(n), ri = new Float64Array(n);
    for (let j = 1; j <= steps; j++) {
      for (let i = 0; i < n; i++) { const ar = pr[i - 1] || 0, ai = pi[i - 1] || 0, er = pr[i + 1] || 0, ei = pi[i + 1] || 0, hr = dr[i] * pr[i] - di[i] * pi[i] - c * (ar + er), hi = dr[i] * pi[i] + di[i] * pr[i] - c * (ai + ei); rr[i] = pr[i] + g * hi; ri[i] = pi[i] - g * hr; }
      for (let i = 0; i < n; i++) { let yr = rr[i], yi = ri[i]; if (i) { yr += -g * c * ri[i - 1]; yi += g * c * rr[i - 1]; } rr[i] = yr * br[i] - yi * bi[i]; ri[i] = yr * bi[i] + yi * br[i]; }
      pr[n - 1] = rr[n - 1]; pi[n - 1] = ri[n - 1]; for (let i = n - 2; i >= 0; i--) { pr[i] = rr[i] - (cr[i] * pr[i + 1] - ci[i] * pi[i + 1]); pi[i] = ri[i] - (cr[i] * pi[i + 1] + ci[i] * pr[i + 1]); }
      if (j % each === 0) { list.push([j * dt, inside() / first]); waves.push([pr.slice(), pi.slice()]); }
    }
    return { list, waves, x0, dx, n, norm };
  }

  return { NM, HBAR, E0, M, H, KNOCKS, FERMI, OXIDE, GAAS, NUCLEI, PUSH, walk, wave, flat, gap, glass, current, two, single, nucleus, edge, reduced, speed, halfLife, peak, leak };
})();
if (typeof module !== 'undefined') module.exports = WallEngine;
