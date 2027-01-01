// Lab 1: the physics. Electrons go through a wall with two slits, and each one makes one dot on the screen.
//
// There is no formula for stripes in here. The lab cuts each slit into 32 points and draws a straight way from each point to each
// place on the screen. A way of length r brings a hand that is turned by k r, and the lab adds up the hands (lecture 1, 1.3).
// A magnetic field turns each hand some more, by q/ħ times the sum of A along the way (lecture 24, 24.2). The lab takes that sum
// step by step, too. In the end, it squares the sum of the hands, and draws each dot at random from the result.
//
// Seen from above: x is the place across the beam, with slit 1 on the left, and z runs from the wall (0) to the screen (L).
// This is the mirror image of the picture in lecture 24. So a positive flux points down here, away from the reader, and way 1
// turns more, as in the lecture. Lengths are in metres, and angles in radians.
const SlitsEngine = (() => {
  const H = 6.62607015e-34, Q = 1.602176634e-19, M = 9.1093837e-31, C = 299792458, FLUX = H / Q;
  const SLIT = 20e-9, POINTS = 32, HALF = 4e-3, STEP = 5e-6, PLACES = 2 * Math.round(HALF / STEP) + 1, STRIP = 1e-6;
  const BEAM = 12700;                                                     // electrons through each open slit in the full time

  // From the voltage to the momentum, with the relation that holds at every speed: (E + mc²)² = p²c² + m²c⁴
  const momentum = volts => { const E = volts * Q; return Math.sqrt(E * E / (C * C) + 2 * M * E); };
  const wavelength = volts => H / momentum(volts);
  const place = j => (j - (PLACES - 1) / 2) * STEP, slot = y => (y + HALF) / STEP;

  // The sum of A along one way, for one flux quantum: from the far source through the slit at x0 to the place y on the screen
  function alongCoil(x0, y, L, zc) { // for a flux towards us: A = Φ/2πr, around a thin coil at (0, zc). Small steps close to it, long ones far away
    const b = Math.abs(x0), end = Math.asinh(L / b), n = 72; let sum = 0, x1 = 0, z1 = 0;
    for (let j = 0; j <= n; j++) {
      const u = -end + 2 * end * j / n, z = zc + b * Math.sinh(u), x = z < 0 ? x0 * Math.max(0, 1 + z / L) : x0 + (y - x0) * z / L;
      if (j) { const xm = (x + x1) / 2, zm = z1 + b * (Math.sinh(u - end / n) - Math.sinh(u - 2 * end / n)) - zc; sum += (zm * (x - x1) - xm * b * Math.cosh(u - end / n) * 2 * end / n) / (xm * xm + zm * zm); }
      x1 = x; z1 = z;
    }
    return FLUX * sum / (2 * Math.PI);
  }
  function alongStrip(x0, y, L, d) { // a strip of field right behind the wall: A points along x, grows inside the strip, and then stays
    const B = FLUX / (d * STRIP), slope = (y - x0) / L, n = 20; let sum = 0;
    for (let j = 0; j < n; j++) sum += B * STRIP * (j + 0.5) / n * slope * STRIP / n;
    return sum + B * STRIP * slope * (L - STRIP);
  }
  const along = (kind, x0, y, L, d) => -(kind === 'strip' ? alongStrip(x0, y, L, d) : alongCoil(x0, y, L, d / 2));       // minus: the flux points away from us

  // The hands of slit 1 and slit 2 at each place on the screen: [re, im, re, im]. Their squares are chances for each metre
  function hands({ volts, d, L, flux = 0, field = 'coil' }) {
    const k = 2 * Math.PI / wavelength(volts), out = [0, 1, 2, 3].map(() => new Float64Array(PLACES)), size = Math.sqrt(SLIT * k / (2 * Math.PI)) / POINTS, coarse = 100, m = (PLACES - 1) / coarse;
    for (const s of [0, 1]) for (let p = 0; p < POINTS; p++) {
      const x0 = (s ? d : -d) / 2 + ((p + 0.5) / POINTS - 0.5) * SLIT, extra = flux ? Array.from({ length: m + 1 }, (_, i) => -Q / (H / (2 * Math.PI)) * flux * along(field, x0, place(i * coarse), L, d)) : null, re = out[2 * s], im = out[2 * s + 1];
      for (let j = 0; j < PLACES; j++) {
        const dx = place(j) - x0, r = Math.sqrt(L * L + dx * dx); let turn = k * dx * dx / (r + L);        // k (r − L), without losing digits
        if (extra) { const i = Math.min(m - 1, Math.floor(j / coarse)), f = j / coarse - i; turn += extra[i] + f * (extra[i + 1] - extra[i]); }      // it changes evenly from place to place
        const a = size / Math.sqrt(r); re[j] += a * Math.cos(turn); im[j] += a * Math.sin(turn);
      }
    }
    return { one: [out[0], out[1]], two: [out[2], out[3]], k };
  }

  // The same two hands at one place, worked out exactly there
  function handsAt(y, { volts, d, L, flux = 0, field = 'coil' }) {
    const k = 2 * Math.PI / wavelength(volts), size = Math.sqrt(SLIT * k / (2 * Math.PI)) / POINTS, out = [[0, 0], [0, 0]];
    for (const s of [0, 1]) for (let p = 0; p < POINTS; p++) {
      const x0 = (s ? d : -d) / 2 + ((p + 0.5) / POINTS - 0.5) * SLIT, dx = y - x0, r = Math.sqrt(L * L + dx * dx), turn = k * dx * dx / (r + L) - (flux ? 2 * Math.PI * flux * along(field, x0, y, L, d) / FLUX : 0), a = size / Math.sqrt(r);
      out[s][0] += a * Math.cos(turn); out[s][1] += a * Math.sin(turn);
    }
    return out;
  }

  // What a pair of hands gives when slit 2 is a bit closed (its hand is `q` long) and turned by `turn`:
  // the squares of each, and the two parts of what comes on top when the hands are added
  function screen(h, { open = 3, q = 1, turn = 0 }) {
    const o1 = open & 1 ? 1 : 0, o2 = open & 2 ? q : 0, c = Math.cos(turn), s = Math.sin(turn), [a, b] = h.one, [u, v] = h.two;
    const r = { p1: new Float64Array(PLACES), p2: new Float64Array(PLACES), re: new Float64Array(PLACES), im: new Float64Array(PLACES), through: o1 * o1 + o2 * o2, first: o1 * o1 };
    for (let j = 0; j < PLACES; j++) {
      const x = o2 * (u[j] * c - v[j] * s), y = o2 * (u[j] * s + v[j] * c), A = o1 * a[j], B = o1 * b[j];
      r.p1[j] = A * A + B * B; r.p2[j] = x * x + y * y; r.re[j] = 2 * (A * x + B * y); r.im[j] = 2 * (B * x - A * y);                 // 2 Re ψ1*ψ2, and what a further turn mixes in
    }
    const total = f => { const t = new Float64Array(PLACES); for (let j = 1; j < PLACES; j++) t[j] = t[j - 1] + (f[j] + f[j - 1]) * STEP / 2; return t; };
    r.sum = { p1: total(r.p1), p2: total(r.p2), re: total(r.re), im: total(r.im) };
    return r;
  }
  const upTo = (t, y) => { const x = Math.min(PLACES - 1, Math.max(0, slot(y))), j = Math.min(PLACES - 2, Math.floor(x)); return t[j] + (x - j) * (t[j + 1] - t[j]); };
  const at = upTo;                                                       // the value of any row at the place y
  const inside = (t, a, b) => upTo(t, b) - upTo(t, a);

  // Chance. Each run has its own list of random numbers, so the same dots come back when only a setting changes
  function random(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function run(seed) {
    const n = Math.round(2 * BEAM + 6 * Math.sqrt(2 * BEAM)), r = random(seed), x = { n, when: new Float64Array(n) }; let t = 0;
    for (const key of ['u', 'record', 'way', 'angle', 'z']) x[key] = new Float64Array(n);
    for (let i = 0; i < n; i++) { t -= Math.log(1 - r()); x.when[i] = t; for (const key of ['u', 'record', 'way', 'angle', 'z']) x[key][i] = r(); }
    return x;
  }

  // Where the electrons of a run land, and `when`, as a part of the full time. `share` of them leave a record of the way. With
  // `loose`, the angle between the two hands is another one for each electron. Each electron looks up its place in the added-up
  // chances with its own random number. kind: 0 no record, 1 recorded on way 1, 2 recorded on way 2.
  function land(scr, x, { share = 0, loose = false } = {}) {
    const last = PLACES - 1, { p1, p2, re, im } = scr.sum, want = BEAM * scr.through, y = new Float32Array(x.n), z = new Float32Array(x.n), when = new Float64Array(x.n), kind = new Uint8Array(x.n); let n = 0;
    for (let i = 0; i < x.n && x.when[i] < want; i++) {
      const k = x.record[i] < share ? (x.way[i] * scr.through < scr.first ? 1 : 2) : 0, phi = loose ? 2 * Math.PI * x.angle[i] : 0, c = Math.cos(phi), s = Math.sin(phi);
      const all = k === 1 ? scr.first : k === 2 ? scr.through - scr.first : scr.through, f = k === 1 ? j => p1[j] : k === 2 ? j => p2[j] : j => p1[j] + p2[j] + c * re[j] + s * im[j];
      const u = x.u[i] * all - (all - f(last)) / 2; if (u < 0 || u >= f(last)) continue;                                     // past the edge of the screen, half of them on each side
      let a = 0, b = last; while (b - a > 1) { const m = (a + b) >> 1; f(m) <= u ? a = m : b = m; }
      y[n] = place(a) + STEP * (u - f(a)) / (f(b) - f(a) || 1); z[n] = x.z[i]; when[n] = x.when[i] / want; kind[n++] = k;
    }
    return { n, y, z, when, kind };
  }

  // Measuring on the finished pattern: the dark places, and the top of a hill
  const vertex = (f, j) => { const a = f(j - 1), b = f(j), c = f(j + 1); return place(j) + STEP * (a - c) / (2 * (a - 2 * b + c) || 1); };
  const added = scr => j => scr.p1[j] + scr.p2[j] + scr.re[j];
  function dark(scr) { const f = added(scr), out = []; for (let j = 1; j < PLACES - 1; j++) if (f(j) < f(j - 1) && f(j) <= f(j + 1) && f(j) < 0.3 * (scr.p1[j] + scr.p2[j])) out.push(vertex(f, j)); return out; }
  function hill(scr) { const f = j => scr.p1[j] + scr.p2[j]; let j = 1; for (let i = 1; i < PLACES - 1; i++) if (f(i) > f(j)) j = i; return j === 1 || j === PLACES - 2 ? null : vertex(f, j); }

  return { H, Q, M, C, FLUX, SLIT, HALF, STEP, PLACES, STRIP, BEAM, momentum, wavelength, place, along, hands, handsAt, screen, at, inside, run, land, dark, hill };
})();
if (typeof module !== 'undefined') module.exports = SlitsEngine;
