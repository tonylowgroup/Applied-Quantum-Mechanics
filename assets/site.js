// Equations: each .tex element carries its TeX source in data-tex.
for (const el of document.querySelectorAll('.tex')) {
  try { katex.render('\\displaystyle ' + el.dataset.tex, el, { throwOnError: false }); }
  catch { el.textContent = el.dataset.tex; }
}

// One electron at a time, at a wall with two slits.
//
// Behind the wall, the wave is the sum of small round waves from many points in each open slit (Huygens):
//     psi(x, y) = sum over the points of  (x / r) e^(i k r) / sqrt(r).
// It is computed once for a position of the slits, and then only turned: psi e^(-i w t).
// The picture shows the crests, the places where the real part is positive. A dot lands at the height y
// of the screen with a chance that goes with |psi|^2, taken from the same sum.
{
  const canvas = document.getElementById('slits'), g = canvas.getContext('2d');
  const closeBtn = document.getElementById('close'), againBtn = document.getElementById('again'), count = document.getElementById('count');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const CELL = 3, MOST = 6000, BLUE = [74, 158, 255];
  const wave = document.createElement('canvas'), w2 = wave.getContext('2d');
  const film = document.createElement('canvas'), f2 = film.getContext('2d');
  let W = 0, H = 0, dpr = 1, wall = 0, screen = 0, strip = 0, L = 0, lam = 0, cy = 0, slit = 0, thick = 0;
  let gap = .2, closed = false, dragging = false;               // gap: the distance between the slits, in units of L
  let re = null, im = null, nx = 0, ny = 0, x0 = 0, picture = null, chance = null;
  let hits = 0, due = 0, phase = 0, last = 0, visible = true, raf = 0;

  const open = () => closed ? [-1] : [-1, 1];                   // the upper slit stays open
  const centre = s => cy + s * gap * L / 2;

  // The wave at one point behind the wall
  const psi = (x, y, points, k) => {
    let a = 0, b = 0;
    const dx = x - wall;
    for (const p of points) {
      const dy = y - p, r = Math.sqrt(dx * dx + dy * dy) + 1e-6, s = dx / r / Math.sqrt(r);
      a += s * Math.cos(k * r); b += s * Math.sin(k * r);
    }
    return [a, b];
  };

  const solve = () => {
    const k = 2 * Math.PI / lam, points = [], N = 9;
    for (const s of open()) for (let i = 0; i < N; i++) points.push(centre(s) + ((i + .5) / N - .5) * slit);
    // In front of the wall there is one plain wave. Its height at the wall is set to match the look behind it.
    x0 = Math.max(0, wall - L * .75);
    nx = Math.ceil((screen - x0) / CELL); ny = Math.ceil(H / CELL);
    re = new Float32Array(nx * ny); im = new Float32Array(nx * ny);
    const unit = Math.sqrt(L * .16) / N;
    for (let i = 0; i < nx; i++) {
      const x = x0 + (i + .5) * CELL;
      for (let j = 0; j < ny; j++) {
        let a, b;
        if (x < wall) { a = .62 * Math.cos(k * (x - wall)); b = .62 * Math.sin(k * (x - wall)); }
        else if (x < wall + thick) { a = b = 0; }
        else { [a, b] = psi(x, (j + .5) * CELL, points, k); a *= unit; b *= unit; }
        re[j * nx + i] = a; im[j * nx + i] = b;
      }
    }
    wave.width = nx; wave.height = ny; picture = w2.createImageData(nx, ny);
    for (let q = 0; q < nx * ny; q++) { picture.data[4 * q] = BLUE[0]; picture.data[4 * q + 1] = BLUE[1]; picture.data[4 * q + 2] = BLUE[2]; }
    // The chances along the screen, added up from the top
    const rows = Math.round(H); chance = new Float64Array(rows + 1);
    for (let j = 0; j < rows; j++) { const [a, b] = psi(screen, j + .5, points, k); chance[j + 1] = chance[j] + a * a + b * b; }
  };

  const place = () => {                                          // where the next electron lands
    const n = chance.length - 1, u = Math.random() * chance[n];
    let a = 0, b = n;
    while (b - a > 1) { const m = (a + b) >> 1; chance[m] <= u ? a = m : b = m; }
    return a + (u - chance[a]) / (chance[b] - chance[a]);
  };
  const land = n => {
    f2.fillStyle = 'rgba(244,244,244,.86)';
    const r = W < 560 ? 1.1 : 1.35;
    for (; n > 0 && hits < MOST; n--, hits++) { f2.beginPath(); f2.arc(r + Math.random() * (strip - 2 * r), place(), r, 0, 7); f2.fill(); }
    count.textContent = hits.toLocaleString('en-US');
  };
  const clear = () => { f2.clearRect(0, 0, strip, H); hits = 0; due = 0; count.textContent = '0'; if (still.matches) land(3000); };

  const draw = () => {
    const c = Math.cos(phase), s = Math.sin(phase), d = picture.data;
    for (let q = 0; q < re.length; q++) {
      const v = re[q] * c + im[q] * s;                           // the real part of psi e^(-i w t)
      d[4 * q + 3] = v <= 0 ? 0 : v >= 1 ? 235 : 235 * v;
    }
    w2.putImageData(picture, 0, 0);
    g.clearRect(0, 0, W, H);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(wave, x0, 0, nx * CELL, ny * CELL);
    // The wall
    const edges = [0]; for (const q of open()) edges.push(centre(q) - slit / 2, centre(q) + slit / 2); edges.push(H);
    g.fillStyle = '#8d939d';
    for (let i = 0; i < edges.length; i += 2) g.fillRect(wall, edges[i], thick, edges[i + 1] - edges[i]);
    // The screen, turned towards us, with the dots on it
    g.fillStyle = '#0e0f11'; g.fillRect(screen, 0, strip, H);
    g.drawImage(film, screen, 0, strip, H);
    g.strokeStyle = '#777b85'; g.lineWidth = 1.5; g.strokeRect(screen + .75, -2, strip - 1.5, H + 4);
  };

  const size = () => {
    // On a wide page the picture ends above the buttons
    canvas.style.height = innerWidth > 820 ? canvas.parentElement.querySelector('.try').offsetTop - 14 + 'px' : '';
    const r = canvas.getBoundingClientRect();
    if (r.width < 240 || r.height < 120 || (innerWidth > 820 && r.width < 800)) return;   // not laid out yet
    dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = innerWidth > 820, edge = wide ? Math.max(W * .05, (W - 1240) / 2) : 18;
    strip = wide ? Math.min(92, W * .07) : 46;
    screen = W - edge - strip; wall = wide ? Math.max(W * .5, edge + 548) : W * .2;
    L = screen - wall; lam = Math.max(15, L / 21); slit = lam * 1.25; thick = Math.max(6, lam * .3); cy = H / 2;
    film.width = strip * dpr; film.height = H * dpr; f2.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The picture fades out before it reaches the text
    const from = Math.max(edge + 500, wall - 96);
    canvas.style.setProperty('--from', from + 'px'); canvas.style.setProperty('--to', Math.max(from + 8, wall - 24) + 'px');
    solve(); clear(); draw(); run();
  };

  const step = dt => {
    phase += dt * 5;
    // The first electrons come one by one, slowly enough to count. Then faster, so that the stripes appear.
    due += dt * Math.min(420, 5 + hits * .55);
    const n = Math.floor(due); due -= n; if (n && hits < MOST) land(n);
  };
  const frame = now => {
    raf = 0; if (!picture) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!still.matches) step(dt);
    draw(); run();
  };
  const run = () => { if (!raf && picture && visible && !still.matches) raf = requestAnimationFrame(frame); };
  const change = () => { if (!picture) return; solve(); clear(); draw(); };

  closeBtn.addEventListener('click', () => {
    closed = !closed; closeBtn.setAttribute('aria-pressed', closed); closeBtn.textContent = closed ? 'Open both slits' : 'Close one slit'; change();
  });
  againBtn.addEventListener('click', () => { if (picture) { clear(); draw(); } });
  const at = ev => { const r = canvas.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  const near = ev => { const [x, y] = at(ev); return Math.abs(x - wall) < 40 && [-1, 1].some(s => Math.abs(y - centre(s)) < 40); };
  canvas.addEventListener('pointerdown', ev => { if (near(ev)) { dragging = true; canvas.setPointerCapture(ev.pointerId); } });
  canvas.addEventListener('pointermove', ev => {
    canvas.style.cursor = dragging ? 'grabbing' : near(ev) ? 'grab' : '';
    if (!dragging) return;
    const want = Math.max(.09, Math.min(.42, 2 * Math.abs(at(ev)[1] - cy) / L));
    if (Math.abs(want - gap) > .002) { gap = want; change(); }
  });
  for (const x of ['pointerup', 'pointercancel']) canvas.addEventListener(x, () => { dragging = false; });
  // On touch screens, a finger that starts on a slit moves it; anywhere else it scrolls the page.
  canvas.addEventListener('touchstart', ev => { if (near(ev.touches[0])) ev.preventDefault(); }, { passive: false });

  new ResizeObserver(size).observe(canvas.parentElement);
  new IntersectionObserver(([ev]) => { visible = ev.isIntersecting; if (visible) { last = performance.now(); run(); } }).observe(canvas);
}
