/* PIP play: the plinko drop and the gacha pull. Results are decided in core.js first; everything here only shows them. */

/* ---------- richer sounds ---------- */
let noiseBuf = null;
function audio() {
  if (!S.set.sound) return null;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch { return null; }
}
function tone(f, d, { type = 'triangle', vol = .15, to = 0, at = 0 } = {}) {
  const c = audio(); if (!c) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .03);
}
function hiss(d, f, { vol = .2, to = 0, at = 0, q = 1 } = {}) {
  const c = audio(); if (!c) return;
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(b).connect(g).connect(c.destination); s.start(t); s.stop(t + d);
}
const boom = (v = .4) => { tone(130, .5, { type: 'sine', vol: v, to: 38 }); hiss(.25, 300, { vol: v * .6, to: 90 }); };
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not on iPhone */ } };

/* ---------- plinko ---------- */
let dropTo = 'fun', dropping = false, lastWin = 0;
const B = { w: 400, h: 500, dx: 43, y0: 100, dy: 39, floor: 432 };
const SLOT_COL = ['#FFC42E', '#FF7A59', '#B58CFF', '#6FB7FF', '#7FE0D4'];
const DROP = { fun: 'Fun', food: 'Food' }, dropName = () => dropTo === 'goal' ? S.goal?.name || 'your goal' : DROP[dropTo];
const pegX = (row, i) => 200 + (2 * i - row) * B.dx / 2, pegY = row => B.y0 + row * B.dy;
function plinko() {
  if (dropTo === 'goal' && (!S.goal || goalFull(S)) && !lastWin) dropTo = 'fun';
  const pool = poolLeft(S), can = S.balls > 0 && pool > 0, n = Math.min(10, S.balls), g = S.goal && (!goalFull(S) || dropTo === 'goal') ? S.goal : null;
  return `<div class="top"><h1>Plinko</h1><b>${plural(S.balls, 'ball')}</b></div>
<div class="seg ${g ? 'three' : ''}" role="group" aria-label="Where prizes go">${[['fun', 'Fun'], ['food', 'Food']].map(([k, t]) => `<button data-a="dropTo" data-v="${k}" aria-pressed="${dropTo === k}">${t}<br><span class="small">${money(bucket(S, k).now)}</span></button>`).join('')}${g ? `<button data-a="dropTo" data-v="goal" aria-pressed="${dropTo === 'goal'}"><span class="gn">${esc(g.name)}</span><span class="small">${pct(g)}% there</span></button>` : ''}</div>
<canvas id="board" role="img" aria-label="Plinko board"></canvas>
<p class="win" id="win" role="status">${lastWin ? `<b>+${money(lastWin)}</b><span>for ${esc(dropName())}. Savings pool: ${money(pool)}</span>` : `<span>${pool <= 0 ? 'The savings pool is empty. It opens again on the 1st, and your balls are safe.' : S.balls ? `Savings pool: ${money(pool)}` : 'No balls yet. Log a spend, finish a task or catch up with someone.'}</span>`}</p>
<div class="two"><button class="btn plain" data-a="drop" data-v="1" ${can ? '' : 'disabled'}>Drop 1</button><button class="btn" data-a="drop" data-v="10" ${can ? '' : 'disabled'}>${n > 1 ? `Pour ${n}` : 'Pour'}</button></div>
${goalCard()}<button class="link" data-a="odds">See the odds</button>`;
}
function drawBoard(st = {}) {
  const cv = $('#board'); if (!cv) return;
  const k = Math.min(3, devicePixelRatio || 1) * Math.max(1, cv.clientWidth / B.w);
  const W = Math.round(B.w * k), H = Math.round(B.h * k);
  if (cv.width !== W) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), T = st.t || 0;
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, B.w, B.h);
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  g.save(); if (st.shake) g.translate((Math.random() - .5) * st.shake, (Math.random() - .5) * st.shake);
  const TH = THEMES[new Date().getMonth()]; g.fillStyle = TH.body; g.strokeStyle = INK; g.lineWidth = 4; rr(2, 2, 396, 496, 30); g.fill(); g.stroke();
  g.fillStyle = '#1F1747'; rr(16, 16, 368, 468, 20); g.fill(); g.stroke();
  /* lights around the frame run while balls are falling */
  for (let i = 0; i < 46; i++) {
    const p = i / 46 * 1688; let x, y;
    if (p < 368) [x, y] = [16 + p, 9.5]; else if (p < 844) [x, y] = [390.5, 12 + p - 368]; else if (p < 1212) [x, y] = [384 - (p - 844), 490.5]; else [x, y] = [9.5, 488 - (p - 1212)];
    const on = st.live ? (Math.floor(T / 110) + i) % 4 < 2 : i % 2;
    g.fillStyle = on ? '#FFF3B0' : 'rgba(42,35,80,.45)'; disc(x, y, 3.6);
  }
  /* pegs flash and ring when they are hit */
  for (let r = 0; r < 8; r++) for (let i = 0; i <= r; i++) {
    const h = st.pegs && st.pegs[r * 9 + i], a = h ? Math.max(0, 1 - (T - h.t) / 330) : 0, x = pegX(r, i), y = pegY(r);
    if (a) { g.globalAlpha = a * .55; g.fillStyle = h.c; disc(x, y, 7 + (1 - a) * 17); g.globalAlpha = 1; }
    g.fillStyle = a ? '#FFFFFF' : '#C9C2F2'; disc(x, y, 5 + a * 2.5);
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 9; i++) {
    const c = 4 - Math.abs(4 - i), h = st.hot && st.hot[i], a = h ? Math.max(0, 1 - (T - h) / 480) : 0, x = 200 + (i - 4) * B.dx;
    const push = a ? Math.sin(a * Math.PI) * 10 : 0;
    if (a) { g.globalAlpha = a * .7; const gr = g.createLinearGradient(0, 450, 0, 300); gr.addColorStop(0, SLOT_COL[c]); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(x - 19, 300, 38, 140); g.globalAlpha = 1; }
    g.fillStyle = a > .5 ? '#fff' : SLOT_COL[c]; g.lineWidth = 3; rr(x - 19.5, 438 + push, 39, 40, 10); g.fill(); g.stroke();
    g.fillStyle = INK; g.font = '800 14px ui-rounded, system-ui, sans-serif'; g.fillText('×' + MULT[i], x, 459 + push);
  }
  /* hopper with the balls still waiting */
  g.fillStyle = '#FFD23F'; g.lineWidth = 4; g.beginPath(); g.moveTo(140, 20); g.lineTo(260, 20); g.lineTo(222, 62); g.lineTo(178, 62); g.closePath(); g.fill(); g.stroke();
  const q = st.queue ?? 0; for (let i = 0; i < Math.min(q, 6); i++) { g.fillStyle = BALLS[i % 4]; g.lineWidth = 3; g.beginPath(); g.arc(200 + (i % 3 - 1) * 20 * (i > 2 ? .8 : 1) + (i > 2 ? 0 : 0), i > 2 ? 48 : 31, 8, 0, 7); g.fill(); g.stroke(); }
  for (const b of st.balls || []) {
    (b.trail || []).forEach((p, i, l) => { g.globalAlpha = (i + 1) / l.length * .4; g.fillStyle = b.c; disc(p[0], p[1], 4 + i / l.length * 6); }); g.globalAlpha = 1;
    if (b.glow) { const gr = g.createRadialGradient(b.x, b.y, 4, b.x, b.y, 42); gr.addColorStop(0, '#FFF3B0'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; disc(b.x, b.y, 42); }
    g.save(); g.translate(b.x, b.y); g.scale(1 + b.sq, 1 - b.sq); g.fillStyle = b.c; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)'; disc(-3.5, -4, 2.8); g.restore(); g.strokeStyle = INK;
  }
  for (const s of st.sparks || []) { g.globalAlpha = s.a; g.fillStyle = s.c; disc(s.x, s.y, s.r); } g.globalAlpha = 1;
  for (const p of st.pops || []) { const f = (T - p.t) / 1000; g.globalAlpha = Math.max(0, 1 - f * f); const z = p.big ? 27 : 19; g.font = `800 ${z * Math.min(1, .5 + f * 5)}px ui-rounded, system-ui, sans-serif`; g.lineWidth = 6; g.strokeStyle = INK; const px = Math.min(345, Math.max(55, p.x)); g.strokeText(p.s, px, 415 - f * 62); g.fillStyle = p.big ? '#FFD23F' : '#fff'; g.fillText(p.s, px, 415 - f * 62); g.globalAlpha = 1; }
  g.restore();
}
function drop(n) {
  if (dropping) return;
  if (askMotion(() => drop(n))) return;
  const res = [];
  for (let i = 0; i < n; i++) { const r = dropBall(S, dropTo); if (!r) break; res.push(r); }
  if (!res.length) return;
  save();
  const total = res.reduce((a, r) => a + r.amt, 0);
  const end = () => { dropping = false; lastWin = total; if (tab === 'plinko') render(); lastWin = 0; if (goalFull(S) && dropTo === 'goal') pushPop(goalPop); };
  if (isCalm()) { snd('good'); return end(); }
  dropping = true;
  document.querySelectorAll('[data-a=drop],[data-a=dropTo]').forEach(b => { b.disabled = true; });
  const cv = $('#board'), win = $('#win');
  cv.scrollIntoView({ block: 'center', behavior: 'smooth' });
  win.innerHTML = '<span>Here we go… (tap the board to speed up)</span>';
  const st = { t: 0, live: true, pegs: {}, hot: {}, balls: [], sparks: [], pops: [], queue: res.length, shake: 0 };
  /* each ball: a list of hops from peg to peg, following the path that was already decided */
  const runs = res.map((r, i) => {
    let k = 0; const pts = [{ x: 200, y: 66 }];
    r.path.forEach((b, row) => { pts.push({ x: pegX(row, k) + (b ? 4 : -4), y: pegY(row) - 15, key: row * 9 + k, row }); k += b; });
    pts.push({ x: 200 + (k - 4) * B.dx, y: B.floor });
    return { r, pts, c: BALLS[i % 4], start: 250 + i * 260, seg: 0, segT: 0, trail: [], big: MULT[r.slot] >= 5, sq: 0, settle: 0 };
  });
  let fast = 1, last = performance.now(), sum = 0, over = 0;
  cv.onpointerdown = () => { fast = 2.8; };
  const spray = (x, y, c, m, v) => { for (let i = 0; i < m; i++) { const a = Math.random() * 6.3, s = Math.random() * v; st.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .4, r: 1.5 + Math.random() * 2.5, a: 1, c }); } };
  function frame(now) {
    if (!cv.isConnected) return end();
    let dt = Math.min(40, now - last) * fast; last = now;
    /* a ball really heading for a big prize gets a slow-motion finish */
    if (runs.some(q => q.big && !q.landed && q.seg >= 7)) dt *= .36;
    st.t += dt; st.balls = []; st.shake *= .88; if (st.shake < .4) st.shake = 0;
    let busy = false;
    for (const q of runs) {
      if (st.t < q.start) { busy = true; continue; }
      if (!q.out) { q.out = true; st.queue--; tone(300, .09, { to: 520, vol: .1 }); }
      if (q.landed) {
        q.settle += dt; if (q.settle > 420) continue;
        busy = true; const f = q.settle / 420;
        st.balls.push({ x: q.x, y: B.floor - Math.abs(Math.sin(f * Math.PI * 2)) * 15 * (1 - f) + f * f * 22, c: q.c, sq: 0, glow: q.big }); continue;
      }
      busy = true; q.segT += dt;
      let dur = q.seg === 0 ? 330 : q.seg === 8 ? 300 : 205;
      if (q.segT >= dur) {
        q.segT -= dur; q.seg++;
        const p = q.pts[q.seg];
        if (q.seg === 9) {
          q.landed = true; q.x = p.x; sum += q.r.amt; const m = MULT[q.r.slot], col = SLOT_COL[4 - Math.abs(4 - q.r.slot)];
          st.hot[q.r.slot] = st.t; st.pops.push({ x: p.x, t: st.t, s: `+${money(q.r.amt)}`, big: q.big }); spray(p.x, B.floor, col, q.big ? 60 : 14, q.big ? 9 : 4.5);
          win.innerHTML = `<b class="pump">+${money(sum)}</b><span>for ${esc(dropName())}</span>`;
          if (q.big) { st.shake = 16; boom(.35); [0, 2, 4, 7, 9].forEach((s, i) => tone(SCALE[s], .3, { at: i * .08, vol: .14 })); confetti(m === 10 ? 170 : 90); buzz([40, 40, 80]); }
          else { tone(196, .16, { type: 'sine', vol: .28, to: 110 }); tone(m >= 2 ? 988 : m >= 1 ? 784 : 659, .22, { at: .03, vol: .12 }); buzz(15); }
          st.balls.push({ x: p.x, y: p.y, c: q.c, sq: .25 }); continue;
        }
        st.pegs[p.key] = { t: st.t, c: q.c }; q.sq = .3; spray(p.x, p.y + 10, q.c, 3, 2.6);
        tone(SCALE[p.row] * (1 + (Math.random() - .5) * .012), .13, { type: 'sine', vol: runs.length > 4 ? .08 : .13 }); buzz(5);
        dur = q.seg === 8 ? 300 : 205;
      }
      const a = q.pts[q.seg], b = q.pts[q.seg + 1], f = Math.min(1, q.segT / dur);
      const lift = q.seg === 0 ? 0 : q.seg === 8 ? 17 : 19;
      const x = a.x + (b.x - a.x) * f, y = q.seg === 0 ? a.y + (b.y - a.y) * f * f : a.y + (b.y - a.y) * f - 4 * lift * f * (1 - f);
      q.sq *= .82; q.trail.push([x, y]); if (q.trail.length > 9) q.trail.shift();
      st.balls.push({ x, y, c: q.c, sq: q.sq, trail: q.trail, glow: q.big && q.seg >= 7 });
    }
    st.sparks = st.sparks.filter(s => { const m = dt / 16; s.vy += .22 * m; s.x += s.vx * m; s.y += s.vy * m; s.a -= .024 * m; return s.a > 0; });
    st.pops = st.pops.filter(p => st.t - p.t < 1000);
    drawBoard(st);
    if (busy) return requestAnimationFrame(frame);
    if (!over) { over = st.t; flyCoins(win, $('.seg [aria-pressed=true]')); }
    if (st.t - over < 750) requestAnimationFrame(frame); else end();
  }
  requestAnimationFrame(frame);
}
/* Winnings fly from the total up into the chosen budget. */
function flyCoins(from, to) {
  if (!from || !to || !to.animate) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  for (let i = 0; i < 9; i++) {
    const c = document.createElement('i'); c.className = 'coin'; document.body.append(c);
    const x = a.left + a.width / 2 + (Math.random() - .5) * 90, y = a.top + 14, dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y;
    c.style.left = x + 'px'; c.style.top = y + 'px';
    c.animate([{ transform: 'scale(.4)' }, { transform: `translate(${(Math.random() - .5) * 110}px,-34px) scale(1.15)`, offset: .3 }, { transform: `translate(${dx}px,${dy}px) scale(.6)` }], { duration: 520, delay: i * 26, easing: 'ease-in', fill: 'both' }).onfinish = () => { c.remove(); if (i % 2 === 0) tone(1319 + i * 60, .07, { vol: .06 }); };
  }
  to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }, { transform: 'scale(1)' }], { duration: 260, delay: 540 });
}

