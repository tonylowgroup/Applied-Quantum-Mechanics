// Lab 4: the physics. A silver atom is a wave with two amplitudes at each place, one for up and one for down.
// A magnet pulls at it step by step. Two spots, their shares, and what comes out of a second magnet are not put in.
const SpinEngine = (() => {
  const HBAR = 1.054571817e-34, E = 1.602176634e-19, M = 9.1093837e-31, G = 2.00231930436, MU = E * HBAR / 2 / M;      // SI units. MU: one Bohr magneton
  const SILVER = 1.7911e-25, LONG = 0.035, SPEED = 550, KT = SILVER * SPEED ** 2 / 3;                                // the atom, the magnet of 1922, and an oven whose beam is fastest at 550 m/s
  const noise = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const bell = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

  // ---------- Motion: one Bohr magneton in a field that gets stronger upwards. At the ends of the slit, the field changes less.
  const field = (z, y, slope) => 0.1 + slope * z * Math.exp(-((y / 0.47e-3) ** 4));                                     // in tesla
  function flight(slope, speed, y = 0, strength = G / 2) { // how far up it has moved at the end of the magnet
    const n = 120, dt = LONG / speed / n, h = 1e-6; let z = 0, v = 0; for (let j = 0; j < n; j++) { const force = strength * MU * (field(z + h, y, slope) - field(z - h, y, slope)) / (2 * h); v += force / SILVER * dt / 2; z += v * dt; v += force / SILVER * dt / 2; } return z;
  }

  // ---------- Spin: the wave along the axis of the magnet, in units of that distance
  const STEPS = 32, EDGE = 6, CELLS = 2 * (STEPS + EDGE) + 1, MID = STEPS + EDGE;                                       // 32 steps to each side
  const wave = (a, b) => { const w = new Float64Array(4 * CELLS); let all = 0; for (let j = -3; j <= 3; j++) all += Math.exp(-j * j / 2); for (let j = -3; j <= 3; j++) { const f = Math.sqrt(Math.exp(-j * j / 2) / all), k = 4 * (MID + j); w[k] = a[0] * f; w[k + 1] = a[1] * f; w[k + 2] = b[0] * f; w[k + 3] = b[1] * f; } return w; };
  // One step: the energy −μ·B has Pauli's tables in it. So the field pulls up to one cell one way and one cell the other way, and n·σ says how the two mix
  function step(w, [nx, ny, nz], way) {
    const out = new Float64Array(4 * CELLS);
    for (let j = 1; j < CELLS - 1; j++) {
      const l = 4 * (j - 1), r = 4 * (j + 1), k = 4 * j, d0 = way * (w[l] - w[r]), d1 = way * (w[l + 1] - w[r + 1]), d2 = way * (w[l + 2] - w[r + 2]), d3 = way * (w[l + 3] - w[r + 3]);
      out[k] = (w[l] + w[r] + nz * d0 + nx * d2 + ny * d3) / 2; out[k + 1] = (w[l + 1] + w[r + 1] + nz * d1 + nx * d3 - ny * d2) / 2;                 // σz on top, σx and −iσy from below
      out[k + 2] = (w[l + 2] + w[r + 2] + nx * d0 - ny * d1 - nz * d2) / 2; out[k + 3] = (w[l + 3] + w[r + 3] + nx * d1 + ny * d0 - nz * d3) / 2;
    }
    return out;
  }
  // A whole magnet, for ket up and for ket down. Any other ket is a sum of these two
  const made = new Map();
  function magnet(n, back = false) {
    const key = n.map(x => x.toFixed(6)).join() + back; if (made.has(key)) return made.get(key);
    const run = (a, b) => { let w = wave(a, b); for (let j = 0; j < STEPS; j++) w = step(w, n, 1); if (back) for (let j = 0; j < STEPS; j++) w = step(w, n, -1); return w; };
    const value = { up: run([1, 0], [0, 0]), down: run([0, 0], [1, 0]) }; if (made.size > 400) made.clear(); made.set(key, value); return value;
  }
  const size = k => k[0] * k[0] + k[1] * k[1] + k[2] * k[2] + k[3] * k[3], long = k => { const s = 1 / Math.sqrt(size(k)); return k.map(x => x * s); };          // a ket: [up, down], each with its real and imaginary part
  const at = ({ up, down }, [a, b, c, d], j) => { const k = 4 * j, o = [0, 0, 0, 0]; for (let i = 0; i < 4; i += 2) { o[i] = a * up[k + i] - b * up[k + i + 1] + c * down[k + i] - d * down[k + i + 1]; o[i + 1] = a * up[k + i + 1] + b * up[k + i] + c * down[k + i + 1] + d * down[k + i]; } return o; };
  // One atom goes through. It lands at one place, and its ket is the one that the wave has there
  function ask(ket, n, r) {
    const m = magnet(n); let left = r(), j = 0, k; for (; j < CELLS; j++) { k = at(m, ket, j); left -= size(k); if (left <= 0) break; } j = Math.min(j, CELLS - 1);
    const place = (j - MID) / STEPS; return { place, says: place > 0 ? 1 : -1, ket: long(k) };
  }
  // The two beams are brought back together before anybody looks. Then there is no place to read, and the whole wave goes on
  function rejoin(ket, n) { const m = magnet(n, true); return long(at(m, ket, MID)); }
  const share = (ket, n) => { const m = magnet(n); let s = 0; for (let j = MID + 1; j < CELLS; j++) s += size(at(m, ket, j)); return s; };                    // the part of the wave that goes along n

  // ---------- Where the atoms come from
  const hot = r => long([bell(r), bell(r), bell(r), bell(r)]);                                                          // an oven: any ket, as chance has it
  const prepared = new Map(), pointing = n => { const key = n.map(x => x.toFixed(6)).join(); if (!prepared.has(key)) { const r = noise(77); let a; do a = ask(hot(r), n, r); while (a.says < 0); prepared.set(key, a.ket); } return prepared.get(key); };       // the upper beam of a magnet along n
  const from = (list, r) => { if (!list) return hot(r); let x = r(); for (const [p, n] of list) { x -= p; if (x <= 0) return n.length === 4 ? long(n) : pointing(n); } const n = list.at(-1)[1]; return n.length === 4 ? long(n) : pointing(n); };
  function ovenSpeed(r) { for (;;) { const v = r() * 3 * SPEED, f = (v / SPEED) ** 3 * Math.exp(1.5 * (1 - (v / SPEED) ** 2)); if (r() < f) return v; } }               // fast atoms leave the oven more often, hence the third power

  // ---------- The experiments. Each gives a list of atoms, one after the other
  function plate({ slope, oven, speed = SPEED, n, seed }) { // 1922: each atom with its own place in the slit
    const r = noise(seed * 7919 + 1), out = { n, z: new Float64Array(n), y: new Float64Array(n), says: new Int8Array(n) }, up = [0, 0, 1];
    for (let i = 0; i < n; i++) { const a = ask(hot(r), up, r), y = (r() - 0.5) * 0.9e-3, v = oven ? ovenSpeed(r) : speed; out.y[i] = y; out.z[i] = (r() - 0.5) * 3e-5 + bell(r) * 4e-6 + a.place * flight(slope, v, y); out.says[i] = a.says; } return out;
  }
  const tilt = (a, b = 0) => [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)];
  // A row of magnets. stops: for each one its axis, and what stands behind it: 'up' keeps the beam along the axis, 'down' the other one, 'look' lets both go on
  // but notes the way, 'join' brings them back together. Behind the last one is the screen
  function row(list, stops, { n, seed }) {
    const r = noise(seed * 7919 + 2), out = { n, end: new Int8Array(n), says: new Int8Array(n), place: new Float32Array(n), side: new Float32Array(n), first: new Int8Array(n) };     // first: what the first magnet of the row was told. end: the magnet where it was stopped, or the number of magnets
    for (let i = 0; i < n; i++) {
      let ket = from(list, r), j = 0, a = null; for (; j < stops.length; j++) { const { n: axis, then } = stops[j]; if (then === 'join') { ket = rejoin(ket, axis); continue; } a = ask(ket, axis, r); ket = a.ket; if (!j) out.first[i] = a.says; if (then === 'up' && a.says < 0 || then === 'down' && a.says > 0) break; }
      out.end[i] = j; out.says[i] = a ? a.says : 0; out.place[i] = a ? a.place : 0; out.side[i] = bell(r);
    }
    return out;
  }
  return { HBAR, MU, G, SILVER, LONG, SPEED, STEPS, noise, bell, flight, field, ask, rejoin, share, hot, pointing, from, plate, row, tilt, size, magnet, at, MID, CELLS };
})();
if (typeof module !== 'undefined') module.exports = SpinEngine;
