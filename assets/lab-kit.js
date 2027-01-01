// What the labs share: numbers as text, drawing on a canvas, equations with KaTeX, and the bar with the tasks. No physics here.
// It follows the kit of the Applied Electromagnetics labs.
const LabKit = (() => {
  const $ = id => document.getElementById(id);
  // Colours as in the videos: first state blue, second state violet, amounts amber, pushes green, clock hands pink, walls grey,
  // chances and levels white, zero coral, names orange.
  const INK = { white: '#f4f4f4', soft: '#b9bdc6', rule: '#34363c', blue: '#5aa9ff', violet: '#b195f7', amber: '#ffb347', green: '#8fd06c', pink: '#ef8fd0', wall: '#4b4e57', zero: '#ff8090', orange: '#ffb07a', back: '#191a1d' };

  // ---------- Numbers as text
  const neat = s => String(s).replace('-', '−');
  const plain = (v, d = 3) => neat(String(Number(v.toFixed(d)) || 0));                                  // no zeros at the end
  const fixed = (v, d) => { const t = v.toFixed(d); return neat(Number(t) ? t : t.replace('-', '')); };    // always d digits
  const sig = v => { const a = Math.abs(v); return fixed(v, a >= 99.95 ? 1 : a >= 9.995 ? 1 : 2); };     // energies: 168.4, 56.1, 1.92
  const percent = (v, d = 1) => (v > 1e-8 && v < 0.5 * 10 ** (-d - 2) ? '< ' + plain(10 ** -d, d) : plain(v * 100, d)) + '%';
  const again = ['reload', 'back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type);
  const number = text => { // also 1/2 and ½
    const s = text.trim(), t = (/^[1-9]\d{0,2}([, ]\d{3})+(\.\d+)?$/.test(s) ? s.replace(/[, ]/g, '') : s).replace(',', '.').replace('−', '-').replace(/½|¼|¾/, c => ({ '½': '.5', '¼': '.25', '¾': '.75' })[c]), [a, b] = t.split('/').map(parseFloat); return b ? a / b : a;
  };

  // ---------- Page
  const put = (el, value) => { if (el.textContent !== value) el.textContent = value; };
  const fill = bar => {
    const at = v => 100 * (v - bar.min) / (bar.max - bar.min), a = at(+bar.value), b = bar.min < 0 ? at(0) : 0;     // filled from zero
    bar.style.setProperty('--from', Math.min(a, b) + '%'); bar.style.setProperty('--at', Math.max(a, b) + '%');
  };
  const tex = (el, code) => { try { katex.render('\\displaystyle ' + code, el, { throwOnError: false }); } catch { el.textContent = code; } };
  const texOnPage = () => { for (const el of document.querySelectorAll('.tex[data-tex]')) tex(el, el.dataset.tex); };

  // ---------- Drawing
  const boxes = new Map();
  const sheet = id => {
    const c = $(id), b = boxes.get(c), k = Math.min(3, devicePixelRatio || 1);
    if (!b || !b.w) return null;
    if (c.width !== Math.round(b.w * k) || c.height !== Math.round(b.h * k)) { c.width = Math.round(b.w * k); c.height = Math.round(b.h * k); }
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, b.w, b.h); g.lineJoin = 'round'; g.lineCap = 'butt';
    return { g, w: b.w, h: b.h, small: b.w < 560 };
  };
  const path = (g, points) => { g.beginPath(); points.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); };
  const stroke = (g, color, width, points, dash = []) => { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); path(g, points); g.stroke(); g.setLineDash([]); };
  const area = (g, color, points) => { g.fillStyle = color; path(g, points); g.closePath(); g.fill(); };
  const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const arrow = (g, [x0, y0], [x1, y1], color, width = 3, size = 10) => {
    const len = Math.hypot(x1 - x0, y1 - y0); if (len < 0.6) return;
    const n = Math.min(size, len * 0.7), u = (x1 - x0) / len, v = (y1 - y0) / len, a = x1 - u * n, b = y1 - v * n;
    stroke(g, color, width, [[x0, y0], [a, b]]); area(g, color, [[x1, y1], [a - v * n * 0.5, b + u * n * 0.5], [a + v * n * 0.5, b - u * n * 0.5]]);
  };
  const SANS = '"Nunito Sans","Avenir Next",Avenir,system-ui,sans-serif';
  const say = (g, line, x, y, { color = INK.white, size = 15, align = 'left', weight = 600, halo } = {}) => {
    g.font = `${weight} ${size}px ${SANS}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const wide = g.measureText(line).width, at = align === 'right' ? x - wide : align === 'center' ? x - wide / 2 : x;
    if (halo) { g.fillStyle = halo === true ? 'rgba(25,26,29,.82)' : halo; g.beginPath(); g.roundRect(at - 4, y - size * 0.95, wide + 8, size * 1.3, 4); g.fill(); }
    g.fillStyle = color; g.fillText(line, at, y); return wide;
  };
  const nice = q => { const p = 10 ** Math.floor(Math.log10(q)), r = q / p; return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * p; };
  const ticks = (a, b, n) => { const d = nice((b - a) / n), out = []; for (let j = Math.ceil(a / d - 1e-9); j * d <= b + 1e-9 * d; j++) out.push(Number((j * d).toPrecision(12))); return out; };

  // The frame of a graph. It gives back the two functions that turn values into places.
  function axes(p, [a, b], [lo, hi], { xs, ys, xname, yname, xshow = v => plain(v), yshow = v => plain(v) }) {
    const { g, w, h, small } = p, x0 = small ? 46 : 58, x1 = w - 14, y0 = h - 24, y1 = 24, X = v => x0 + (x1 - x0) * (v - a) / (b - a), Y = v => y0 - (y0 - y1) * (v - lo) / (hi - lo);
    for (const v of ys) { stroke(g, v ? INK.rule : '#6d717b', v ? 1 : 1.4, [[x0, Y(v)], [x1, Y(v)]]); say(g, yshow(v), x0 - 8, Y(v) + 5, { color: INK.soft, size: 13, align: 'right', weight: 500 }); }
    let edge = -99; const wide = say(g, xname, x1, h - 6, { color: INK.soft, size: 13, align: 'right', weight: 500 }); for (const v of xs) { const x = X(v), t = xshow(v); if (x - edge < 30 || xname && x > x1 - wide - 16) continue; stroke(g, '#6d717b', 1, [[x, y0], [x, y0 + 4]]); say(g, t, Math.min(x, w - 12), h - 6, { color: INK.soft, size: 13, align: 'center', weight: 500 }); edge = x; }
    say(g, yname, x0 - 8 > 0 ? 4 : 0, 13, { color: INK.soft, size: 13, weight: 500 }); return { ...p, X, Y, x0, x1, y0, y1 };
  }

  // The white sheet: each equation has a name, a number and some lines. Only what has changed is set again.
  function writeSheet({ out, say: said, small }) {
    const ol = $('equations'); put($('eq-say'), said); put($('eq-small'), small);
    while (ol.children.length > out.length) ol.lastChild.remove();
    out.forEach((eq, i) => {
      let li = ol.children[i]; if (!li) { li = document.createElement('li'); ol.append(li); }
      li.className = eq.star ? 'star' : ''; const head = `${eq.name}${eq.star ? ' ★' : ''} <small>(${eq.num})</small>`; if (!li.firstChild) li.append(document.createElement('h3')); if (li.dataset.head !== head) { li.dataset.head = head; li.firstChild.innerHTML = head; }
      while (li.children.length > eq.lines.length + 1) li.lastChild.remove();
      eq.lines.forEach((l, k) => {
        let ln = li.children[k + 1]; if (!ln) { ln = document.createElement('div'); ln.className = 'ln'; ln.innerHTML = '<div class="tex"></div><output class="res"></output><output class="chip"></output><div class="how"></div>'; li.append(ln); }
        const [t, res, chip, how] = ln.children; if (ln.dataset.code !== l.code) { ln.dataset.code = l.code; ln.classList.remove('wide'); tex(t, l.code); }
        put(res, l.res); put(chip, l.got === null ? l.wait || 'not yet' : l.got); chip.className = 'chip' + (l.got === null ? ' none' : l.same ? ' same' : l.ok ? ' ok' : ''); chip.hidden = l.got === ''; put(how, l.how || ''); how.hidden = !l.how;
        if (!ln.classList.contains('wide') && t.scrollWidth > t.clientWidth + 1) ln.classList.add('wide');
      });
    });
  }

  // Drag on a canvas: act gets the place of the pointer and the size of the canvas. A finger may also want to scroll the page,
  // so it only counts when it moves sideways or taps, or when `grab` says that it has landed on a handle.
  const drag = (id, act, grab) => {
    let on = false, sure = false, x0 = 0; const c = $(id), place = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
    c.addEventListener('pointerdown', e => { on = true; x0 = e.clientX; sure = e.pointerType !== 'touch'; c.setPointerCapture(e.pointerId); if (sure) act(...place(e)); });
    c.addEventListener('pointermove', e => { if (on && (sure ||= Math.abs(e.clientX - x0) > 6)) act(...place(e)); });
    c.addEventListener('pointerup', e => { if (on && !sure) act(...place(e)); on = false; });
    c.addEventListener('pointercancel', () => { on = false; });
    if (grab) c.addEventListener('touchstart', e => { if (e.touches.length === 1 && grab(...place(e.touches[0]))) { sure = true; e.preventDefault(); } }, { passive: false });
  };

  // ---------- Tasks. Their texts are in the list #tries at the end of the page, and the bar at the foot of the lab shows one of
  // them. `setUp` gets a task's settings. A prediction sets the lab up too, but only the first time, so that no work is lost.
  function taskBar(setUp, clean) {                                        // clean: each task starts with its own set-up, so that the one before gives nothing away
    const tasks = [...$('tries').children], html = (id, x) => { $(id).innerHTML = x; };
    let task = 0, ready = -1; const tab = 'task ' + location.pathname, note = () => { try { sessionStorage.setItem(tab, task + ' ' + ready); } catch { /* not allowed in some frames */ } };                                             // the task that the lab is set up for
    const answer = open => {
      $('task-a').hidden = !open; $('task-check').setAttribute('aria-expanded', open); put($('task-check'), open ? 'Hide the answer' : 'Check your answer'); $('task-guess').classList.toggle('checked', open); $('task').classList.toggle('open', open);
      const li = tasks[task], mine = [...$('task-guess').children].findIndex(b => b.getAttribute('aria-pressed') === 'true'), why = mine < 0 || mine === +li.dataset.right ? '' : (li.dataset.why || '').split('|')[mine]; $('task-a').querySelector('.why')?.remove();
      if (open && why) $('task-a').insertAdjacentHTML('afterbegin', `<p class="why">You said “${$('task-guess').children[mine].innerHTML}”. ${why}</p>`);      // why that was tempting
    };
    const fold = shut => { $('task').classList.toggle('shut', shut); $('task-fold').setAttribute('aria-expanded', !shut); put($('task-fold'), shut ? 'Show' : 'Hide'); };
    const showTask = j => {
      task = j; $('task').classList.toggle('set-up', ready === j); const li = tasks[j], { guess, right } = li.dataset;
      html('task-name', `<small>Task ${j + 1} of ${tasks.length}</small> ${li.querySelector('h3').innerHTML}`); html('task-q', li.querySelector('.q').innerHTML);
      html('task-a', `<p>${li.querySelector('.a').innerHTML}</p><p class="from">${li.querySelector('.from').innerHTML}</p>`);
      const rest = $('task-a').querySelector('.more'), show = document.createElement('button');
      if (rest) { show.type = 'button'; show.className = 'read-on'; show.textContent = 'Read on'; rest.hidden = true; rest.before(show); show.addEventListener('click', () => { rest.hidden = false; show.remove(); reveal(); }); }     // the picture stays in view until more is asked for
      html('task-guess', guess.split('|').map((x, k) => `<button type="button" aria-pressed="false"${k === +right ? ' data-right' : ''}>${x}</button>`).join(''));
      $('task-prev').disabled = !j; $('task-next').disabled = j === tasks.length - 1; note(); answer(false);
    };
    const begin = () => { ready = task; note(); $('task').classList.add('set-up'); setUp(JSON.parse(tasks[task].dataset.task)); show(); };
    const show = () => { (matchMedia('(max-width: 680px)').matches && $('picture') || $('bench')).scrollIntoView({ behavior: 'instant' }); reveal(); };
    const reveal = () => requestAnimationFrame(() => requestAnimationFrame(() => { // the graph may be hidden behind the task. Then move up, but keep the picture, unless the graph has the answer
      const at = id => $(id).getBoundingClientRect(), over = at('curve').bottom + 6 - $('task').parentNode.getBoundingClientRect().top, room = 'graph' in tasks[task].dataset ? over : at('picture').top - 4; if (over > 0 && room > 0) scrollBy({ top: Math.min(over, room), behavior: 'instant' });
    }));
    $('task-set').addEventListener('click', begin);
    $('task-guess').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const again = b.getAttribute('aria-pressed') === 'true'; for (const x of $('task-guess').children) x.setAttribute('aria-pressed', x === b && !again); if (again) return $('task-a').hidden || answer(true); if (ready !== task) begin(); if (!$('task-a').hidden) answer(true); });
    $('task-check').addEventListener('click', () => { answer($('task-a').hidden); if (!$('task-a').hidden) reveal(); });
    $('task-prev').addEventListener('click', () => { showTask(task - 1); if (clean) begin(); });
    $('task-next').addEventListener('click', () => { showTask(task + 1); if (clean) begin(); });
    $('task-fold').addEventListener('click', () => fold(!$('task').classList.contains('shut')));
    tasks.forEach((li, j) => li.querySelector('button').addEventListener('click', () => { showTask(j); fold(false); begin(); }));
    let back = [0, -1];                                                   // a reload keeps the experiment, so it keeps the task, too
    try { const x = (sessionStorage.getItem(tab) || '').split(' ').map(Number); if (again && tasks[x[0]]) back = x; } catch { /* then start with the first one */ }
    ready = back[1]; showTask(back[0]); if (matchMedia('(max-width: 680px), (max-height: 720px)').matches) fold(true);
  }

  return { $, INK, again, neat, plain, fixed, sig, percent, number, put, fill, tex, texOnPage, boxes, sheet, stroke, area, dot, arrow, say, nice, ticks, axes, writeSheet, drag, taskBar };
})();