/* ---------- the gacha pull ---------- */
let release = null, skipping = false;
const wait = ms => skipping ? Promise.resolve() : new Promise(r => { const t = setTimeout(go, ms); function go() { clearTimeout(t); release = null; r(); } release = go; });
const tap = () => skipping ? Promise.resolve() : new Promise(r => { const sh = $('#show'); const go = () => { sh.onpointerdown = null; release = null; r(); }; sh.onpointerdown = e => { if (!e.target.closest('button')) go(); }; release = go; });
const skipPull = () => { skipping = true; release?.(); };

/* The sky behind the capsule: stars, comet, rays, rings and sparks on one canvas. */
function makeSky(cv) {
  const g = cv.getContext('2d'), k = Math.min(2, devicePixelRatio || 1);
  const w = cv.width = innerWidth * k, h = cv.height = innerHeight * k, u = Math.min(w, h) / 390, cx = w / 2, cy = h * .43;
  const F = { col: '#4C9BFF', rays: 0, raysTo: 0, aura: 0, auraTo: 0, suck: 0, flash: 0, shake: 0, rainbow: false, comet: null, on: true, parts: [], rings: [], glowSky: 0 };
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random() * w, y: Math.random() * h, r: (.6 + Math.random() * 1.7) * u, p: Math.random() * 6 }));
  F.ring = (n = 1) => { for (let i = 0; i < n; i++) F.rings.push({ r: -i * 45 * u, a: 1 }); };
  F.burst = (n, v) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (.25 + Math.random()) * v * u; F.parts.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: (2 + Math.random() * 5) * u, a: 1, d: .010 + Math.random() * .016, c: F.rainbow ? `hsl(${Math.random() * 360},95%,68%)` : Math.random() < .35 ? '#fff' : F.col, star: Math.random() < .45, rot: Math.random() * 6 }); } };
  const spark = (x, y, r, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let i = 0; i < 8; i++) { const R = i % 2 ? r * .32 : r * 1.7; g.lineTo(Math.cos(i * .7854) * R, Math.sin(i * .7854) * R); } g.closePath(); g.fill(); g.restore(); };
  let last = performance.now(), T = 0;
  (function loop(now) {
    if (!F.on || !cv.isConnected) return;
    const m = Math.min(3, (now - last) / 16.7); last = now; T += m;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0F0A2C'); bg.addColorStop(1, '#35245F'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (F.shake > .5) { g.translate((Math.random() - .5) * F.shake * u, (Math.random() - .5) * F.shake * u); }
    const cap = $('#cap'); if (cap) cap.style.translate = F.shake > .5 ? `${(Math.random() - .5) * F.shake}px ${(Math.random() - .5) * F.shake}px` : '';
    F.shake *= Math.pow(.9, m); F.rays += (F.raysTo - F.rays) * .09 * m; F.aura += (F.auraTo - F.aura) * .12 * m;
    for (const s of stars) { g.globalAlpha = .45 + .4 * Math.sin(T * .04 + s.p); g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    if (F.rays > .01) for (let i = 0; i < 16; i++) {
      const a = i / 16 * 6.283 + T * .006, wd = .1 + .05 * Math.sin(i * 2.1 + T * .03), L = Math.hypot(w, h) * .75, gr = g.createRadialGradient(cx, cy, 0, cx, cy, L), c = F.rainbow ? `hsl(${i * 22.5 + T},95%,62%)` : F.col;
      gr.addColorStop(0, c); gr.addColorStop(1, 'transparent'); g.globalAlpha = F.rays * .5; g.fillStyle = gr; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, L, a - wd, a + wd); g.closePath(); g.fill();
    }
    if (F.aura > .01) { const R = (150 + 14 * Math.sin(T * .12)) * u * (.6 + F.aura * .7), gr = g.createRadialGradient(cx, cy, R * .25, cx, cy, R); gr.addColorStop(0, F.col); gr.addColorStop(1, 'transparent'); g.globalAlpha = Math.min(1, F.aura); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
    if (F.comet) {
      const c = F.comet; c.t = Math.min(1, c.t + m / 48); const e = c.t * c.t;
      const x0 = w * 1.15, y0 = -h * .12, x = x0 + (cx - x0) * e, y = y0 + (cy - y0) * e, ang = Math.atan2(cy - y0, cx - x0), len = (120 + 260 * c.t) * u, r = (6 + 22 * c.t) * u;
      const gr = g.createLinearGradient(x, y, x - Math.cos(ang) * len, y - Math.sin(ang) * len); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, F.col); gr.addColorStop(1, 'transparent');
      g.globalAlpha = 1; g.strokeStyle = gr; g.lineCap = 'round'; g.lineWidth = r * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(ang) * len, y - Math.sin(ang) * len); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      for (let i = 0; i < 2; i++) F.parts.push({ x, y, vx: (Math.random() - .2) * 3 * u, vy: (Math.random() - .8) * 3 * u, r: (1 + Math.random() * 3) * u, a: .9, d: .03, c: F.col, star: true, rot: 0 });
      if (c.t >= 1) F.comet = null;
    }
    if (F.suck && Math.random() < F.suck) for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283, d = (200 + Math.random() * 130) * u; F.parts.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, vx: -Math.cos(a) * d / 24, vy: -Math.sin(a) * d / 24, r: (1.5 + Math.random() * 3) * u, a: 1, d: .042, c: F.rainbow ? `hsl(${Math.random() * 360},95%,68%)` : F.col, star: false, rot: 0, keep: true }); }
    F.parts = F.parts.filter(p => { p.x += p.vx * m; p.y += p.vy * m; if (!p.keep) { p.vx *= Math.pow(.972, m); p.vy = p.vy * Math.pow(.972, m) + .05 * u * m; } p.a -= p.d * m; if (p.a <= 0) return false; g.globalAlpha = Math.min(1, p.a * 1.4); g.fillStyle = p.c; if (p.star) spark(p.x, p.y, p.r, p.rot += .05); else { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } return true; });
    F.rings = F.rings.filter(r => { r.r += 13 * u * m; r.a -= .024 * m; if (r.a <= 0) return false; if (r.r > 0) { g.globalAlpha = r.a; g.strokeStyle = F.rainbow ? `hsl(${r.r / u},95%,70%)` : F.col; g.lineWidth = 11 * u * r.a; g.beginPath(); g.arc(cx, cy, r.r, 0, 7); g.stroke(); } return true; });
    g.globalCompositeOperation = 'source-over';
    if (F.flash > .01) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = F.flash; g.fillStyle = '#FFFDF2'; g.fillRect(0, 0, w, h); F.flash *= Math.pow(.88, m); }
    g.globalAlpha = 1;
    requestAnimationFrame(loop);
  })(last);
  return F;
}
const CRACKS = ['', 'M96 30L112 62L94 84L118 112', 'M96 30L112 62L94 84L118 112L104 146L126 172M156 52L140 82L158 104', 'M96 30L112 62L94 84L118 112L104 146L126 172L112 206M156 52L140 82L158 104L146 136L176 160M112 62L74 70L52 96M118 112L70 140L44 132M140 82L190 88'];

