const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = matchMedia('(max-width:900px)');

// Every line you can drag.
document.querySelectorAll('[data-split]').forEach(s => {
  const start = +s.dataset.start, name = s.closest('.job')?.querySelector('h3').textContent || 'this page';
  const line = document.createElement('button'); line.type = 'button'; line.className = 'line'; line.append(document.createElement('i'));
  Object.entries({ role: 'slider', 'aria-label': `How ${name} is built`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-orientation': 'horizontal' }).forEach(a => line.setAttribute(...a));
  s.append(line);
  let x = start, raf, flip;
  const set = v => {
    x = Math.max(2, Math.min(98, v)); s.style.setProperty('--x', x + '%'); line.setAttribute('aria-valuenow', Math.round(100 - x)); line.setAttribute('aria-valuetext', `${Math.round(100 - x)}% of the built side showing`);
    if (flip) flip.textContent = x > 30 ? 'See how it’s built' : 'See it finished';
  };
  const glide = (to, ms = 900) => {
    cancelAnimationFrame(raf); if (calm) return set(to);
    const from = x, t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 4; set(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
  };
  { flip = document.createElement('button'); flip.type = 'button'; flip.className = 'flip'; flip.onclick = () => glide(x > 30 ? 2 : 98); small.matches ? s.after(flip) : s.append(flip); }
  s.addEventListener('dragstart', e => e.preventDefault()); // or the browser picks up the picture instead of the line
  line.onpointerdown = e => { e.preventDefault(); line.focus({ preventScroll: true }); cancelAnimationFrame(raf); line.setPointerCapture(e.pointerId); };
  line.onpointermove = e => { if (line.hasPointerCapture(e.pointerId)) { const r = s.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); } };
  line.onkeydown = e => { const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key]; if (d) { e.preventDefault(); set(x + d); } if (e.key === 'Home') { e.preventDefault(); set(2); } if (e.key === 'End') { e.preventDefault(); set(98); } };
  s.split = { get x() { return x; }, start, glide, set: v => { cancelAnimationFrame(raf); io?.disconnect(); set(v); } }; // the game pushes the line too
  let io;
  if (calm) return set(start);
  set(98);
  io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); glide(start, 1300); } }, { threshold: .45 }); io.observe(s);
});

// Yolk Post plays only while it's on screen.
const video = document.querySelector('video'), pause = document.querySelector('.pause'); let stopped = calm;
const label = () => { pause.textContent = stopped ? 'Play' : 'Pause'; }; label(); pause.removeAttribute('aria-pressed');
pause.onclick = () => { stopped = !stopped; stopped ? video.pause() : video.play(); label(); };
new IntersectionObserver(([e]) => e.isIntersecting && !stopped ? video.play().catch(() => {}) : video.pause(), { threshold: .3 }).observe(video);

// Wiggly Town's flags, hung along their string.
const town = document.querySelector('.wiggly'), bunting = town.querySelector('.bunting'), path = bunting.querySelector('path');
function hang() {
  town.querySelectorAll('.flag').forEach(f => f.remove());
  const w = town.clientWidth, h = bunting.clientHeight, n = Math.round(w / 62), L = path.getTotalLength(), col = ['#e8483f', '#ffc81f', '#1f8f6a', '#8fd3f4', '#5a2fa0'];
  for (let i = 0; i < n; i++) { const p = path.getPointAtLength(L * (i + .5) / n), f = document.createElement('i'); f.className = 'flag'; f.style.cssText = `left:${p.x / 1440 * w - 17}px;top:${p.y / 120 * h}px;background:${col[i % 5]};animation-delay:${-i * .37}s`; town.append(f); }
}
hang(); addEventListener('resize', hang);

// The data, on its way.
if (!calm) document.querySelectorAll('.stage .wire path').forEach((w, i) => {
  const e = document.createElementNS('http://www.w3.org/2000/svg', 'circle'), m = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
  for (const [k, v] of Object.entries({ r: 12, fill: '#fff', stroke: '#24211d', 'stroke-width': 5 })) e.setAttribute(k, v);
  for (const [k, v] of Object.entries({ path: w.getAttribute('d'), dur: 2.2 + i % 3 * .5 + 's', begin: -i * .7 + 's', repeatCount: 'indefinite' })) m.setAttribute(k, v);
  e.append(m); w.after(e);
});

// Pictures settle into their frames as they come up. While the game runs, everything holds still.
const shots = [...document.querySelectorAll('.stage .face img,.views')]; let still = false, queued = false;
function move() {
  queued = false; if (calm) return; const vh = innerHeight;
  for (const s of shots) s.style.scale = still ? '' : 1.1 - .1 * Math.max(0, Math.min(1, (vh - s.parentNode.getBoundingClientRect().top) / (vh * .9)));
}
addEventListener('scroll', () => { if (!queued && !still) { queued = true; requestAnimationFrame(move); } }, { passive: true }); addEventListener('resize', move); move();
let px = -1e4, py = -1e4; addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });

