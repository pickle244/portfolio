// Hero centerpiece: a simulated NBA game, scored tick by tick with a
// logistic win-probability model, drawn as a dotted ink line.

const GAME_SECONDS = 2880;
const TICK = 12;
const SVG_NS = 'http://www.w3.org/2000/svg';

// Small seeded PRNG so the same game is drawn on every visit.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Each 12-second tick, either team may score. Win probability for the home
// team comes from the current margin, a small pregame edge that decays with
// time, and the spread of outcomes still possible in the time remaining.
export function simulateGame(seed = 1, edge = 2.5) {
  const rand = mulberry32(seed);
  const points = [];
  let home = 0;
  let away = 0;
  for (let t = 0; t <= GAME_SECONDS; t += TICK) {
    if (t > 0) {
      const r = rand();
      const shot = () => (rand() < 0.35 ? 3 : 2);
      if (r < 0.18) home += shot();
      else if (r < 0.36) away += shot();
      else if (r < 0.4) home += 1;
      else if (r < 0.44) away += 1;
    }
    const remaining = GAME_SECONDS - t;
    const mean = home - away + (edge * remaining) / GAME_SECONDS;
    const spread = 0.242 * Math.sqrt(remaining) + 0.5;
    const p = 1 / (1 + Math.exp((-1.702 * mean) / spread));
    points.push({ t, home, away, p });
  }
  return points;
}

// "Q3 4:12" from seconds elapsed.
export function clock(t) {
  if (t >= GAME_SECONDS) return 'Final';
  const quarter = Math.floor(t / 720) + 1;
  const left = 720 - (t % 720);
  const m = Math.floor(left / 60);
  const s = String(left % 60).padStart(2, '0');
  return `Q${quarter} ${m}:${s}`;
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

// Mounts the plot into `host` (an empty <svg>) and reports the moment under
// the pointer, keyboard focus, or drawing head through `onMoment`.
export function mountPlot(host, { seed, onMoment }) {
  const game = simulateGame(seed);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = { top: 34, right: 2, bottom: 26, left: 2 };
  let width = 0;
  let height = 0;
  let index = reduced ? game.length - 1 : 0; // how much of the game is drawn
  let focusIndex = null; // moment the reader is inspecting, if any

  const defs = svg('defs');
  const pattern = svg('pattern', { id: 'ink-dots', width: 7, height: 7, patternUnits: 'userSpaceOnUse' });
  pattern.append(svg('circle', { cx: 1.5, cy: 1.5, r: 0.85, class: 'plot-hatch-dot' }));
  const clip = svg('clipPath', { id: 'plot-reveal' });
  const clipRect = svg('rect', { x: 0, y: 0, width: 0, height: 0 });
  clip.append(clipRect);
  defs.append(pattern, clip);

  const grid = svg('g', { class: 'plot-grid', 'aria-hidden': 'true' });
  const drawnGroup = svg('g', { 'clip-path': 'url(#plot-reveal)', 'aria-hidden': 'true' });
  const area = svg('path', { class: 'plot-area', fill: 'url(#ink-dots)' });
  const line = svg('path', { class: 'plot-line' });
  drawnGroup.append(area, line);
  const marker = svg('g', { class: 'plot-marker', 'aria-hidden': 'true' });
  const rule = svg('line', { class: 'plot-rule' });
  const ring = svg('circle', { class: 'plot-ring', r: 10 });
  const dot = svg('circle', { class: 'plot-dot', r: 4 });
  marker.append(rule, ring, dot);
  host.append(defs, grid, drawnGroup, marker);

  const x = (t) => pad.left + (t / GAME_SECONDS) * (width - pad.left - pad.right);
  const y = (p) => pad.top + (1 - p) * (height - pad.top - pad.bottom);

  function layout() {
    const box = host.getBoundingClientRect();
    width = Math.max(box.width, 200);
    height = Math.max(box.height, 120);
    host.setAttribute('viewBox', `0 0 ${width} ${height}`);

    grid.replaceChildren();
    grid.append(svg('line', { class: 'plot-even', x1: x(0), x2: x(GAME_SECONDS), y1: y(0.5), y2: y(0.5) }));
    for (let q = 0; q < 4; q++) {
      const qx = x(q * 720);
      if (q > 0) grid.append(svg('line', { class: 'plot-quarter', x1: qx, x2: qx, y1: pad.top - 10, y2: height - pad.bottom }));
      const label = svg('text', { class: 'plot-label', x: qx + (q ? 8 : 0), y: pad.top - 18 });
      label.textContent = `Q${q + 1}`;
      grid.append(label);
    }
    // End labels only fit beside the Q4 label on wider plots.
    if (width >= 560) {
      const homeLabel = svg('text', { class: 'plot-label plot-label--end', x: x(GAME_SECONDS), y: pad.top - 18 });
      homeLabel.textContent = 'home wins';
      const awayLabel = svg('text', { class: 'plot-label plot-label--end', x: x(GAME_SECONDS), y: height - 6 });
      awayLabel.textContent = 'away wins';
      grid.append(homeLabel, awayLabel);
    }

    const d = game.map((pt, i) => `${i ? 'L' : 'M'}${x(pt.t).toFixed(1)},${y(pt.p).toFixed(1)}`).join('');
    line.setAttribute('d', d);
    area.setAttribute('d', `${d}L${x(GAME_SECONDS)},${y(0)}L${x(0)},${y(0)}Z`);
    clipRect.setAttribute('height', height);
    paint();
  }

  function paint() {
    clipRect.setAttribute('width', x(game[index].t) + 6);
    const pt = game[focusIndex ?? index];
    const px = x(pt.t);
    const py = y(pt.p);
    for (const c of [dot, ring]) { c.setAttribute('cx', px); c.setAttribute('cy', py); }
    rule.setAttribute('x1', px);
    rule.setAttribute('x2', px);
    rule.setAttribute('y1', pad.top - 10);
    rule.setAttribute('y2', height - pad.bottom);
    marker.classList.toggle('is-inspecting', focusIndex != null);
    onMoment?.(pt, clock(pt.t));
  }

  // The one orchestrated moment on the page: the game plays out once on load.
  function play() {
    const duration = 7000;
    const start = performance.now();
    function frame(now) {
      // The first frame's timestamp can predate `start`, so clamp at 0.
      const k = Math.min(Math.max((now - start) / duration, 0), 1);
      index = Math.round(k * (game.length - 1));
      if (focusIndex == null) paint();
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function nearest(clientX) {
    const box = host.getBoundingClientRect();
    const t = ((clientX - box.left - pad.left) / (box.width - pad.left - pad.right)) * GAME_SECONDS;
    return Math.max(0, Math.min(index, Math.round(t / TICK)));
  }

  host.addEventListener('pointermove', (e) => { focusIndex = nearest(e.clientX); paint(); });
  host.addEventListener('pointerleave', () => { focusIndex = null; paint(); });
  host.addEventListener('blur', () => { focusIndex = null; paint(); });
  host.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 25 : 5; // 1 minute, or 5 with Shift
    const from = focusIndex ?? index;
    const moves = { ArrowRight: from + step, ArrowLeft: from - step, Home: 0, End: index };
    if (e.key === 'Escape') { focusIndex = null; paint(); return; }
    if (!(e.key in moves)) return;
    e.preventDefault();
    focusIndex = Math.max(0, Math.min(index, moves[e.key]));
    paint();
  });

  new ResizeObserver(layout).observe(host);
  layout();
  if (!reduced) play();
  return game;
}
