// The page is the level. Gus and Shelly turn up on the headline (or climb out of the Yolk Post clip) and run on the real elements below.
// Everything they stand on is measured from the page as it is now, so it works at any size.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.documentElement, reel = $('.reel'), yolk = $('.yolk'), video = $('.reel video');
  const mk = (cls, tag = 'div', html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const layer = mk(''); layer.id = 'play'; layer.game = {}; document.body.append(layer);
  reel.insertBefore(mk('sign', 'p', 'Out delivering an egg.<br>Back soon.'), $('.pause'));
  const box = e => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };

  // --- Yolk Post's own numbers (core/sim.gd), G page pixels to one game pixel
  let G = 2; const size = () => { G = innerWidth < 700 ? 1.3 : innerWidth < 1100 ? 1.7 : 2; };
  const GRAV = () => 1750 * G, JUMP = () => 640 * G, RUN = () => 205 * G, ACC = () => 1500 * G, BRAKE = () => 1700 * G, MAXFALL = () => 720 * G;

  // --- the two of them
  const POSE = { idle: 0, runA: 1, runB: 2, jump: 3, land: 4, wobble: 5, duck: 6, cheer: 7 }, FACE = { calm: 0, worried: 1, terrified: 2, happy: 3 };
  const who = mk('gus'), body = mk('', 'i'), egg = mk('egg'), shell = mk('', 'i'), face = mk('', 'i'), arm = mk('', 'i'); egg.append(shell, face); who.append(body, egg, arm); who.hidden = true; layer.append(who);
  function dress() {
    const k = G / 3.5, e = G / 5;
    for (const [n, f] of [[body, 'gus'], [arm, 'arm']]) n.style.cssText = `width:${170 * k}px;height:${172 * k}px;left:${-80.4 * k}px;top:${-161.6 * k}px;background-image:url(game/${f}.webp);background-size:${1360 * k}px ${172 * k}px`;
    egg.style.cssText = `left:0;top:${-44 * G}px;width:0;height:0;transform-origin:0 ${12 * G}px`;
    shell.style.cssText = `width:${120 * e}px;height:${142 * e}px;left:${-59.6 * e}px;top:${-67.6 * e}px;background-image:url(game/shell.webp);background-size:100% 100%`;
    face.style.cssText = `width:${136 * e}px;height:${142 * e}px;left:${-67.6 * e}px;top:${-67.6 * e}px;background-image:url(game/face.webp);background-size:${544 * e}px ${142 * e}px`;
  }
  const p = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, ground: null, tilt: 0, tv: 0, sq: 0, phase: 0, still: 0, cheer: false, hop: 0, hv: 0 };
  function draw() {
    const air = !p.ground, run = !air && Math.abs(p.vx) > 20;
    const pose = p.cheer ? 'cheer' : air ? 'jump' : p.sq > .3 ? 'land' : run ? (Math.sin(p.phase) > 0 ? 'runA' : 'runB') : p.still > 2.2 && p.still % 3 < 1 ? 'wobble' : 'idle';
    const mood = p.cheer ? 'happy' : danger() || p.vy > MAXFALL() * .7 ? 'terrified' : air || run ? 'worried' : 'calm', k = G / 3.5;
    who.style.transform = `translate(${p.x}px,${p.y - (run ? Math.abs(Math.sin(p.phase)) * 2 * G : 0)}px)`;
    for (const n of [body, arm]) { n.style.backgroundPositionX = -POSE[pose] * 170 * k + 'px'; n.style.transformOrigin = `${80.4 * k}px ${161.6 * k}px`; n.style.transform = `scale(${p.dir},${pose === 'jump' ? .86 : 1})`; }
    egg.style.transform = `translateY(${(p.sq * 4 - p.hop) * G}px) rotate(${p.tilt}rad)`; face.style.backgroundPositionX = -FACE[mood] * 136 * G / 5 + 'px';
  }

  // --- sound: only after someone presses Play
  const snd = {}; let mute = false;
  const play = (n, v = .5) => { if (mute) return; const a = (snd[n] ||= new Audio(`game/${n}.mp3`)); a.currentTime = 0; a.volume = v; a.play().catch(() => {}); };

  // --- the level, read from the page
  // Floors run edge to edge and have one hole each. A project picture is a room: its top (ledge) is only open on the
  // built side of the line, its bottom (deck) has a hole that is only there once the line is pushed off it.
  const HOLES = { hero: [.12, .34, .9], arvo: [.3, .2], supervise: [.2, .3], whatever: [.22, .14], vectum: [.14, .25], graana: [.9, .74], wiggly: [.07, .5], ham: [.84, .5], about: [.9, .6], end: [.08, .45] }, DARK = ['arvo', 'whatever'];
  let thin = [], floors = [], F = {}, stages = [], traps = {}, loose = [], exit, W = 0, on = false, state = 'off', check, raf, last = 0, acc = 0, clock = 0, cracks = 0, keys = {}, buffer = 0, coyote = 0, held = false, camY = 0, dead = 0, from = 'reel', pushing = 0, plan = [], acts = [], flipped = false, calmUntil = 0, met = new Set(), now = 0;
  const HW = () => 13 * G, lineX = S => S.x + S.w * S.split.x / 100;
  function lines(e) { // where each line of text really is
    const fs = parseFloat(getComputedStyle(e).fontSize), out = {}, walk = document.createTreeWalker(e, 4), g = document.createRange();
    while (walk.nextNode()) { g.selectNodeContents(walk.currentNode); for (const r of g.getClientRects()) { if (r.width < 4) continue; const l = out[Math.round(r.bottom / 8)] ||= { l: 1e9, r: 0, t: r.top }; l.l = Math.min(l.l, r.left); l.r = Math.max(l.r, r.right); } }
    return Object.values(out).map(l => ({ x: l.l + scrollX, y: l.t + scrollY + fs * .19, w: l.r - l.l }));
  }
  function read() {
    W = root.clientWidth; thin = [];
    const gap = 26, add = (r, el, S) => { const x = S ? r.x : Math.max(gap, r.x), w = (S ? r.x + r.w : Math.min(W - gap, r.x + r.w)) - x; if (w > 20) thin.push({ x, y: r.y, w, el, S, o: loose.find(o => ['slide', 'box', 'sink'].includes(o.kind) && o.el === el) }); }; // always room to step off either side
    for (const e of $$('.hero .face .btn,.yolk .btn,.reel,.town,.wiggly .btn,.wiggly .glogo,.ham .btn,.ham-shot,.about li,.end .btn')) add(box(e), e);
    for (const e of $$('.hero .face .hey,.hero .face h1,.hero .face .lead,.opener h2,.opener p,.job h3,.job-top p,.note,.graana p,.yolk .pitch,.wiggly .pitch,.ham h3,.ham .pitch,.about h2,.about blockquote,.end h2')) for (const l of lines(e)) add(l, e);
    for (const S of stages) { const b = box(S.el); Object.assign(S, { x: b.x, y: b.y, w: b.w, r: b.x + b.w, b: b.y + b.h }); for (const e of $$('.under rect', S.el)) add(box(e), e, S); }
    const top = q => box($(q)).y, end = box($('.end'));
    floors = [{ id: 'hero', y: top('#own') }, { id: 'wiggly', y: top('.wiggly') }, { id: 'ham', y: top('.ham') }, { id: 'about', y: top('#work') }, ...stages.flatMap(S => [{ id: S.id + '-top', y: S.y, ledge: S }, { id: S.id, y: S.b, S }]), { id: 'graana', y: top('#about') }, { id: 'end', y: end.y }, { id: 'last', y: end.y + end.h - 4 }];
    F = {}; floors.forEach((f, i) => { f.i = i; f.hole = traps[f.id]; F[f.id] = f; if (f.hole) { f.hole.y = f.y; f.hole.S = f.S; place(f.hole); f.hole.x = f.hole.tx; } });
    const d = 338 * G / 3.4 * .72; Object.assign(exit, { x: W - Math.max(70, W * .09), y: F.last.y, h: d, home: W - Math.max(70, W * .09) }); if (exit.moved) exit.x = W - exit.home; exit.w = 184 / 338 * d; exit.el.style.cssText = `width:${184 / 338 * d}px;height:${d}px;left:${exit.x - 92 / 338 * d}px;top:${exit.y - d}px;background-image:url(game/door.webp);background-size:400% 100%;background-position-x:${exit.open ? 100 : 0}%`;
    furnish();
  }
  function place(t) { const [a, w] = t.S ? [t.S.x, t.S.w] : [0, W]; t.w = Math.max(t.S && w < 500 ? 78 : 96, 62 * G); t.tx = Math.max(a + t.w / 2 + 8, Math.min(a + w - t.w / 2 - 8, a + t.at * w)); }
  function furnish() { // holes and ledges follow the lines
    for (const t of Object.values(traps)) { const l = t.x - t.w / 2; t.el.style.cssText = `left:${l}px;width:${t.w}px;top:${t.y}px;` + (t.S ? `clip-path:inset(-70px -4px -8px ${Math.max(-4, Math.min(t.w + 4, lineX(t.S) + 2 - l))}px)` : ''); }
    for (const S of stages) { S.bars[0].style.cssText = `left:0;top:${S.y}px;width:${lineX(S)}px;background:${S.ink}`; S.bars[1].style.cssText = `left:${S.r}px;top:${S.y}px;width:${Math.max(0, W - S.r)}px;background:${S.ink}`; }
  }
  const setLoose = (o, dx, dy, a = 0) => {
    o.dx = dx; o.dy = dy;
    if (o.kind === 'box') return o.els.forEach(e => { e.style.transform = `translate(0,${dy / o.k}px)`; });
    o.el.style.transform = `translate(${dx - (o.S ? lineX(o.S) - o.lx : 0)}px,${dy}px) rotate(${a}rad)`;
  };
  function home(o) { o.el.classList.remove('falls'); o.s = 'home'; o.t = 0; o.v = 0; (o.els || [o.el]).forEach(e => { e.style.cssText = o.keep || ''; }); o.dx = o.dy = 0; const b = box(o.el); Object.assign(o, { hx: b.x + b.w / 2, hy: b.y + b.h / 2, w: b.w, h: b.h }); }
  const gone = (o, y) => Math.abs(p.x - o.hx) < o.w / 2 + 2 * G && Math.abs(y - o.hy) < o.h * .6; // he is on that very word
  const danger = () => on && (loose.some(o => ['warn', 'fall', 'roll'].includes(o.s) && Math.hypot(o.hx + o.dx - p.x, o.hy + o.dy - p.y + 40 * G) < 135 * G) || acts.some(a => a.bad && ['warn', 'fall', 'roll'].includes(a.s)));
  const R = o => o.id === 'zeros' ? o.h * .36 : o.id === 'plus' ? o.h * .27 : o.h / 2;

  // --- the trolls. Each run gets a new hand of them; inside a run they never change, so they can be learned.
  const ROOMS = ['arvo', 'supervise', 'whatever', 'vectum'];
  const POOL = { hero: [['t', 'word', 'menu', 'cursor'], ['slide', 'sink', 'blink']], graana: [['plus', 'one', 'toast']], wiggly: [['word', 'toast', 'spinner'], ['blink', 'sink']], ham: [['flags', 'cursor', 'word'], ['run', 'flip']], about: [['spinner', 'word', 'cursor'], ['run', 'sink']], end: [['zeros', 'word', 'toast'], ['flip', 'blink']], last: [['dot', 'cursor', 'spinner'], ['door']] };
  const ROOMY = ['knob', 'boxes', 'dive', 'shove', 'cursor', 'flip', 'spinner'], small = () => innerWidth <= 900;
  const ALL = () => [...new Set([...Object.values(POOL).flat(2), ...ROOMY, 'letter'])].filter(t => t !== 'menu' || !small());
  const store = { get: k => { try { return JSON.parse(localStorage.getItem('gus-' + k)) || []; } catch { return []; } }, set: (k, v) => { try { localStorage.setItem('gus-' + k, JSON.stringify(v)); } catch {} } };
  const pick = a => a[Math.floor(Math.random() * a.length)], mix = a => a.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]);
  function deal() {
    const last = store.get('last'), used = (z, id) => last.includes(z + ':' + id); plan = [];
    for (const [z, groups] of Object.entries(POOL)) for (const g of groups) { const ok = g.filter(id => id !== 'menu' || !small()), fresh = ok.filter(id => !used(z, id)); plan.push([z, pick(fresh.length ? fresh : ok)]); }
    let hand; for (let i = 0; i < 40; i++) { hand = mix(ROOMY).slice(0, 4); if (!hand.some((id, i) => used(ROOMS[i], id))) break; } hand.forEach((id, i) => plan.push([ROOMS[i], id]));
    mix(ROOMS).slice(0, 3).forEach(z => plan.push([z + '-top', 'letter']));
    if (layer.game.force) plan = layer.game.force.map(v => [...v]); else store.set('last', plan.map(v => v.join(':')));
  }
  function wrap(el, letter) { // take one word (or the last letter of a title) out of its sentence, so it can fall
    const t = [...el.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).sort((a, b) => b.data.length - a.data.length)[0], words = [...t.data.matchAll(/[^\s]{3,}/g)], m = letter ? { index: t.data.trimEnd().length - 1, 0: t.data.trimEnd().at(-1) } : letter === 0 ? { index: 0, 0: t.data[0] } : pick(words);
    const rest = t.splitText(m.index); rest.splitText(m[0].length); const s = mk('loose', 'span'); s.dataset.temp = ''; rest.replaceWith(s); s.append(rest); return s;
  }
  function unwrap() { $$('[data-temp]').forEach(s => { const p = s.parentNode; s.replaceWith(...s.childNodes); p.normalize(); }); }
  const TEXT = { hero: ['.hero .face .lead'], wiggly: ['.yolk .pitch'], ham: ['.wiggly .pitch'], about: ['.ham .pitch'], end: ['.about blockquote'] }, SINK = { hero: '.hero .face .lead', wiggly: '.yolk .pitch', about: '.ham .pitch' };
  function prepare() { deal(); for (const d of plan) { const [z, id] = d; if (id === 'word') d[2] = z === 'wiggly' && Math.random() < .5 ? $('.yolk .loose') : wrap($(TEXT[z][0])); if (id === 'letter') d[2] = wrap($$('.job h3')[ROOMS.indexOf(z.slice(0, -4))], true); if (id === 'one') d[2] = wrap($('.graana .count'), 0); if (id === 'flags') d[2] = mix($$('.wiggly .flag').map((_, i) => i)).slice(0, 7); } }
  function cast() { // the ones that are part of the page
    loose.forEach(o => (o.els || [o.el]).forEach(e => { e.style.cssText = ''; }));
    const hero = $('.hero'), seenSide = q => { const a = $('.face ' + q, hero), b = $('.under ' + q, hero), x = box(a); return b && x.x + x.w / 2 > hero.offsetWidth * hero.split.x / 100 && x.y < box($('.portrait')).y + 40 + (small() ? 0 : 1e4) ? b : a; };
    loose = plan.flatMap(([z, id, x]) => {
      const one = (el, kind, more) => ({ el, kind, z, id, ...more }), S = stages.find(S => S.id === z);
      return id === 't' ? one(seenSide('h1 .loose'), 'drop', { wait: .1 }) : id === 'menu' ? one(seenSide('nav a:last-child'), 'drop') : ['word', 'letter', 'one'].includes(id) ? one(x, 'drop')
        : id === 'flags' ? x.map(i => $$('.wiggly .flag')[i]).filter(Boolean).map(el => one(el, 'drop', { wait: .3, keep: el.style.cssText }))
        : id === 'plus' ? one($('.graana .count > .loose:last-child'), 'roll') : id === 'dot' ? one($('.end .loose'), 'roll') : id === 'knob' ? one($('.line i', S.el), 'roll', { S })
        : id === 'zeros' ? $$('.about .loose').filter(e => e.closest('li')).map(el => one(el, 'zero')) : id === 'slide' ? one($('.hero .face .btn'), 'slide') : id === 'sink' ? one($(SINK[z]), 'sink')
        : id === 'boxes' ? $$('.under .node rect', S.el).map((el, i) => one(el, 'box', { els: [el, $$('.under .t:not(.th):not(.l) text', S.el)[i]], V: S, k: el.getScreenCTM().a })) : [];
    });
    loose.forEach(home);
  }
  // The ones that are not: each has a part of the page it lives in, and starts over when he does.
  const inPart = z => floors[part(p.y)]?.id === z, hit = (x, y, w, h) => Math.abs(x - p.x) < w && Math.abs(y - (p.y - 27 * G)) < h;
  const PTR = '<svg viewBox="0 0 40 56"><path d="M3 3V44L13 35L20 52L28 48L21 32H35Z" fill="#fff" stroke="#1a1b3a" stroke-width="4" stroke-linejoin="round"/></svg>';
  const ACT = {
    cursor(a) { // a mouse pointer that wants to click on him
      const el = mk('ptr', 'div', PTR), put = () => { el.style.transform = `translate(${a.x}px,${a.y}px)`; };
      return { bad: true, reset: () => { el.remove(); el.classList.remove('lock'); a.n = 0; }, tick(dt) {
        if (!inPart(a.z)) { if (a.s !== 'home') { el.remove(); a.s = 'done'; } return; } if (a.s === 'done') return; a.t += dt;
        const go = (s, sound) => { a.s = s; a.t = 0; if (sound) play(sound, .4); }, ease = (x, y, k) => { a.x += (x - a.x) * Math.min(1, k * dt); a.y += (y - a.y) * Math.min(1, k * dt); };
        if (a.s === 'home') { if (a.t > .4) { a.x = p.x + 120 * G; a.y = p.y - 190 * G; a.n = 0; layer.append(el); go('hover', 'whir'); meet(a); } }
        else if (a.s === 'hover') { ease(p.x + 14 * G, p.y - 130 * G, 6); if (a.t > .95) { a.ax = p.x + (a.n % 2 ? p.vx * .32 : 0); a.ay = p.y; el.classList.add('lock'); go('warn', 'click'); } }
        else if (a.s === 'warn') { ease(a.ax, a.ay - 120 * G, 14); if (a.t > .38) { a.y0 = a.y; go('fall'); } }
        else if (a.s === 'fall') { const k = Math.min(1, a.t / .12); a.x = a.ax; a.y = a.y0 + (a.ay - 34 * G - a.y0) * k; if (k === 1) { play('click', .7); el.classList.remove('lock'); go('rest'); if (hit(a.ax, a.ay - 27 * G, 15 * G, 40 * G)) crack(); } }
        else if (a.s === 'rest' && a.t > .4) { if (++a.n < 3) go('hover'); else { el.remove(); a.s = 'done'; } }
        if (a.s !== 'home') put();
      } };
    },
    toast(a) { // a cookie notice, dropped from a height
      const el = mk('toast', 'div', 'This page uses cookies.<br>And eggs. <b>Accept</b>');
      return { bad: true, reset: () => el.remove(), tick(dt) {
        if (a.s === 'done' || a.s === 'home' && !inPart(a.z)) return; a.t += dt; const put = x => { el.style.transform = `translate(${a.x - a.w / 2 + x}px,${a.y}px)`; };
        if (a.s === 'home') { if (a.t > .45) { layer.append(el); el.style.width = (a.w = Math.min(250, W * .4)) + 'px'; a.h = el.offsetHeight; a.x = Math.max(a.w / 2 + 8, Math.min(W - a.w / 2 - 8, p.x + p.vx * .5)); a.y = Math.max(scrollY + 70, p.y - 230 * G); a.v = 0; a.s = 'warn'; a.t = 0; play('eek', .4); meet(a); } }
        else if (a.s === 'warn') { put(Math.sin(a.t * 60) * 4); if (a.t > .75) a.s = 'fall'; }
        else if (a.s === 'fall') { a.v += GRAV() * dt; a.y += a.v * dt; const f = F[a.z].y; if (a.y + a.h > p.y - 54 * G && a.y < p.y - 4 * G && Math.abs(p.x - a.x) < a.w / 2 + 7 * G && inPart(a.z)) crack(); if (a.y + a.h >= f) { a.y = f - a.h; a.s = 'rest'; a.t = 0; play('thud'); } put(0); }
        else if (a.t > .9) { el.remove(); a.s = 'done'; }
      } };
    },
    spinner(a) { // a loading circle that never stops
      const el = mk('spin');
      return { bad: true, reset: () => el.remove(), tick(dt) {
        if (a.s === 'done' || a.s === 'home' && !inPart(a.z)) return; a.t += dt; const S = stages.find(S => S.id === a.z), r = 17 * G, f = F[a.z].y;
        if (a.s === 'home') { if (a.t > .35) { a.d = S || p.x < W / 2 ? -1 : 1; a.x = S ? S.r - r : a.d < 0 ? W + r : -r; el.style.width = el.style.height = 2 * r + 'px'; layer.append(el); a.s = 'roll'; a.t = 0; a.a = 0; play('eek', .4); meet(a); } return; }
        if (S && a.t < .45) { el.style.transform = `translate(${a.x - r}px,${f - 2 * r}px) scale(${Math.min(1, a.t / .3)})`; return; }
        a.x += a.d * 165 * G * dt; a.a += a.d * 165 * G * dt / r; el.style.transform = `translate(${a.x - r}px,${f - 2 * r}px) rotate(${a.a}rad)`;
        if (Math.abs(a.x - p.x) < r * .75 + 9 * G && p.y > f - 1.7 * r && p.y < f + 2 && inPart(a.z)) crack(); if (a.x < (S ? lineX(S) + r : -r) || a.x > W + r) { el.remove(); a.s = 'done'; }
      } };
    },
    flip: a => ({ reset() { flipped = false; }, tick(dt) { // left is right
      if (a.s === 'done') return; if (!inPart(a.z)) { if (a.s === 'on') { flipped = false; a.s = 'done'; } return; } a.t += dt;
      if (a.s === 'home') { if (a.t > .35 && p.ground) { a.s = 'on'; a.t = 0; flipped = true; play('troll', .45); note('Left is right now. Sorry.', p.x, p.y - 90 * G, 1900); meet(a); } }
      else if (a.t > 3.4) { flipped = false; a.s = 'done'; note('Fixed it.', p.x, p.y - 90 * G, 900); }
    } }),
    shove(a) { // the line pushes back
      return { reset() {}, tick(dt) {
        const S = stages.find(S => S.id === a.z); if (a.s === 'done' || !inPart(a.z)) return;
        if (a.s === 'home') { if (S.split.x < S.split.start - 7 && p.x - HW() < lineX(S) + 4) { a.s = 'on'; a.t = 0; play('troll', .45); note('It pushed back!', p.x, p.y - 90 * G); meet(a); } return; }
        S.split.set(S.split.x + 85 * dt); p.x = Math.min(S.r - HW(), Math.max(p.x, lineX(S) + HW())); p.vx = 0; if (S.split.x >= 74 || p.x >= S.r - HW()) a.s = 'done';
      } };
    },
    door: a => ({ reset() { exit.moved = false; exit.x = exit.home; }, tick(dt) { // so close
      if (a.s === 'home' && inPart('last') && p.ground && Math.abs(p.y - F.last.y) < 6 && Math.abs(p.x - exit.x) < 62 * G) { a.s = 'done'; exit.moved = true; play('whir'); note('Nope. Other side.', p.x, p.y - 90 * G); meet(a); }
      const to = exit.moved ? W - exit.home : exit.home; exit.x += (to - exit.x) * Math.min(1, 7 * dt); exit.el.style.left = exit.x - exit.w / 2 + 'px';
    } }),
  };
  const hole = (say, start, moves, quick) => a => ({ // holes that would rather not be fallen into
    reset() { a.n = 0; const t = traps[a.z]; if (start) t.at = start; }, tick() {
      const t = traps[a.z]; if ((a.n || 0) >= moves || (start ? !inPart(a.z) || p.y < t.y - 210 * G : !p.ground || Math.abs(p.y - t.y) > 6) || Math.abs(p.x - t.x) > t.w / 2 + 48 * G || t.off > 0) return;
      a.n = (a.n || 0) + 1; t.at = t.S ? t.base : t.at > .45 ? .07 : .9; t.off = quick ? .15 : .5; place(t); if (quick) { t.x = t.tx; t.el.classList.remove('pop'); void t.el.offsetWidth; t.el.classList.add('pop'); } play('whir'); note(say[a.n - 1], p.x, p.y - 90 * G); meet(a);
    } });
  ACT.run = hole(['Hey! Come back!', 'Oh, come on.'], 0, 2); ACT.blink = hole(['Closed. Try the other one.'], 0, 1, true); ACT.dive = hole(['It went behind the picture!'], .68, 1);
  const meet = a => { if (!met.has(a.id)) { met.add(a.id); } };
  function rearm(from = 0, to = 99) { // he starts this part over, and so does everything in it
    const has = z => F[z].i >= from && F[z].i <= to; flipped = false; loose.forEach(o => { if (has(o.z) && o.s !== 'home') home(o); });
    for (const [id, t] of Object.entries(traps)) if (has(id)) { t.at = t.base; t.off = 0; }
    acts.forEach(a => { if (has(a.z)) { a.s = 'home'; a.t = 0; a.reset(); } });
    for (const [id, t] of Object.entries(traps)) if (has(id)) { place(t); t.x = t.tx; }
    for (const S of stages) if (has(S.id)) S.split.set(S.split.start);
  }

  const begin = () => start();
  function start() {
    if (on) return; on = true; window.scene?.hold(true); from = at || from; size(); dress(); document.body.classList.add('playing'); root.style.scrollBehavior = 'auto'; video.pause(); $$('.say', layer).forEach(e => e.remove()); document.activeElement?.blur();
    traps = Object.fromEntries(Object.entries(HOLES).map(([id, list]) => { const at = pick(id === 'hero' && small() ? list.slice(0, 2) : list); const el = mk('trap' + (DARK.includes(id) ? ' lt' : '')); layer.prepend(el); return [id, { at, base: at, el, id }]; }));
    stages = $$('.job .stage').map((el, i) => { const bars = [mk('ledge'), mk('ledge')]; layer.prepend(...bars); el.split.set(el.split.start); return { el, id: ['arvo', 'supervise', 'whatever', 'vectum'][i], split: el.split, bars, ink: getComputedStyle(el.closest('.job')).color }; });
    exit = { el: mk('exit') }; layer.prepend(exit.el);
    $$('img[loading=lazy]').forEach(i => { i.loading = 'eager'; });
    prepare(); cast(); read(); acts = plan.filter(([, id]) => ACT[id]).map(([z, id]) => { const a = { z, id, s: 'home', t: 0 }; return Object.assign(a, ACT[id](a)); }); rearm(); met.clear(); hits.clear(); tall = document.body.offsetHeight; layer.append(hud, pad); clock = cracks = dead = calmUntil = now = 0; keys = {}; tell();
    const s = spot(from); Object.assign(p, { x: s.x, y: s.y, vx: 0, vy: 0, ground: { y: s.y, el: s.el }, cheer: false, tilt: 0, tv: 0 }); check = null; save(p.ground); who.hidden = false; who.style.clipPath = '';
    camY = scrollY; state = 'run'; play('click'); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function quit() {
    if (!on) return; on = false; state = 'off'; at = null; cancelAnimationFrame(raf); document.body.classList.remove('playing', 'over'); root.style.scrollBehavior = ''; window.scene?.hold(false);
    loose.forEach(o => { o.el.classList.remove('falls'); (o.els || [o.el]).forEach(e => { e.style.cssText = o.keep || ''; }); }); loose = []; acts = []; flipped = false; unwrap(); $$('.ptr,.toast,.spin,.trap,.ledge,.exit,.won,.splat,.say', layer).forEach(e => e.remove()); hud.remove(); pad.remove(); who.hidden = true;
  }
  // The first place he lands in each part is where he comes back to. Kept as "this element", so it survives a resize.
  const part = y => floors.findIndex(f => y <= f.y + 2);
  function save(g) { const sec = part(g.y); if (check && sec <= check.sec) return; const t = thin.findIndex(t => t.el === g.el && Math.abs(t.y - g.y) < 3); check = { sec, fx: p.x / W, t, el: g.el }; }
  function spawn() {
    const t = thin[check.t], f = floors[check.sec]; let x = check.fx * W, y = f.y;
    if (t && t.el === check.el && !(t.o && t.o.s !== 'home')) { y = t.y; x = Math.max(t.x, Math.min(t.x + t.w, x)); }
    if (f.S) x = Math.max(lineX(f.S) + HW() + 4, Math.min(f.S.r - HW(), x));
    Object.assign(p, { x, y: y - 1, vx: 0, vy: 0, ground: null, tilt: 0, tv: 0, still: 0 });
  }
  const hits = new Map(), key = o => o.z + ':' + o.id, blame = o => { if (o) hits.set(key(o), (hits.get(key(o)) || 0) + 1); }, spent = o => hits.get(key(o)) >= 3; // the same trick three times is a wall, not a joke: it goes quiet
  function crack(o) {
    if (state !== 'run') return; state = 'dead'; blame(o); dead = 1; cracks++; tell(); play('break', .7); who.hidden = true;
    const s = mk('splat', 'div', SPLAT); s.style.left = Math.max(80, Math.min(W - 80, p.x)) + 'px'; s.style.top = Math.max(160, Math.min(innerHeight - 200, p.y - 40 * G - scrollY)) + 'px'; layer.append(s); setTimeout(() => s.remove(), 1000);
  }
  function back() { now = 0; rearm(check.sec); calmUntil = clock + .6; spawn(); who.hidden = false; state = 'run'; }
  function win() {
    state = 'won'; $$('.ptr,.toast,.spin', layer).forEach(e => e.remove()); document.body.classList.add('over'); p.cheer = true; p.vx = 0; exit.open = true; exit.el.style.backgroundPositionX = '100%'; play('door'); setTimeout(() => play('win', .6), 350);
    const found = [...new Set([...store.get('met'), ...met])].filter(t => ALL().includes(t)), all = ALL().length; store.set('met', [...new Set([...store.get('met'), ...met])]);
    const w = mk('won', 'div', `<b>DELIVERED</b><p>${cracks ? `Shelly cracked ${cracks === 1 ? 'once' : cracks + ' times'}. She forgives you.` : 'Not a single crack. Shelly loves you.'} ${time()} on the clock.</p><p>${found.length < all ? `This page has ${all} trolls. You’ve met ${found.length}. The next run has a different set.` : `You’ve met all ${all} trolls on this page. Now I’m the nervous one.`}</p><div><a href="https://cal.com/heyismail/15min">Say hey to me</a><button type="button">Play again</button></div>`);
    w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Delivered'); setTimeout(() => { if (state !== 'won') return; layer.append(w); $('button', w).onclick = () => { quit(); from === 'hero' ? scrollTo({ top: 0, behavior: 'instant' }) : yolk.scrollIntoView({ block: 'center', behavior: 'instant' }); begin(); }; $('a', w).focus({ preventScroll: true }); }, 900);
  }

  // --- the page's dirty tricks
  function tricks(dt) {
    const g = p.ground;
    if (!traps.arvo.told && g && Math.abs(p.y - F.arvo.y) < 6) { traps.arvo.told = true; note('The way out is on the built side. Push the line!', p.x, p.y - 100 * G, 3400); }
    for (const t of Object.values(traps)) { if (t.off > 0) t.off -= dt; t.x += (t.tx - t.x) * Math.min(1, 9 * dt); }
    if (clock >= calmUntil) for (const a of acts) { if (a.s === 'home' && spent(a)) continue; a.tick(dt); if (state !== 'run') { if (state === 'dead') blame(a); return; } }
    for (const o of loose) {
      if (o.s === 'done' || Math.abs(p.y - o.hy) > 2200) continue;
      const x = o.hx + o.dx, y = o.hy + o.dy, drop = o.kind === 'drop', land = F[o.z].y; o.t += dt;
      if (o.s === 'home') {
        if (clock < calmUntil || spent(o)) continue;
        const li = o.kind === 'zero' && box(o.el.closest('li')), wait = o.wait || .42, far = Math.abs(p.x - o.hx);
        const go = drop ? p.y > o.hy && p.y < land + 6 && g?.el !== reel && (Math.abs(p.x + p.vx * (wait + Math.sqrt(Math.max(0, land - 54 * G - o.hy) * 2 / GRAV())) - o.hx) < 30 * G || far < 30 * G) || g?.el?.contains(o.el) && gone(o, g.y)
          : ['slide', 'box', 'sink'].includes(o.kind) ? g?.el === o.el
          : o.kind === 'zero' ? g && Math.abs(p.y - li.y) < 6 && far < 230 * G && far > 60 * G
          : o.S ? g && !g.el && Math.abs(p.y - land) < 6
          : g && inPart(o.z) && far > 40 * G && far < 205 * G;
        if (go) {
          if (o.S) { home(o); o.lx = lineX(o.S); }
          o.s = o.kind === 'slide' ? 'slide' : o.kind === 'box' || o.kind === 'sink' ? 'sinks' : 'warn'; o.t = 0; o.line = li?.y; o.to = Math.sign(p.x - o.hx) || 1; o.hold = drop ? wait : o.S ? .75 : .5; meet(o); o.el.classList.add('falls'); // a drawn letter turns solid, so you can see it coming
         
          if (o.kind !== 'box') { if (getComputedStyle(o.el).position === 'static') o.el.style.position = 'relative'; o.el.style.zIndex = 20; o.el.style.transition = 'none'; }
          play(drop || o.kind === 'slide' ? 'troll' : o.kind === 'box' || o.kind === 'sink' ? 'land' : 'eek', .45);
        }
      } else if (o.s === 'slide') { // the button leaves from under his feet
        o.v += 2600 * G * dt; setLoose(o, o.dx - o.v * dt, 0); if (o.hx + o.dx + o.w < -40) { o.s = 'done'; o.el.style.visibility = 'hidden'; }
      } else if (o.s === 'sinks') { // boxes that were only drawn, sentences that can't carry him
        if (o.t > .16) { o.v += GRAV() * dt; setLoose(o, 0, o.dy + o.v * dt); } else setLoose(o, 0, Math.sin(o.t * 80) * 2);
        if (y - o.h > land) { o.s = 'done'; (o.els || [o.el]).forEach(e => { e.style.visibility = 'hidden'; }); }
      } else if (o.s === 'warn') {
        if (o.kind === 'zero') { const k = Math.min(1, o.t / .5); setLoose(o, 0, (o.line - R(o) - o.hy) * k - Math.sin(k * Math.PI) * 46 * G, k * 3 * o.to); if (k === 1) o.s = 'roll'; }
        else { setLoose(o, Math.sin(o.t * 70) * 5, 0, Math.sin(o.t * 55) * .06); if (o.t > o.hold) { o.s = 'fall'; o.v = 0; } }
      } else if (o.s === 'fall') {
        const half = drop ? o.h * .36 : R(o); o.v += GRAV() * dt; let dy = o.dy + o.v * dt;
        if (o.hy + dy + half >= land) { dy = land - half - o.hy; play('thud'); o.s = drop ? 'done' : 'roll'; o.to = (Math.sign(p.x - x) || -1) * (o.id === 'plus' && !p.ground ? -1 : 1); }
        setLoose(o, drop ? 0 : o.dx, dy, drop ? -.05 : 0);
      } else if (o.s === 'roll') {
        const dx = o.dx + o.to * 150 * G * dt; setLoose(o, dx, o.dy, dx / R(o)); if (x < -200 || x > (o.S ? o.S.r + 60 : W + 200)) { o.s = 'done'; o.el.style.visibility = 'hidden'; }
      }
      if (o.s === 'roll' || o.s === 'fall') { // does it touch either of them?
        const hw = drop ? o.w * .46 : o.id === 'plus' ? o.w * .22 : o.kind === 'zero' ? o.w * .3 : o.w * .4, hh = drop ? o.h * .3 : o.kind === 'zero' ? o.h * .18 : o.id === 'plus' ? o.h * .15 : o.h * .42;
        if (Math.abs(o.hx + o.dx - p.x) < hw + 12 * G && o.hy + o.dy + hh > p.y - 54 * G && o.hy + o.dy - hh < p.y - 3 * G && inPart(o.z)) crack(o);
      }
    }
  }
  function note(t, x, y, ms = 1500) { const n = mk('say', 'div', t); layer.append(n); n.style.left = Math.max(10, Math.min(W - n.offsetWidth - 10, x - 80)) + 'px'; n.style.top = y - n.offsetHeight + 24 + 'px'; setTimeout(() => n.remove(), ms); }
  function room(want) { // inside a picture: walls either side, and the line is something you can push
    const S = stages.find(S => p.y > S.y + 2 && p.y <= S.b + 1); if (!S) return;
    const w = HW(); if (p.x > S.r - w) { p.x = S.r - w; p.vx = Math.min(0, p.vx); }
    if (p.x - w < lineX(S)) { if (want < 0 && performance.now() > pushing) play('whir', .18); pushing = performance.now() + 500; S.split.set((p.x - w - S.x) / S.w * 100); p.vx = Math.max(p.vx, -RUN() * .55); if (p.x - w < lineX(S)) { p.x = lineX(S) + w; p.vx = Math.max(0, p.vx); } }
  }

  function step(dt) {
    if (state === 'dead') { dead -= dt; if (dead <= 0) back(); return; }
    if (state === 'run') {
      clock += dt; const want = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * (flipped ? -1 : 1), a = want ? (Math.sign(p.vx) === -want ? BRAKE() * 1.6 : ACC()) : BRAKE() * (p.ground ? 1 : .35), ovx = p.vx;
      if (want) { p.vx += want * a * dt; p.vx = Math.max(-RUN(), Math.min(RUN(), p.vx)); p.dir = want; } else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), a * dt);
      buffer -= dt; coyote = p.ground ? .08 : coyote - dt;
      if (buffer > 0 && coyote > 0) { p.vy = -JUMP(); p.ground = null; buffer = coyote = 0; held = true; play('hop', .4); }
      if (held && !keys.jump) { held = false; if (p.vy < 0) p.vy *= .5; }
      p.vy = Math.min(MAXFALL(), p.vy + GRAV() * dt); const y0 = p.y; p.x += p.vx * dt; if (p.x < 6 || p.x > W - 6) { p.x = Math.max(6, Math.min(W - 6, p.x)); p.vx = 0; } room(want);
      let y1 = p.y + p.vy * dt, hit = null; const was = p.ground;
      if (p.vy < 0) for (const S of stages) if (y0 > S.b + 1 && y1 <= S.b + 1) { y1 = y0; p.vy = 0; }
      if (was) { const n = part(p.y); if (n < now && floors[n]) { rearm(n, n); calmUntil = clock + .3; } now = n; }
      if (p.vy >= 0) {
        for (const f of floors) { const h = f.hole, S = f.ledge, open = S ? p.x > lineX(S) && p.x < S.r : h && !(h.off > 0) && Math.abs(p.x - h.x) < h.w / 2 - 6 * G; if (y0 <= f.y + 1 && y1 >= f.y && !open && (!hit || f.y < hit.y)) hit = { y: f.y, floor: f.id, S }; }
        if (!(keys.down && p.ground)) for (const t of thin) {
          const o = t.o, x = t.x + (o?.dx || 0), y = t.y + (o?.dy || 0); if (o?.s === 'done' || y0 > y + 1 || y1 < y || p.x < x - 5 * G || p.x > x + t.w + 5 * G || hit && y >= hit.y) continue;
          if (!loose.some(o => ['drop', 'roll'].includes(o.kind) && ['fall', 'roll', 'done'].includes(o.s) && t.el.contains(o.el) && gone(o, t.y))) hit = { y, el: t.el };
        }
        if (keys.down && was && !hit) { y1 = p.y + 6; keys.down = false; }
      }
      if (hit) { if (!was) { const f = Math.min(1, p.vy / MAXFALL()); p.sq = f; p.hv = f * 95; if (p.vy > 200) play('land', .2 + f * .3); } y1 = hit.y; p.vy = 0; p.ground = hit; if (!was) save(hit); if (hit.S?.split.x > 80 && clock > (hit.S.wait || 0)) { hit.S.wait = clock + 1.5; hit.S.split.glide(hit.S.split.start); } }
      else { if (was && p.vy > 0 && Object.values(traps).some(t => Math.abs(t.y - y0) < 4 && Math.abs(p.x - t.x) < t.w / 2)) play('fall', .4); p.ground = null; }
      p.y = y1; p.still = p.ground && Math.abs(p.vx) < 5 ? p.still + dt : 0; p.phase += Math.abs(p.vx) * dt / (8 * G);
      p.tv += (-p.tilt * 190 - p.tv * 9 - (p.vx - ovx) / dt / RUN() * 7) * dt; p.tilt = Math.max(-.5, Math.min(.5, p.tilt + p.tv * dt));
      tricks(dt);
      if (state === 'run' && p.ground && Math.abs(p.y - exit.y) < 4 && Math.abs(p.x - exit.x) < 14 * G) win();
    }
    p.sq = Math.max(0, p.sq - dt * 5); p.hop += p.hv * dt; p.hv -= 620 * dt; if (p.hop < 0) p.hop = p.hv = 0;
  }
  function frame(t) {
    if (!on) return; acc = Math.min(.1, acc + (t - last) / 1000); last = t; while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; }
    draw(); furnish(); const to = p.y - innerHeight * (state === 'won' ? .42 : .62); camY += (to - camY) * .11; scrollTo(0, camY); camY = Math.max(0, Math.min(root.scrollHeight - innerHeight, camY)); tell(); raf = requestAnimationFrame(frame);
  }

  // --- what's on the glass
  const time = () => `${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, '0')}`;
  const hud = mk('hud', 'div', '<span></span><button type="button">Sound on</button><button type="button" aria-label="Stop playing">Quit</button>'), [hs, hq] = $$('button', hud);
  let told = ''; const tell = () => { const rooms = floors.filter(f => !f.ledge), n = on && floors.length ? rooms.findIndex(f => p.y <= f.y + 2) + 1 || rooms.length : 1, s = `${n}/${rooms.length} · Cracks ${cracks}${innerWidth < 420 ? '' : ' · ' + time()}`; if (s !== told) $('span', hud).textContent = told = s; };
  hs.onclick = () => { mute = !mute; hs.textContent = mute ? 'Sound off' : 'Sound on'; hs.blur(); }; hq.onclick = quit;
  const pad = mk('pad', 'div', '<span><button data-k="left" aria-label="Left">←</button><button data-k="down" aria-label="Drop down">↓</button><button data-k="right" aria-label="Right">→</button></span><button class="up" data-k="jump">Jump</button>');
  const press = (k, d) => { if (k === 'jump' && d && !keys.jump) buffer = .1; keys[k] = d; };
  $$('button', pad).forEach(b => { b.type = 'button'; b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(b.dataset.k, true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => press(b.dataset.k, false); b.oncontextmenu = e => e.preventDefault(); });
  const KEY = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'jump', w: 'jump', ' ': 'jump', ArrowDown: 'down', s: 'down' };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (on && e.key === 'Escape') return quit();
    if (!on && at && $('.say', layer) && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.target.closest?.('[role=slider],input')) begin();
    if (on && state !== 'won' && k && !(k === 'jump' && e.key === ' ' && e.target.closest?.('.hud'))) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) press(k, true); }
  }, true); // before the lines hear it, or the arrows would move those too
  addEventListener('keyup', e => { const k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) press(k, false); });
  addEventListener('blur', () => { keys = {}; }); document.addEventListener('visibilitychange', () => { last = performance.now(); keys = {}; });
  addEventListener('wheel', e => { if (on && state !== 'won') e.preventDefault(); }, { passive: false });
  let tall = 0; // if anything on the page moves mid-run, measure again
  const again = () => { tall = document.body.offsetHeight; size(); dress(); cast(); read(); rearm(check.sec); if (state === 'run') spawn(); else if (state === 'won') { p.x = exit.x; p.y = exit.y; } };
  new ResizeObserver(() => { if (on && Math.abs(document.body.offsetHeight - tall) > 1) again(); }).observe(document.body);
  addEventListener('resize', () => { if (on) again(); else if (at) sit(); });

  // --- he turns up by himself, on the headline or out of the clip, and waits to be asked
  let at = null; const timers = {};
  function spot(id) {
    const r = box(reel), wide = innerWidth > 900;
    if (id === 'reel') return { el: reel, x: r.x + (innerWidth < 700 ? r.w - 50 : 170), y: r.y, sx: r.x + 18, sy: r.y + 20 };
    const l = lines($('.hero .face h1'))[0], x = l.x + l.w - 24; return { el: $('.hero .face h1'), x, y: l.y, sx: wide ? Math.max(12, x - 330) : Math.max(12, x - 215), sy: l.y - (wide ? 184 : 62) };
  }
  function sit() { const s = spot(at), b = $('.say', layer); p.x = s.x; p.y = s.y; draw(); if (b) { const above = at === 'hero' && innerWidth > 900; b.style.left = s.sx + 'px'; if (above) b.style.maxWidth = Math.min(270, s.x - s.sx - 62) + 'px'; b.style.top = (above ? s.y - b.offsetHeight - 14 : s.sy) + 'px'; } }
  function climb(id) {
    if (at || on) return; at = id; size(); dress(); Object.assign(p, { vx: 0, vy: 0, dir: id === 'hero' && innerWidth > 900 ? 1 : -1, ground: { el: reel }, cheer: false, still: 0, tilt: 0 }); sit(); who.hidden = false;
    const t0 = performance.now(), H = 62 * G, rise = t => { if (on || at !== id) return; const y = spot(id).y, k = calm ? 1 : Math.min(1, (t - t0) / 750), e = 1 - (1 - k) ** 3 * Math.cos(k * 5); p.y = y + H * (1 - e); draw(); who.style.clipPath = k < 1 ? `inset(${-200 * G}px ${-200 * G}px ${Math.max(0, p.y - y)}px ${-200 * G}px)` : ''; if (k < 1) return requestAnimationFrame(rise); ask(); }; requestAnimationFrame(rise);
  }
  function ask() {
    const id = at, s = mk('say' + (id === 'hero' ? ' mini' : ''), 'div', `<span>${id === 'hero' ? 'Psst. This page is a level. Help me get Shelly to the door at the bottom?' : 'Psst. This page is a level too. Help me get Shelly to the door?'}<br></span><button type="button">Play the page</button>`); layer.append(s); $('button', s).onclick = begin; sit();
    const idle = () => { if (on || at !== id) return; if (!calm) { p.still += 1 / 60; p.tilt = Math.sin(performance.now() / 420) * .06; draw(); } requestAnimationFrame(idle); }; idle();
  }
  function leave(id) { if (on || at !== id) return; at = null; who.hidden = true; $$('.say', layer).forEach(e => e.remove()); }
  for (const [id, el, ms] of [['hero', $('.hero'), 3500], ['reel', reel, 900]]) new IntersectionObserver(([e]) => { clearTimeout(timers[id]); if (!e.isIntersecting) leave(id); else if (e.intersectionRatio >= .5 && !on) timers[id] = setTimeout(() => climb(id), ms); }, { threshold: [0, .5] }).observe(el);
  Object.defineProperty(layer.game, 'level', { get: () => ({ floors, traps, stages, lineX, thin, loose, acts, plan, flipped, exit, state, cracks, W, G }) }); layer.game.p = p;

  const SPLAT = '<svg viewBox="-90 -90 180 180"><path d="M-58,-6C-74,-34-40,-62-10,-50C12,-74 52,-60 50,-30C78,-24 80,14 56,26C64,56 24,72 2,56C-22,76-64,60-56,34C-80,24-78,-2-58,-6Z" fill="#FFF8E7" stroke="#1A1B3A" stroke-width="4" stroke-linejoin="round"/><circle cx="-2" cy="2" r="34" fill="#FFC928" stroke="#1A1B3A" stroke-width="4"/><ellipse cx="-14" cy="-12" rx="7" ry="10" transform="rotate(30 -14 -12)" fill="#fff" opacity=".85"/><g fill="none" stroke="#1A1B3A" stroke-width="3.5" stroke-linecap="round"><path d="M-16,0a5,5 0 1,1 5,5a8,8 0 1,1-8,-8"/><path d="M12,0a5,5 0 1,1 5,5a8,8 0 1,1-8,-8"/><path d="M-8,20q5,-5 10,0q5,5 10,0"/></g></svg>';
})();