// A million downloads, one dot for every thousand.
const dots = document.querySelector('.dots'), ctx = dots.getContext('2d'); let field = { on: false };
function lay() { const r = dots.getBoundingClientRect(), d = Math.min(2, devicePixelRatio), cols = small.matches ? 25 : 50; dots.width = r.width * d; dots.height = r.height * d; field = { ...field, w: r.width, h: r.height, d, cols, rows: 1000 / cols }; paint(0); }
function paint(t) {
  const { w, h, d, cols, rows } = field, gx = w / cols, gy = h / rows, R = gx * .27, r = dots.getBoundingClientRect(), mx = px - r.left, my = py - r.top, reach = gx * 5; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#e59475'; ctx.beginPath();
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { let cx = (x + .5) * gx, cy = (y + .5) * gy; const dx = cx - mx, dy = cy - my, q = Math.hypot(dx, dy), f = Math.max(0, 1 - q / reach); let s = R * (.8 + .2 * Math.sin(t / 700 + x * .35 + y * .5)); if (f) { cx += dx / (q || 1) * f * gx * .9; cy += dy / (q || 1) * f * gx * .9; s *= 1 + f * .7; } ctx.moveTo(cx + s, cy); ctx.arc(cx, cy, s, 0, 7); }
  ctx.fill();
}
const tick = t => { if (!field.on) return; paint(t); requestAnimationFrame(tick); };
new ResizeObserver(lay).observe(dots); new IntersectionObserver(([e]) => { const was = field.on; field.on = e.isIntersecting && !calm; if (field.on && !was) requestAnimationFrame(tick); }).observe(dots);

// Where the cursor touches the drawn part of the name, it fills in. Without a cursor, a slow light passes over it.
const hero = document.querySelector('.hero'), touched = document.querySelector('.touched'), at = [-600, 0];
let seen = true;
const shade = document.querySelector('.shade'), lamp = [0, 0]; let running = false;
function live(t) {
  if (!seen || still) { running = false; return; }
  const r = touched.getBoundingClientRect(), on = px > 0, tx = on ? px - r.left : r.width * (.5 + .42 * Math.sin(t / 1900)), ty = on ? py - r.top : r.height * .6; if (at[0] === -600) at[0] = tx, at[1] = ty;
  at[0] += (tx - at[0]) * .14; at[1] += (ty - at[1]) * .14; touched.style.setProperty('--tx', at[0].toFixed(1) + 'px'); touched.style.setProperty('--ty', at[1].toFixed(1) + 'px');
  const lx = px > 0 ? (.5 - px / innerWidth) * 90 : 34 * Math.sin(t / 2600), ly = px > 0 ? (.5 - py / innerHeight) * 34 : 0; lamp[0] += (lx - lamp[0]) * .06; lamp[1] += (ly - lamp[1]) * .06; // the cursor is the lamp, so my shadow leans away from it
  shade.style.translate = lamp[0].toFixed(1) + 'px ' + lamp[1].toFixed(1) + 'px';
  requestAnimationFrame(live);
}
const wake = () => { if (!calm && !running) { running = true; requestAnimationFrame(live); } };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(hero);

// Every drawn word fills in under the cursor. Without one, the same slow light passes over it.
const drawn = new Map(); let drawing = false;
function touch(t) {
  if (still || !drawn.size) { drawing = false; return; }
  const on = px > 0, spots = [...drawn].map(([e, a]) => [e, a, e.getBoundingClientRect()]);
  for (const [e, a, r] of spots) {
    const x = on ? px - r.left : r.width * (.5 + .55 * Math.sin(t / 1900)), y = on ? py - r.top : r.height * .5; if (a[0] === null) { a[0] = x; a[1] = y; }
    a[0] += (x - a[0]) * .14; a[1] += (y - a[1]) * .14; e.style.setProperty('--tx', a[0].toFixed(1) + 'px'); e.style.setProperty('--ty', a[1].toFixed(1) + 'px');
  }
  requestAnimationFrame(touch);
}
const draw = () => { if (!calm && !drawing && drawn.size) { drawing = true; requestAnimationFrame(touch); } };
const near = new IntersectionObserver(es => { es.forEach(({ target, isIntersecting }) => isIntersecting ? drawn.has(target) || drawn.set(target, [null, null]) : drawn.delete(target)); draw(); });
document.querySelectorAll('.draw').forEach(e => near.observe(e));

// Look around Wiggly Town.
const views = [...document.querySelectorAll('.views img')], tabs = [...document.querySelectorAll('.tabs button')];
tabs.forEach((b, i) => b.onclick = () => {
  if (views[i].classList.contains('on')) return; const was = views.findIndex(v => v.classList.contains('on')), r = b.getBoundingClientRect(), R = views[0].parentNode.getBoundingClientRect();
  views[i].loading = 'eager'; views[i].style.setProperty('--cx', (r.left + r.width / 2 - R.left) / R.width * 100 + '%'); views[i].classList.remove('was'); views[i].offsetWidth;
  views.forEach((v, n) => { v.classList.toggle('was', n === was); v.classList.toggle('on', n === i); }); tabs.forEach((t, n) => t.setAttribute('aria-pressed', n === i));
});

// Tavi says hey first.

// The game asks everything to hold still.
window.scene = { hold(v) { const was = still; still = v; move(); if (!v && was) { wake(); draw(); } } };

new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); views.forEach(v => { v.loading = 'eager'; }); } }, { rootMargin: '1200px' }).observe(town);