async function crank() {
  if (S.active || !S.tasks.length || (dome && dome.busy)) return;
  if (askMotion(crank)) return;
  if (dome) dome.busy = true;
  const res = pull(S); save(); /* decided and saved first, so closing the app cannot re-roll it */
  $('#crankBtn').disabled = true; skipping = false;
  if (!isCalm()) {
    const box = $('#machine');
    box.scrollIntoView({ block: 'center', behavior: 'smooth' });
    box.classList.add('turn', 'zoom'); $('#rit').textContent = 'Come on, come on…';
    for (let i = 0; i < 12; i++) hiss(.05, 1500 + i * 90, { at: i * .085, vol: .22, q: 5 });
    dome?.kick(20); await wait(380); dome?.kick(24); await wait(380); dome?.kick(17); await wait(420);
    if (box.isConnected) { const c = document.createElement('div'); c.className = 'out'; c.innerHTML = capsuleArt(res.from); box.append(c); }
    tone(220, .12, { type: 'sine', to: 120, vol: .3 }); tone(180, .12, { type: 'sine', to: 90, vol: .25, at: .27 }); tone(160, .1, { type: 'sine', to: 90, vol: .15, at: .45 });
    await wait(800);
  }
  await playShow(res);
}
async function playShow({ from, tier, lucky }) {
  const sh = $('#show');
  sh.className = 'on'; $('#app').inert = true;
  sh.innerHTML = '<canvas id="sky"></canvas><div class="capwrap"><div id="cap"></div></div><p class="showtxt" id="stx" aria-live="polite"></p><div id="slam"></div><button class="link skip" data-a="skipPull">Skip</button>';
  const F = makeSky($('#sky')), CAP = $('#cap');
  const cap = (t, cls, lvl) => { CAP.innerHTML = capsuleArt(t).replace('</svg>', lvl ? `<path d="${CRACKS[lvl]}" fill="none" stroke="#fff" stroke-width="7" class="crk"/></svg>` : '</svg>'); CAP.className = cls; };
  const txt = t => { const e = $('#stx'); if (e) e.textContent = t; };
  const hue = t => { F.col = SHELL[t][0]; };
  hue(from);
  if (!isCalm() && !skipping) {
    /* 1. a comet in the capsule's colour crashes in */
    await wait(250); F.comet = { t: 0 }; hiss(.85, 500, { to: 3200, vol: .22 }); tone(240, .8, { to: 1100, type: 'sine', vol: .08 });
    await wait(810); F.flash = .75; F.shake = 26; F.ring(2); F.burst(50, 9); boom(); buzz(30); F.auraTo = .45; cap(from, 'land', 0);
    await wait(620);
    /* 2. three taps to crack it */
    const say = ['Tap to crack it!', 'Harder!', 'One more!'];
    for (let i = 0; i < 3 && !skipping; i++) {
      CAP.className = 'bob'; txt(say[i]); await tap(); if (skipping) break;
      cap(from, 'hit', i + 1); txt(''); F.shake = 9 + i * 8; F.burst(16 + i * 12, 6 + i * 2); F.ring(1); F.raysTo = .18 * (i + 1); F.auraTo = .5 + i * .2;
      hiss(.12, 2400 + i * 700, { vol: .4, q: .8 }); tone(180 + i * 70, .2, { type: 'square', vol: .07, to: 90 }); tone(SCALE[i * 2], .3, { vol: .13 }); buzz(20 + i * 10);
      await wait(300);
    }
    /* 3. sometimes it stops dead, and changes */
    if (lucky && !skipping) {
      F.raysTo = 0; F.auraTo = 0; CAP.className = ''; txt('…wait.');
      for (const d of [620, 620]) { tone(62, .28, { type: 'sine', vol: .5, to: 45 }); tone(56, .24, { type: 'sine', vol: .4, to: 42, at: .17 }); CAP.className = ''; void CAP.offsetWidth; CAP.className = 'beat'; await wait(d); }
      if (from === 0 && !skipping) { hue(1); cap(1, 'hit', 3); F.flash = .5; F.shake = 18; F.ring(2); F.burst(50, 9); F.auraTo = .8; txt('It’s changing!'); [0, 3, 5].forEach((s, i) => tone(SCALE[s], .35, { at: i * .07 })); await wait(850); }
      if (!skipping) { hue(2); F.rainbow = true; cap(2, 'hit', 3); F.flash = .7; F.shake = 34; F.ring(4); F.burst(130, 13); F.raysTo = .8; F.auraTo = 1; txt('LUCKY UPGRADE!'); boom(.45); [0, 2, 4, 5, 7, 9].forEach((s, i) => tone(SCALE[s], .5, { at: i * .07, vol: .13 })); buzz([50, 50, 100]); await wait(1350); }
    }
    /* 4. everything is sucked in… */
    if (!skipping) {
      const ms = [380, 1000, 1700][tier]; txt(''); CAP.className = 'hard'; F.suck = [.5, .8, 1][tier]; F.raysTo = tier ? .25 : .1; F.auraTo = 1.2;
      tone(110, ms / 1000, { to: 880, type: 'sawtooth', vol: .06 }); hiss(ms / 1000, 400, { to: 5000, vol: .13 });
      for (let i = 0; i < 6; i++) { F.shake = (4 + tier * 3) * (i + 1) / 3; await wait(ms / 6); }
      F.suck = 0;
    }
    /* 5. …and bursts */
    if (!skipping) {
      cap(tier, '', 0); void CAP.offsetWidth; CAP.className = 'open'; F.flash = 1; F.shake = [14, 28, 46][tier]; F.ring([2, 3, 5][tier]); F.burst([60, 130, 240][tier], [9, 12, 16][tier]); F.raysTo = [.4, .8, 1][tier]; F.auraTo = .5;
      boom([.3, .45, .6][tier]); [[0, 2, 4], [0, 2, 4, 5], [0, 2, 4, 5, 7, 9]][tier].forEach((s, i) => { tone(SCALE[s], .9, { at: .06 + i * .05, vol: .12 }); tone(SCALE[s] / 2, 1.1, { at: .06 + i * .05, vol: .08, type: 'sine' }); }); buzz([60, 30, 120]);
      if (tier === 2) confetti(lucky ? 220 : 160);
      await wait(420);
      const word = lucky ? 'LUCKY EPIC' : TIERS[tier].toUpperCase();
      $('#slam').innerHTML = `<div class="word w${tier}">${[...word].map((c, i) => `<span style="animation-delay:${i * 45}ms">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</div><div class="stars">${Array.from({ length: tier + 1 }, (_, i) => `<svg viewBox="-28 -28 56 56" style="animation-delay:${350 + i * 200}ms" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="${STAR}" fill="#FFD23F"/></svg>`).join('')}</div>`;
      for (let i = 0; i <= tier; i++) tone(SCALE[4 + i * 2], .35, { at: .38 + i * .2, vol: .16 });
      await wait([1050, 1450, 1950][tier]);
    }
  }
  /* 6. the task card flips in */
  release = null; skipping = false; hue(tier); F.rainbow = lucky; F.raysTo = isCalm() ? .3 : [.25, .5, .75][tier]; F.auraTo = 0; F.shake = 0;
  if (isCalm()) { F.on = false; snd('good'); } else { hiss(.2, 1800, { to: 600, vol: .12 }); F.burst(30, 7); }
  sh.querySelectorAll('.capwrap,#stx,#slam,.skip').forEach(e => e.remove());
  const a = S.active, n = perStep(S, a);
  sh.insertAdjacentHTML('beforeend', `<section class="card prize p${tier} ${lucky ? 'lucky' : ''}"><i class="foil"></i><div class="pipbox" style="width:150px">${pipArt({ mood: tier ? 'star' : 'happy', shell: tier })}</div>
<div class="c"><span class="tier t${tier}">${lucky ? 'Lucky Epic' : TIERS[tier]}</span></div><h1 class="c">${esc(a.name)}</h1>
${a.steps.length > 1 ? a.steps.map((t, i) => `<div class="step"><span class="box">${i + 1}</span><span>${esc(t)}</span></div>`).join('') : ''}
<p class="c">${a.steps.length > 1 ? `${n} balls a step, ${n * a.steps.length} in total` : `Pays ${plural(n, 'ball')}${a.tier === 0 && quickSpent(S) ? ' until tomorrow' : ''}`}</p><button class="btn" data-a="showDone">Let’s do it</button>${lucky ? '<button class="btn plain sm" data-a="shareLucky">Share the luck</button>' : ''}</section>`);
}

/* The crank can be turned with a finger: one full turn pulls. */
function startCrank() {
  const h = $('#handle'); if (!h) return;
  const g = $('#machine .crank'); let prev = null, sum = 0, notch = 0;
  const ang = e => { const b = h.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
  h.onpointerdown = e => { h.setPointerCapture(e.pointerId); prev = ang(e); };
  h.onpointermove = e => {
    if (prev === null) return;
    const a = ang(e), d = Math.atan2(Math.sin(a - prev), Math.cos(a - prev)); prev = a; sum += d; g.style.transform = `rotate(${sum}rad)`;
    const k = Math.floor(Math.abs(sum) / .5); if (k !== notch) { notch = k; hiss(.04, 1500 + k * 80, { vol: .22, q: 5 }); dome?.kick(4); buzz(6); }
    if (Math.abs(sum) >= 5.6) { prev = null; g.style.transform = ''; crank(); }
  };
  h.onpointerup = h.onpointercancel = () => { if (prev === null) return; prev = null; if (Math.abs(sum) < .2) { sum = 0; crank(); } else if (Math.abs(sum) < 5.6) { sum = notch = 0; g.style.transform = ''; $('#rit').textContent = 'Keep turning, all the way round!'; } };
}

/* ---------- motion ---------- */
/* Animations play in full unless the person turns them off. If the phone asks for less motion, PIP asks once. */
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');
const isCalm = () => S.set.motion === 'calm' || (S.set.motion !== 'full' && lessMotion.matches);
const setCalm = () => document.documentElement.classList.toggle('calm', isCalm());
let afterMotion = null;
function askMotion(next) {
  if (S.set.motion || !lessMotion.matches) return false;
  afterMotion = next;
  openSheet('Show the full animations?', '<p>Your device has Reduce Motion switched on, so PIP has been skipping the plinko drop and the capsule show. The full version has shaking, flashes and lots of movement.</p><button class="btn" data-a="motion" data-v="full">Yes, the full show</button><button class="btn plain" data-a="motion" data-v="calm">Keep it calm</button>');
  return true;
}
function chooseMotion(v) { S.set.motion = v; save(); setCalm(); closeSheet(); const f = afterMotion; afterMotion = null; render(); f?.(); }
