/* PIP screens. State lives in S and is saved after every change; core.js holds the rules, art.js the drawings. */
const VERSION = '0.7';
const KEY = 'pip1';
const $ = q => document.querySelector(q);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = c => `${c < 0 ? '−' : ''}S$${(Math.abs(c) / 100).toFixed(2)}`;
const whole = c => c % 100 ? money(c) : money(c).slice(0, -3);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const niceDate = d => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8)).toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
const monthName = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString('en-SG', { month: 'long' });
const pickOne = a => a[Math.floor(rnd() * a.length)];

/* ---------- saving ---------- */
let S, canSave = true;
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { canSave = false; }
  if (!raw) return fresh();
  let s = null;
  try { s = normalize(JSON.parse(raw)); } catch { /* unreadable: kept below */ }
  if (!s) { try { localStorage.setItem(KEY + '-unreadable', raw); } catch { /* nothing more to do */ } }
  return s || fresh();
}
let warned = false;
function save() {
  if (undoFresh) undoFresh = false; else if (undo) { undo = null; hideToast(); } /* Undo only ever covers the very last change */
  try { localStorage.setItem(KEY, JSON.stringify(S)); canSave = true; }
  catch { canSave = false; if (!warned) { warned = true; toast('This browser is not letting PIP save.'); } }
}
let undo = null, undoFresh = false;
const remember = () => { undo = JSON.stringify(S); undoFresh = true; };

/* ---------- sound ---------- */
let AC;
function snd(kind) {
  if (!S.set.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const notes = { tap: [[420, .05]], tick: [[900 + Math.random() * 500, .03]], knock: [[150, .07], [120, .05]], ball: [[620, .07], [880, .1]], good: [[523, .09], [659, .09], [784, .16]], crank: [[180, .06], [210, .06], [180, .06], [210, .06], [260, .1]], rare: [[392, .12], [523, .12], [659, .12], [784, .25]], epic: [[262, .14], [392, .14], [523, .14], [659, .14], [784, .14], [1047, .5]], crack: [[1400, .04], [900, .06]], big: [[784, .1], [988, .1], [1175, .1], [1568, .3]] }[kind] || [];
    let t = AC.currentTime;
    for (const [f, d] of notes) {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'knock' ? 'sine' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d + .06);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .08); t += d;
    }
  } catch { /* sound is optional */ }
}

/* ---------- toast, sheet, overlay ---------- */
let toastT;
const hideToast = () => { clearTimeout(toastT); $('#toast').className = ''; };
function toast(msg, canUndo = false) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${canUndo ? '<button class="link" data-a="undo">Undo</button>' : ''}`;
  t.className = 'on';
  clearTimeout(toastT);
  toastT = setTimeout(() => { t.className = ''; undo = null; }, canUndo ? 6000 : 3200);
}
const openSheet = (title, body) => {
  $('#sheet').innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="top"><h2>${esc(title)}</h2><button class="icb" data-a="closeSheet" aria-label="Close">${icon('x')}</button></div>${body}</div>`;
  $('#sheet').classList.add('on');
};
const closeSheet = () => { $('#sheet').classList.remove('on', 'high'); $('#sheet').innerHTML = ''; };
const openOv = html => { $('#ov').innerHTML = `<div class="full">${html}</div>`; $('#ov').classList.add('on'); $('#ov').scrollTop = 0; $('#app').inert = true; };
const closeOv = () => { $('#ov').classList.remove('on'); $('#ov').innerHTML = ''; $('#app').inert = false; };

/* ---------- confetti ---------- */
let bits = [], fxOn = false;
function confetti(n = 90) {
  if (isCalm()) return;
  const w = innerWidth, h = innerHeight;
  for (let i = 0; i < n; i++) bits.push({ x: w / 2, y: h * .42, vx: (Math.random() - .5) * 17, vy: -Math.random() * 15 - 3, r: Math.random() * 6, s: 5 + Math.random() * 7, c: pickOne([...BALLS, '#58C96B', '#fff']), t: 0 });
  if (!fxOn) { fxOn = true; requestAnimationFrame(fxTick); }
}
function fxTick() {
  const cv = $('#fx'), g = cv.getContext('2d');
  if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
  g.clearRect(0, 0, cv.width, cv.height);
  bits = bits.filter(b => b.y < cv.height + 20 && b.t++ < 260);
  for (const b of bits) { b.vy += .35; b.vx *= .985; b.x += b.vx; b.y += b.vy; b.r += .15; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); g.restore(); }
  if (bits.length) requestAnimationFrame(fxTick); else fxOn = false;
}

/* ---------- screens ---------- */
let tab = 'home', mood = '';
const TABS = [['home', 'Home'], ['tasks', 'Tasks'], ['plinko', 'Plinko'], ['people', 'People']];
function go(t) { hideToast(); undo = null; tab = t; mood = ''; render(); $('#main').scrollTop = 0; }
function render() {
  stopDome();
  if (S.start && rollWeek(S)) { const u = undoFresh; undoFresh = !!undo; save(); undoFresh = u; } /* a new week must not cancel a pending Undo */
  $('#main').innerHTML = { home, tasks, plinko, people, money: moneyScreen, album, weekly, list: taskList, settings }[tab]();
  $('#nav').innerHTML = TABS.map(([k, n]) => `<button data-a="tab" data-v="${k}" ${k === tab || (k === 'home' && ['money', 'settings', 'album', 'weekly'].includes(tab)) || (k === 'tasks' && tab === 'list') ? 'aria-current="page"' : ''}>${icon(k)}${n}</button>`).join('');
  if (tab === 'tasks' && !S.active && S.tasks.length) { startDome(); startCrank(); }
  if (tab === 'plinko') drawBoard();
}
function commit(opts = {}) { save(); if (!opts.quiet) render(); }

/* The streak: called right after a ball is earned. Shows the bonus, and a bigger moment when it goes up. */
function claimDaily(src) {
  const r = dailyBonus(S, today(), src);
  if (r.up) pushPop(() => {
    openSheet('Daily bonus upgraded!', `<div class="pipbox" style="width:150px">${pipArt({ balls: S.balls, mood: 'star' })}</div><p class="upg">+${r.bonus} every day</p><p class="c">You have shown up ${r.day} days this month. Your first ball each day now brings ${plural(r.bonus, 'extra ball')}.</p><button class="btn" data-a="closeSheet">Yes!</button>`);
    confetti(130); snd('big');
  });
  if (r.first) { const g = openGift(S); if (g) pushPop(() => giftPop(g)); }
  return r.bonus;
}
const bonusText = b => b ? ` · daily bonus +${b}` : '';
function streakCard() {
  if (!S.set.streak) return '';
  const k = streakInfo(S), full = !k.next;
  return `<section class="card streak"><div class="srow"><b>${k.claimed ? `Daily bonus claimed` : `First ball today: +${k.level}`}</b><span class="lvl">+${k.level}</span></div>
<div class="days" role="img" aria-label="${plural(k.n, 'day')} this month">${Array.from({ length: 7 }, (_, i) => `<i class="${full && k.inWeek >= 7 || i < k.inWeek ? 'on' : !k.claimed && i === k.inWeek ? 'now' : ''}"></i>`).join('')}</div>
<span class="small">${full ? `Top bonus! ${plural(k.n, 'day')} this month` : `${plural(k.next, 'more day')} for +${k.level + 1} · ${plural(k.n, 'day')} this month`}</span></section>`;
}

/* Balls fall on Pip's head when they are earned. */
function earned(n) {
  if (!n) return;
  snd('ball');
  const box = $('.pipbox');
  if (!box || isCalm()) return;
  for (let i = 0; i < Math.min(n, 9); i++) setTimeout(() => {
    if (!box.isConnected) return;
    const b = document.createElement('span');
    b.className = 'fallball'; b.style.background = BALLS[i % 4]; b.style.marginLeft = `${(i % 3 - 1) * 26 - 11}px`;
    box.append(b); setTimeout(() => b.remove(), 520);
    box.classList.remove('bonk'); void box.offsetWidth; box.classList.add('bonk');
  }, i * 110);
}
const pipBox = (m = mood, extra = {}) => `<div class="pipbox">${pipArt({ balls: S.balls, mood: m, label: `Pip with ${plural(S.balls, 'ball')}`, ...extra })}<div class="count">${plural(S.balls, 'ball')}</div></div>`;

const back = (to, title) => `<div class="top"><button class="icb" data-a="tab" data-v="${to}" aria-label="Back">${icon('back')}</button><h2>${title}</h2><span style="width:44px"></span></div>`;

function bucketCard(cat, name) {
  const b = bucket(S, cat);
  const wait = b.now < 0 && b.share > 0 ? Math.ceil(-b.now / b.share) : 0;
  return `<button class="card money" data-a="tab" data-v="money"><span>${name}</span><span class="big ${b.now < 0 ? 'neg' : ''}">${money(b.now)}</span><span class="small">${b.now < 0 ? (wait ? `Back above zero in ${plural(wait, 'day')}` : 'Below zero') : 'left for today'}</span></button>`;
}
const quickNote = t => t === 0 && quickSpent(S) ? `<p class="small">You’ve done ${S.set.quick} quick ones today. Amazing! More are welcome, and they pay 1 ball until tomorrow.</p>` : '';
function sprintCard() {
  const a = S.active;
  return `<section class="card ${a.lucky ? 'lucky' : ''}"><div class="row"><h2>${esc(a.name)}</h2><span class="tier t${a.tier}">${a.lucky ? 'Lucky Epic' : TIERS[a.tier]}</span></div>
${a.steps.length > 1 ? a.steps.map((t, i) => `<div class="step ${i < a.done ? 'ok' : i === a.done ? 'now' : ''}"><span class="box">${i < a.done ? icon('tick', 4) : ''}</span><span>${esc(t)}</span></div>`).join('') + `<p class="small">${a.done} of ${a.steps.length} steps done</p>` : ''}
${quickNote(a.tier)}<button class="btn" data-a="step">${a.steps.length > 1 ? `Step ${a.done + 1} done` : 'Done'} · +${plural(perStep(S, a), 'ball')}</button></section>`;
}
function home() {
  const set = S.active && S.balls === 0;
  const p = plan(S);
  const last = S.backup || S.start || today();
  const line = set ? 'You’re all set. Go and do your thing. I’ll nap till you’re back.'
    : S.balls >= 30 ? 'So. Many. Balls. Please drop some.' : S.balls ? 'Those balls won’t drop themselves!' : 'Room for balls in here! Shall we pull a task?';
  return `<div class="top"><h1>PIP</h1><div style="display:flex"><button class="btn plain sm" style="width:auto" data-a="tab" data-v="album">Album</button><button class="icb" data-a="tab" data-v="settings" aria-label="Settings">${icon('gear')}</button></div></div>
${pipBox(mood || (set ? 'sleep' : '')).replace('<div class="pipbox">', '<div class="pipbox"><button class="poke" data-a="poke" aria-label="Say hi to Pip"></button>' + tuckBadge())}
<p class="say pip c" id="say" role="status">${line}</p>
<div class="two">${bucketCard('fun', 'Fun')}${bucketCard('food', 'Food')}</div>
<div class="two"><button class="btn plain sm" data-a="spend">Log a spend</button><button class="btn plain sm" data-a="quick">Put in a task</button></div>
${S.active ? sprintCard() : `<button class="btn" data-a="tab" data-v="tasks">Pull a task</button>`}
${weekCard()}
${S.balls ? `<button class="btn plain" data-a="tab" data-v="plinko">Drop your ${plural(S.balls, 'ball')}</button>` : ''}
${giftCard()}
${streakCard()}
${S.goal ? goalCard() : ''}
${p ? `<button class="card money" data-a="tab" data-v="people"><span class="small">Next catch-up</span><h2>${esc(p.next.p.name)}</h2><span class="small">${whenText(p.next.left)}</span></button>` : ''}
${daysBetween(last, today()) > 30 ? `<button class="card money" data-a="tab" data-v="settings"><h2>Time for a backup</h2><span class="small">Your data lives only on this phone. Save a copy in Settings.</span></button>` : ''}`;
}

function moneyScreen() {
  const ym = today().slice(0, 7), names = { fun: 'Fun', food: 'Food', fees: 'Fees' };
  const list = [...S.spends.filter(o => o.d.startsWith(ym)).map(o => ({ ...o, spend: 1 }))].reverse();
  return `${back('home', monthName(ym))}
<div class="two">${bucketCard('fun', 'Fun')}${bucketCard('food', 'Food')}</div>
<section class="card"><div class="row"><span>Savings pool left</span><b>${money(poolLeft(S))}</b></div><div class="row"><span>Won from plinko</span><b>${money(monthSum(S.prizes.filter(o => !o.free), ym))}</b></div>
${['fun', 'food', 'fees'].map(c => `<div class="row"><span>Spent on ${names[c]}</span><b>${money(monthSum(S.spends, ym, c))}</b></div>`).join('')}</section>
<h2>This month’s spends</h2>
${list.length ? `<section class="card">${list.map(o => `<div class="row"><span>${names[o.cat]}<br><span class="small">${niceDate(o.d)}</span></span><b>${money(o.amt)}</b><button class="icb" data-a="delSpend" data-v="${o.id}" aria-label="Delete ${names[o.cat]} ${money(o.amt)}">${icon('x')}</button></div>`).join('')}</section>` : '<p class="small">Nothing logged yet this month.</p>'}`;
}

/* ---------- tasks and the machine ---------- */
function tasks() {
  const links = `<button class="btn plain" data-a="quick">Put in a task</button><button class="btn plain sm" data-a="tab" data-v="weekly">Weekly list</button><div class="two"><button class="btn plain sm" data-a="tab" data-v="list">My tasks</button><button class="btn plain sm" data-a="odds">See the odds</button></div>`;
  const left = pityLeft(S), full = Math.min(100, (S.set.pity - left + 1) / S.set.pity * 100);
  const pity = S.tasks.some(t => t.tier === 2) ? `<section><p class="c" style="margin-bottom:6px">${left === 1 ? 'Epic guaranteed on this pull!' : `Epic guaranteed in ${left} pulls or fewer`}</p><div class="meter" role="img" aria-label="Pity counter"><i style="width:${full}%"></i></div></section>` : '';
  const book = S.done.length ? `<h2>Collection · ${S.done.length}</h2><section class="card">${[...S.done].reverse().slice(0, 30).map(o => `<div class="row"><span>${esc(o.name)}<br><span class="small">${niceDate(o.d)}</span></span><span class="tier t${o.tier}">${o.lucky ? 'Lucky' : TIERS[o.tier]}</span></div>`).join('')}</section>` : '';
  if (S.active) return `<h1>Your sprint</h1><div class="pipbox" style="width:min(48vw,180px)">${pipArt({ balls: S.balls, mood: mood || 'happy', shell: S.active.tier })}</div>${sprintCard()}
<p class="small c">The machine unlocks when this is done.</p>
<button class="btn plain sm" data-a="escapeAsk" ${S.balls < S.set.escape ? 'disabled' : ''}>Escape for ${plural(S.set.escape, 'ball')}</button>
${S.balls < S.set.escape ? '<p class="small c">Not enough balls yet. Logging spends earns some.</p>' : ''}${pity}${links}${book}`;
  if (!S.tasks.length) return `<h1>Tasks</h1>${pipBox()}<p class="say pip c">The machine is empty! Give me some tasks.</p><button class="btn" data-a="quick">Put in a task</button>${links}${book}`;
  return `<div class="top"><h1>Pull a task</h1><span class="small">${monthName(today().slice(0, 7))}: ${THEMES[+today().slice(5, 7) - 1].name}</span></div>${pity}
<div class="machine" id="machine">${machineArt()}<canvas id="dome" width="448" height="448" aria-hidden="true"></canvas><button class="charm" id="charm" aria-label="Lucky charm"><svg class="art" viewBox="-30 -30 60 60" stroke="${INK}" stroke-width="5" stroke-linejoin="round">${symArt(THEMES[+today().slice(5, 7) - 1])}</svg></button><button id="handle" aria-label="Turn the crank" tabindex="-1"></button></div>
<div class="ritual"><p class="c" id="rit">Feeling lucky? Play with the glass first.</p></div>
<button class="btn" data-a="crank" id="crankBtn">Turn the crank</button>
${quickNote(0)}<p class="small c">Or turn the yellow handle with your finger. You can also try knocking, holding, swirling, drawing a star or rubbing the charm: rituals are just for fun and never change the odds.</p>${links}${book}`;
}
function taskList() {
  return `${back('tasks', 'My tasks')}<button class="btn" data-a="quick">Put in a task</button>
${[2, 1, 0].map(t => { const l = S.tasks.filter(x => x.tier === t); return `<h2>${TIERS[t]} · ${l.length}</h2>${l.length ? `<section class="card">${l.map(x => `<div class="row"><span>${esc(x.name)}</span><button class="btn plain sm" style="width:auto" data-a="editTask" data-v="${x.id}">Edit</button></div>`).join('')}</section>` : '<p class="small">None yet.</p>'}`; }).join('')}`;
}
/* Quick add: type it, tap a size, and it drops into the machine. */
let newCap = null;
function quickSheet() {
  openSheet('Put in a task', `<form data-f="quick" style="display:contents"><label>What is it?<input id="qname" name="name" maxlength="120" autocomplete="off" enterkeyhint="done" placeholder="Read that manga, watch that movie…"></label></form>
<p id="qhint">How long will it take? Tap one to drop it in.</p>
<div class="sizes">${[['Quick', 'under 10 min'], ['Medium', '10 to 45 min'], ['Big', 'over 45 min']].map(([n, t], i) => `<button data-a="quickAdd" data-v="${i}"><span class="mini">${capsuleArt(i)}</span><b>${n}</b><span class="small">${t}</span></button>`).join('')}</div>`);
  $('#sheet').classList.add('high'); $('#qname').focus();
}
function quickAdd(v) {
  const name = $('#qname').value.trim(), tier = +v;
  if (!name) { $('#qhint').textContent = 'Type what it is first.'; $('#qname').focus(); return; }
  remember();
  S.tasks.push({ id: uid(), name, tier, steps: stepsFor(tier), repeat: true });
  newCap = tier; closeSheet(); commit(); newCap = null; snd('ball');
  $('#machine')?.scrollIntoView({ block: 'center' });
  toast(`“${name.length > 24 ? name.slice(0, 23) + '…' : name}” is in the machine`, true);
}
function doneSheet(id, name) {
  if (S.active || !S.tasks.some(t => t.id === id)) return;
  openSheet('Done! Want to do it again?', `<p>“${esc(name)}”</p><button class="btn" data-a="keepTask">Put it back in the machine</button><button class="btn plain" data-a="retireTask" data-v="${id}">Take it out for good</button>`);
}
function taskSheet(id) {
  const t = S.tasks.find(x => x.id === id) || { id: '', name: '', tier: 0, steps: [], repeat: true };
  openSheet(id ? 'Edit task' : 'New task', `<form data-f="task" data-id="${t.id}" style="display:contents">
<label>Task<input name="name" id="tname" maxlength="120" required value="${esc(t.name)}" placeholder="Something you could do any day"></label>
<label>Size<select name="tier" id="ttier"><option value="0" ${t.tier === 0 ? 'selected' : ''}>Common: under 10 minutes</option><option value="1" ${t.tier === 1 ? 'selected' : ''}>Rare: 10 to 45 minutes</option><option value="2" ${t.tier === 2 ? 'selected' : ''}>Epic: over 45 minutes</option></select></label>
${[0, 1, 2].map(i => `<label class="stp" ${i > t.tier || t.tier === 0 ? 'hidden style="display:none"' : ''}>What will be done after step ${i + 1}?<input name="s${i}" maxlength="120" value="${esc(t.tier ? (/^Part \d of \d$/.test(t.steps[i] || '') ? '' : t.steps[i]) : '')}" placeholder="Part ${i + 1}"></label>`).join('')}
<button class="btn">Save task</button>${id ? `<button type="button" class="link" data-a="delTask" data-v="${t.id}">Delete this task</button>` : ''}</form>`);
}
function odds() {
  const c = tierChances(S), pc = n => `${(n * 100).toFixed(1).replace('.0', '')}%`;
  openSheet('The real odds', `<table><tr><th>Capsule</th><th>Drops</th><th>After upgrades</th></tr>
${TIERS.map((t, i) => `<tr><td>${t}</td><td>${pc(c.before[i])}</td><td>${pc(c.after[i])}</td></tr>`).join('')}<tr><td>Lucky Epic</td><td>–</td><td>${pc(c.lucky)}</td></tr></table>
<p>${c.has[2] ? `You always get an Epic within ${S.set.pity} pulls. The guarantee makes Epics a little more common than the table shows.` : 'There are no Epic tasks in the machine, so upgrades and the guarantee are off.'}</p>
<p>Rituals never change the odds. They are just for fun.</p>
<h2>Album finds</h2><p>Each finished task can bring something new: ${LOOT.map((x, i) => `${TIERS[i]} ${Math.round(x * 100)}%`).join(', ')}, and always on a Lucky Epic. You never get duplicates, and never miss more than ${LOOT_SURE - 1} times in a row. After ${S.set.quick} quick tasks in a day, further ones pay 1 ball and skip the album until tomorrow.</p>
<h2>Plinko</h2><table><tr><th>Slot</th><th>Chance</th><th>Prize</th></tr>${[4, 3, 2, 1, 0].map(i => `<tr><td>${i === 4 ? 'Centre' : i === 0 ? 'Edge' : `${4 - i} out`}</td><td>${(SLOT_ODDS[i] * (i === 4 ? 1 : 2) * 100).toFixed(1)}%</td><td>${money(Math.max(1, Math.round(S.set.ball * MULT[i])))}</td></tr>`).join('')}</table>
<p>A ball pays ${money(Math.round(S.set.ball * AVG_MULT))} on average.</p>`);
}

/* The glass dome: capsules that tumble, and the rituals. */
let dome = null;
function stopDome() { if (dome) { cancelAnimationFrame(dome.raf); clearTimeout(dome.hold); dome = null; } }
function startDome() {
  const cv = $('#dome'), g = cv.getContext('2d'), R = 224, r = 34;
  const total = S.tasks.length, col = [0, 1, 2].flatMap(t => Array(Math.ceil(S.tasks.filter(x => x.tier === t).length / total * 14)).fill(t)).slice(0, 15);
  const caps = col.map((t, i) => ({ x: 224 + ((i * 97) % 220 - 110), y: 120 + (i * 53) % 220, vx: 0, vy: 0, a: i * 1.7, t }));
  const D = dome = { raf: 0, hold: 0, pts: [], heat: 0, down: false };
  const wake = () => { D.still = 0; if (!D.raf) D.raf = requestAnimationFrame(tick); };
  D.kick = f => { caps.forEach(c => { c.vx += (Math.random() - .5) * f; c.vy -= Math.random() * f; }); wake(); };
  function physics() {
    let e = 0;
    for (const c of caps) { c.vy += .7; c.vx *= .985; c.vy *= .985; c.x += c.vx; c.y += c.vy; c.a += c.vx / r; }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < caps.length; i++) for (let j = i + 1; j < caps.length; j++) {
        const a = caps[i], b = caps[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = 2 * r - d;
        if (o > 0) { const nx = dx / d, ny = dy / d; a.x -= nx * o / 2; a.y -= ny * o / 2; b.x += nx * o / 2; b.y += ny * o / 2; const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { a.vx += v * .6 * nx; a.vy += v * .6 * ny; b.vx -= v * .6 * nx; b.vy -= v * .6 * ny; } }
      }
      for (const c of caps) { const dx = c.x - R, dy = c.y - R, d = Math.hypot(dx, dy), m = R - r - 8; if (d > m) { const nx = dx / d, ny = dy / d; c.x = R + nx * m; c.y = R + ny * m; const v = c.vx * nx + c.vy * ny; if (v > 0) { c.vx -= 1.4 * v * nx; c.vy -= 1.4 * v * ny; } } }
    }
    for (const c of caps) e += Math.abs(c.vx) + Math.abs(c.vy);
    return e;
  }
  function draw() {
    g.clearRect(0, 0, 448, 448); g.lineWidth = 7; g.strokeStyle = INK;
    if (D.heat) { g.fillStyle = `rgba(255,196,46,${D.heat * .5})`; g.beginPath(); g.arc(R, R, R, 0, 7); g.fill(); }
    for (const c of caps) {
      g.save(); g.translate(c.x, c.y); g.rotate(c.a);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r - 3, Math.PI, 0); g.fill();
      g.fillStyle = SHELL[c.t][0]; g.beginPath(); g.arc(0, 0, r - 3, 0, Math.PI); g.fill();
      g.beginPath(); g.arc(0, 0, r - 3, 0, 7); g.moveTo(3 - r, 0); g.lineTo(r - 3, 0); g.stroke(); g.restore();
    }
    if (D.pts.length > 1) { g.strokeStyle = '#FFB800'; g.lineWidth = 12; g.lineCap = g.lineJoin = 'round'; g.beginPath(); D.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x, p.y)); g.stroke(); g.lineCap = 'butt'; }
  }
  function tick() {
    if (dome !== D) return;
    const e = physics(); draw();
    D.still = e < 14 && !D.down ? D.still + 1 : 0;
    D.raf = D.still > 20 ? 0 : requestAnimationFrame(tick);
  }
  for (let i = 0; i < 160; i++) physics();
  caps.forEach(c => { c.vx = c.vy = 0; });
  if (newCap !== null) { caps.push({ x: 236, y: 44, vx: 1, vy: 0, a: 0, t: newCap }); wake(); }
  draw();

  const box = $('#machine');
  const say = t => { const e = $('#rit'); if (e) e.textContent = t; };
  const at = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * 448, y: (e.clientY - b.top) / b.height * 448 }; };
  let knocks = 0, lastKnock = 0;
  cv.onpointerdown = e => {
    if (D.busy) return;
    cv.setPointerCapture(e.pointerId); D.down = true; D.held = false; D.pts = [at(e)];
    D.hold = setTimeout(() => { D.held = true; box.classList.add('hum'); say('Charging…'); D.heatT = setInterval(() => { if (dome !== D) return clearInterval(D.heatT); D.heat = Math.min(1, D.heat + .04); D.kick(3); if (D.heat === 1) say('Fully charged! Can you feel it?'); }, 60); }, 450);
  };
  cv.onpointermove = e => {
    if (!D.down) return;
    const p = at(e), q = D.pts[D.pts.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) < 9) return;
    if (!D.held) clearTimeout(D.hold);
    D.pts.push(p);
    for (const c of caps) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < 120) { c.vx += (p.x - q.x) * .1; c.vy += (p.y - q.y) * .1; } }
    wake();
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!D.down) return;
    D.down = false; clearTimeout(D.hold); clearInterval(D.heatT); box.classList.remove('hum');
    const pts = D.pts; D.pts = []; const hot = D.heat; D.heat = 0; wake(); draw();
    if (D.held) { say(hot >= 1 ? 'It’s humming. Turn it now!' : 'Hold a bit longer to charge it.'); if (hot >= 1) snd('good'); return; }
    if (pts.length < 4) {
      const t = Date.now(); knocks = t - lastKnock < 1100 ? knocks + 1 : 1; lastKnock = t;
      snd('knock'); D.kick(5); box.classList.remove('knock'); void box.offsetWidth; box.classList.add('knock');
      say(knocks >= 3 ? 'Knock knock knock. They heard you!' : knocks === 2 ? 'Knock knock…' : 'Knock…');
      return;
    }
    const kind = gesture(pts);
    if (kind === 'star') { snd('good'); say('A lucky star! Nicely drawn.'); D.kick(9); } else if (kind === 'swirl') { snd('good'); say('Round and round they go!'); D.kick(12); } else say('Ooh, that tickles.');
  };
  let rub = 0, rx = null;
  const charm = $('#charm');
  charm.onpointerdown = e => { charm.setPointerCapture(e.pointerId); rx = e.clientX; };
  charm.onpointermove = e => { if (rx === null) return; rub += Math.abs(e.clientX - rx); rx = e.clientX; if (rub > 160 && !charm.classList.contains('lit')) { charm.classList.add('lit'); snd('good'); say('The charm is glowing!'); } };
  charm.onpointerup = charm.onpointercancel = () => { rx = null; };
  charm.onclick = () => { if (rub < 160) say('Give the charm a rub.'); };
}
/* Reads a finger stroke: several sharp corners is a star, going all the way round is a swirl. */
function gesture(pts) {
  const p = [pts[0]];
  for (const q of pts) if (Math.hypot(q.x - p[p.length - 1].x, q.y - p[p.length - 1].y) > 34) p.push(q);
  let corners = 0, turn = 0, since = 9;
  for (let i = 2; i < p.length; i++) {
    const a = Math.atan2(p[i - 1].y - p[i - 2].y, p[i - 1].x - p[i - 2].x), b = Math.atan2(p[i].y - p[i - 1].y, p[i].x - p[i - 1].x);
    const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    turn += d; since++;
    if (Math.abs(d) > 1.15 && since > 1) { corners++; since = 0; }
  }
  return corners >= 4 ? 'star' : Math.abs(turn) > 5 ? 'swirl' : '';
}

/* ---------- people ---------- */
const whenText = n => n > 1 ? `${n} days left` : n === 1 ? 'Tomorrow would be nice' : 'Today is a good day for it';
const everyText = n => ({ 7: 'Every week', 14: 'Every 2 weeks', 30: 'Every month', 90: 'Every 3 months' }[n] || `Every ${plural(n, 'day')}`);
const paceText = p => p.next.left <= 0 ? 'Today is a good day to catch up.' : p.count === 1 ? `No rush: ${plural(p.next.left, 'day')} left.` : `${p.count} people in the next ${plural(p.within, 'day')}: ${p.every === 1 ? 'about one a day' : `one every ${p.every} days`} fits everyone in.`;
function people() {
  const p = plan(S);
  if (!p) return `<h1>People</h1>${pipBox('happy')}<p class="say pip c">Anyone you’d like to see more of? Totally optional.</p><button class="btn" data-a="editPerson">Add someone</button>`;
  return `<h1>People</h1><p class="say">${paceText(p)}</p>
${p.list.map(({ p: x, left }) => `<section class="card"><div class="row"><div><h2>${esc(x.name)}</h2><span class="small">${everyText(x.every)}${x.last ? ` · last ${niceDate(x.last)}` : ''}</span></div><button class="btn plain sm" style="width:auto" data-a="editPerson" data-v="${x.id}">Edit</button></div>
<p>${whenText(left)}</p>${x.last === today() ? '<p class="small">Caught up today</p>' : `<button class="btn sm" data-a="met" data-v="${x.id}">Caught up</button>`}</section>`).join('')}
<button class="btn plain" data-a="editPerson">Add someone</button>`;
}
const freqOptions = n => `${[7, 14, 30, 90].map(d => `<option value="${d}" ${n === d ? 'selected' : ''}>${everyText(d)}</option>`).join('')}<option value="x" ${[7, 14, 30, 90].includes(n) ? '' : 'selected'}>My own number of days</option>`;
function personSheet(id) {
  const p = S.people.find(x => x.id === id) || { id: '', name: '', every: 30, last: '' };
  const own = ![7, 14, 30, 90].includes(p.every), met = S.meets.filter(m => m.pid === id).reverse().slice(0, 12);
  openSheet(id ? 'Edit person' : 'Add someone', `<form data-f="person" data-id="${p.id}" style="display:contents">
<label>Name<input name="name" id="pname" maxlength="60" required autocomplete="off" value="${esc(p.name)}"></label>
<label>How often do you want to catch up?<select name="every" id="pevery">${freqOptions(p.every)}</select></label>
<label id="pown" ${own ? '' : 'hidden style="display:none"'}>Days between catch-ups<input name="days" inputmode="numeric" value="${p.every}"></label>
<label>Last time you met (optional)<input type="date" name="last" max="${today()}" value="${p.last}"></label>
<button class="btn">Save</button>${id ? `<button type="button" class="link" data-a="delPerson" data-v="${p.id}">Remove from the list</button>` : ''}</form>
${met.length ? `<h2>Catch-ups</h2><p>${met.map(m => niceDate(m.d)).join(', ')}</p>` : ''}`);
}

/* ---------- settings ---------- */
const FIELDS = [['Budgets', [['fun', 'Fun base budget, each month', 1], ['food', 'Food base budget, each month', 1], ['pool', 'Savings pool, each month', 1]]],
['Balls', [['ball', 'What one ball is worth', 1], ['stepBalls', 'Balls per task step'], ['catchBalls', 'Balls for a catch-up'], ['spendCap', 'Most balls from spends in a day'], ['escape', 'Balls to escape a task'], ['weekPay', 'Balls for the first weekly tick each day'], ['streak', 'Daily bonus grows up to (0 turns it off)']]],
['Gacha', [['pity', 'Epic guaranteed within how many pulls'], ['upg', 'Lucky upgrade chance, %'], ['lucky', 'Extra balls per Lucky Epic step'], ['quick', 'Quick tasks at full pay each day']]]];
const isRate = k => ['fun', 'food', 'pool'].includes(k);
function settings() {
  const r = rateAt(S, today());
  return `${back('home', 'Settings')}
${FIELDS.map(([h, f]) => `<section class="card"><h2>${h}</h2>${f.map(([k, l, cur]) => `<label ${cur ? 'class="cur"' : ''}>${l}<input data-set="${k}" id="set-${k}" inputmode="${cur ? 'decimal' : 'numeric'}" value="${cur ? ((isRate(k) ? r[k] : S.set[k]) / 100).toFixed(2).replace('.00', '') : S.set[k]}"></label>`).join('')}${h === 'Balls' ? `<p class="small" id="avg">${avgText(S.set.ball)}</p>` : ''}${h === 'Budgets' ? '<p class="small">Fun and Food changes count from today’s share.</p>' : ''}</section>`).join('')}
<section class="card"><h2>Extras</h2><label class="chk">Full animations<input type="checkbox" data-set="motion" ${isCalm() ? '' : 'checked'}></label><label class="chk">Sound<input type="checkbox" data-set="sound" ${S.set.sound ? 'checked' : ''}></label>
<label>Who gives the review<select data-set="parent">${[['turns', 'They take turns'], ['mama', 'Mama Pip'], ['papa', 'Papa Pip']].map(([v, t]) => `<option value="${v}" ${S.set.parent === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></section>
<section class="card"><h2>Backup</h2><p class="small">Your data lives only on this phone. Deleting the app deletes it, so keep a copy. ${S.backup ? `Last backup: ${niceDate(S.backup)}.` : 'No backup yet.'}</p>
${framed ? '<p class="small">This is the preview, so use Copy here. The installed app can save a file.</p>' : '<button class="btn" data-a="backup">Save a backup file</button>'}<button class="btn plain" data-a="copyBackup">Copy backup as text</button><button class="btn plain" data-a="restore">Restore a backup</button></section>
<section class="card"><h2>Start over</h2><p class="small">Erases everything, including Pip’s memory of you.</p><button class="btn plain sm" data-a="resetAsk">Erase and start again</button></section>
<p class="small c">Plan In Plinko ${VERSION}</p>`;
}
const avgText = b => `An average ball pays ${money(Math.round(b * AVG_MULT))}. The best slot pays ${money(b * 10)}.`;
const cents = v => { const n = parseFloat(String(v).replace(/[^\d.]/g, '')); return Number.isFinite(n) ? Math.min(1e9, Math.round(n * 100)) : null; };
function changeSetting(e) {
  const k = e.dataset.set;
  if (k === 'sound') S.set.sound = e.checked;
  else if (k === 'motion') { S.set.motion = e.checked ? 'full' : 'calm'; setCalm(); }
  else if (k === 'parent') S.set.parent = e.value;
  else if (isRate(k)) { const c = cents(e.value); if (c !== null) setRates(S, { [k]: c }); }
  else { const n = k === 'ball' ? cents(e.value) : parseInt(e.value, 10); if (Number.isFinite(n)) S.set[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], n)); }
  save();
  if (e.matches('input[inputmode]')) { const v = isRate(k) ? rateAt(S, today())[k] : S.set[k]; e.value = isRate(k) || k === 'ball' ? (v / 100).toFixed(2).replace('.00', '') : v; $('#avg').textContent = avgText(S.set.ball); toast('Saved'); }
}
async function backupFile() {
  const name = `pip-backup-${today()}.json`, before = S.backup;
  S.backup = today();
  const text = JSON.stringify(S), file = new File([text], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
    commit(); toast('Backup made. Keep it in iCloud Drive.');
  } catch (e) { S.backup = before; if (e.name !== 'AbortError') toast('That did not work. Try copying it as text.'); }
}
function restoreText(text) {
  let s = null;
  try { s = normalize(JSON.parse(text)); } catch { /* handled below */ }
  if (!s || !s.start) return toast('That is not a PIP backup. Nothing was changed.');
  openSheet('Restore this backup?', `<p>It has ${plural(s.spends.length, 'spend')}, ${plural(s.done.length, 'finished task')}, ${plural(s.people.length, 'person').replace('persons', 'people')} and ${plural(s.balls, 'ball')}.</p>${S.start ? '<p>Everything in the app now will be replaced.</p>' : ''}<button class="btn" data-a="restoreGo">Restore</button><button class="btn plain" data-a="closeSheet">Cancel</button>`);
  pending = s;
}
let pending = null;

/* ---------- opening the app: review, spend, catch-up ---------- */
let pad$ = '', logged = 0;
function openFlow() {
  closeSheet(); tab = 'home'; render();
  const ym = reviewDue(S);
  if (ym) return showReview(ym);
  startSpend();
}
function startSpend() { pad$ = ''; logged = 0; spendScreen(); }
const padCents = () => Math.round((parseFloat(pad$) || 0) * 100);
const padText = () => pad$ ? `S$${pad$}` : 'S$0';
function spendScreen() {
  openOv(`<div class="hide-s pipbox" style="width:min(34vw,130px,12vh)">${pipArt({ balls: S.balls, mood: logged ? 'happy' : '' })}</div>
<h1 class="c" id="ask">${logged ? 'Anything else?' : 'What did you spend?'}</h1>
<div class="arena"><button class="dir fees" data-a="swipe" data-v="fees" disabled>Fees</button><button class="dir fun" data-a="swipe" data-v="fun" disabled>Fun</button><div class="amt zero" id="amt" aria-live="polite">${padText()}</div><button class="dir food" data-a="swipe" data-v="food" disabled>Food</button></div>
<p class="small c" id="hint">Type an amount, then swipe it.</p>
<div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'].map(k => `<button data-a="key" data-v="${k}" ${k === 'del' ? 'aria-label="Delete"' : ''}>${k === 'del' ? icon('del') : k}</button>`).join('')}</div>
${!logged && canSayNone(S) ? '<div class="two"><button class="btn sm" data-a="none">Spent nothing today</button><button class="btn plain sm" data-a="spendEnd">Skip</button></div>' : `<button class="btn plain" data-a="spendEnd">${logged ? 'Done' : 'Skip'}</button>`}`);
  const card = $('#amt');
  let p = null;
  const dirOf = (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 56 ? '' : y < 0 && -y > Math.abs(x) ? 'fees' : Math.abs(x) >= Math.abs(y) ? (x < 0 ? 'fun' : 'food') : '';
  card.onpointerdown = e => { if (padCents()) { p = { x: e.clientX, y: e.clientY }; card.setPointerCapture(e.pointerId); } };
  card.onpointermove = e => {
    if (!p) return;
    const x = e.clientX - p.x, y = e.clientY - p.y, d = dirOf(x, y);
    card.style.transform = `translate(${x}px,${y}px) rotate(${x / 14}deg)`;
    document.querySelectorAll('.dir').forEach(b => b.classList.toggle('hot', b.dataset.v === d));
  };
  card.onpointerup = e => { if (!p) return; const d = dirOf(e.clientX - p.x, e.clientY - p.y); p = null; card.style.transform = ''; document.querySelectorAll('.dir').forEach(b => b.classList.remove('hot')); if (d) logSpend(d); };
  card.onpointercancel = () => { p = null; card.style.transform = ''; };
}
function key(k) {
  if (k === 'del') pad$ = pad$.slice(0, -1);
  else if (k === '.') { if (!pad$.includes('.')) pad$ = (pad$ || '0') + '.'; }
  else if (pad$.includes('.') ? pad$.split('.')[1].length < 2 : pad$.length < 6) pad$ = pad$ === '0' ? k : pad$ + k;
  snd('tap');
  const has = padCents() > 0;
  $('#amt').textContent = padText(); $('#amt').classList.toggle('zero', !has);
  $('#hint').textContent = has ? 'Swipe it: left Fun, right Food, up Fees.' : 'Type an amount, then swipe it.';
  document.querySelectorAll('.dir').forEach(b => { b.disabled = !has; });
}
function logSpend(cat) {
  const amt = padCents();
  if (!amt) return;
  remember();
  const n = addSpend(S, amt, cat), extra = n ? claimDaily(S.spends[S.spends.length - 1].id) : 0;
  save(); logged++; pad$ = '';
  spendScreen(); earned(n + extra);
  const b = cat === 'fees' ? null : bucket(S, cat);
  toast(cat === 'fees' ? `${money(amt)} in Fees${bonusText(extra)}` : `${cat === 'fun' ? 'Fun' : 'Food'}: ${b.now < 0 ? `${money(b.now)}, it will climb back` : `${money(b.now)} left for today`}${bonusText(extra)}`, true);
}
let fromOpen = true;
function spendEnd(keep) {
  if (keep !== 'keep') { hideToast(); undo = null; }
  const p = plan(S);
  if (!fromOpen || !p) { closeOv(); render(); return; }
  if (p.next.p.last === today()) { closeOv(); render(); return; }
  openOv(`<div class="pipbox push" style="width:min(56vw,220px)">${pipArt({ balls: S.balls, mood: 'happy' })}</div>
<section class="card c"><span class="small">Next catch-up</span><h1>${esc(p.next.p.name)}</h1><p>${whenText(p.next.left)}</p></section>
${p.count > 1 ? `<p class="c">${paceText(p)}</p>` : ''}
<div class="push" style="display:grid;gap:14px"><button class="btn" data-a="metOpen" data-v="${p.next.p.id}">We caught up!</button><button class="btn plain" data-a="closeFlow">Not now</button></div>`);
}
const verdictFor = r => !r.effort ? 'Showed up. Promising. Contract renewed.' : r.effort < 6 ? 'Solid delivery. Contract renewed.' : 'Exceeds expectations. Contract renewed.';
function showReview(ym) {
  const r = review(S, ym), who = r.parent === 'mama' ? 'Mama Pip' : 'Papa Pip', him = r.parent === 'mama' ? 'her' : 'him';
  const verdict = verdictFor(r);
  const pipLine = r.best ? `I told ${him}! Did you show ${him} “${esc(r.best.name)}”? Show ${him}!` : r.people ? `See? ${plural(r.people, 'person').replace('persons', 'people')}! That’s real teamwork!` : `You’re still here, and next month is ours!`;
  openOv(`<div><p>${monthName(ym)}</p><h1>Performance review</h1></div>
<div style="display:flex;align-items:flex-end;justify-content:center;gap:4px"><div style="width:52%;max-width:210px">${pipArt({ who: r.parent, label: who })}</div><div style="width:30%;max-width:116px">${pipArt({ balls: S.balls, mood: 'happy', label: 'Pip' })}</div></div>
<section class="card">${r.days ? `<div class="row"><span>Attendance</span><b>${plural(r.days, 'day')}</b></div>` : ''}<div class="row"><span>Tasks delivered</span><b>${r.tasks}${r.epics ? `, with ${plural(r.epics, 'Epic')}` : ''}</b></div><div class="row"><span>Stakeholders engaged</span><b>${r.people}</b></div>${r.weekly ? `<div class="row"><span>Weekly duties</span><b>${r.weekly} completed</b></div>` : ''}<div class="row"><span>Savings retained</span><b>${money(r.saved)}</b></div></section>
<p class="say ${r.parent}">${who}: ${verdict}</p><p class="say pip" style="margin-left:36px">Pip: ${pipLine}</p>
<button class="btn plain sm push" data-a="shareReview" data-v="${ym}">Share this review</button><button class="btn dark" data-a="reviewDone" data-v="${ym}">Start ${monthName(nextMonth(ym))}</button>`);
  if (r.effort > 5) confetti(100);
}

/* ---------- setup with Papa Pip ---------- */
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const framed = (() => { try { return window.top !== window; } catch { return true; } })();
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let step = 0, draft = { fun: 5000, food: 30000, pool: 25000, ball: 50 };
const ASK = [
  ['fun', 'Fun', 'Good. First question. How much for Fun each month, before any plinko?'],
  ['food', 'Food', 'And Food? Please cover proper meals. I am a father.'],
  ['pool', 'Savings pool', 'How much of your savings may plinko pay out each month? It will never go over this.'],
  ['ball', 'Ball value', 'Last number. What is one plinko ball worth?'],
];
const papaSays = t => `<div style="display:flex;align-items:center;gap:12px"><div style="width:112px;flex:none">${pipArt({ who: 'papa', label: 'Papa Pip' })}</div><p class="say papa" style="flex:1">${t}</p></div>`;
function setup() {
  if (step === 0 && iphone && !installed && !framed) return openOv(`<div class="pipbox push" style="width:min(56vw,220px)">${pipArt({ mood: 'happy', label: 'Pip' })}</div><h1 class="c">First, put PIP on your Home Screen</h1>
<section class="card"><p>1. Tap Share in Safari.</p><p>2. Tap Add to Home Screen.</p><p>3. Open PIP from its new icon.</p></section><p class="small c">The Home Screen app keeps its own data, so set up there and not here.</p><button class="link push" data-a="setupHere">Set up here in the browser anyway</button>`);
  if (step === 0 || step === -1) return openOv(`<div class="pipbox push" style="width:min(62vw,240px)">${pipArt({ who: 'papa', label: 'Papa Pip' })}</div><h1 class="c">Plan In Plinko</h1><p class="say papa">Good day. I am Papa Pip. I hear you would like to work with my son. I have a few questions.</p><button class="btn push" data-a="setupNext">I’m ready</button><button class="link" data-a="restore">I have a backup</button>`);
  if (step <= 4) {
    const [k, n, q] = ASK[step - 1];
    openOv(`${papaSays(q)}<form data-f="ask" style="display:contents"><label class="cur">${n}${k === 'ball' ? '' : ', each month'}<input id="ask-in" name="v" inputmode="decimal" autocomplete="off" value="${draft[k] / 100 % 1 ? (draft[k] / 100).toFixed(2) : draft[k] / 100}"></label>
<p class="small" id="askhint">${askHint(k, draft[k])}</p><button class="btn push">Next</button></form><button class="link" data-a="setupBack">Back</button>`);
    return;
  }
  if (step === 5) return openOv(`${papaSays('Is there anyone you would like to see more often? You may skip this.')}
${S.people.length ? `<section class="card">${S.people.map(p => `<div class="row"><span>${esc(p.name)}<br><span class="small">${everyText(p.every)}</span></span><button class="btn plain sm" style="width:auto" data-a="editPerson" data-v="${p.id}">Edit</button></div>`).join('')}</section>` : ''}
<button class="btn plain" data-a="editPerson">Add someone</button><button class="btn push" data-a="setupNext">${S.people.length ? 'Next' : 'Skip for now'}</button><button class="link" data-a="setupBack">Back</button>`);
  if (step === 6) {
    openOv(`${papaSays('Everything looks in order. Sign here, please.')}
<section class="card"><h2>Plan In Plinko contract</h2>${[['Fun', draft.fun, 1], ['Food', draft.food, 1], ['Savings pool', draft.pool, 1], ['Ball value', draft.ball]].map(([a, b, m]) => `<div class="row"><span>${a}</span><b>${whole(b)}${m ? ' a month' : ''}</b></div>`).join('')}
<p>I will give it a go. Pip will cheer for me either way. We can change these terms any time.</p><canvas id="sig" aria-label="Sign here with your finger"></canvas><button class="link" data-a="sigClear">Clear signature</button></section>
<button class="btn push" data-a="sign" id="signBtn" disabled>Sign and meet Pip</button><button class="link" data-a="setupBack">Back</button>`);
    return sigPad();
  }
  openOv(`<h1>Pip is yours</h1><p class="say papa">This is my son. He is small, but he believes in you. Finish your tasks and keep him in balls.</p>
<div style="display:flex;align-items:flex-end;justify-content:center;gap:4px"><div style="width:50%;max-width:206px">${pipArt({ who: 'papa', label: 'Papa Pip' })}</div><div style="width:38%;max-width:150px" class="pipbox">${pipArt({ balls: S.balls, label: 'Pip' })}</div></div>
<p class="say pip" style="margin-left:36px">HI! I live here now! Look, 3 balls! That’s your signing bonus!</p><p class="say papa" style="margin-right:36px">I will be back next month for the review.</p><button class="btn push" data-a="setupDone">Let’s go</button>`);
  confetti(110); snd('big');
}
const askHint = (k, c) => k === 'ball' ? avgText(c || 0) : k === 'pool' ? 'What plinko doesn’t pay out stays saved.' : `That is ${money(Math.round((c || 0) / daysIn(today().slice(0, 7))))} a day. You can change it later.`;
let sigPts = '';
function sigPad() {
  const cv = $('#sig'), g = cv.getContext('2d');
  sigPts = ''; cv.width = cv.clientWidth * 2; cv.height = cv.clientHeight * 2;
  g.scale(2, 2); g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
  let on = false, n = 0;
  const at = e => { const b = cv.getBoundingClientRect(); return [Math.round(e.clientX - b.left), Math.round(e.clientY - b.top)]; };
  cv.onpointerdown = e => { on = true; cv.setPointerCapture(e.pointerId); const [x, y] = at(e); g.beginPath(); g.moveTo(x, y); sigPts += `M${x} ${y}`; };
  cv.onpointermove = e => { if (!on) return; const [x, y] = at(e); g.lineTo(x, y); g.stroke(); sigPts += `L${x} ${y}`; if (++n > 4) $('#signBtn').disabled = false; };
  cv.onpointerup = cv.onpointercancel = () => { on = false; };
}

/* ---------- actions ---------- */
const confirmSheet = (title, text, action, yes, v = '') => openSheet(title, `<p>${text}</p><button class="btn" data-a="${action}" data-v="${v}">${yes}</button><button class="btn plain" data-a="closeSheet">Cancel</button>`);
const A = {
  tab: v => { if (!dropping) go(v); }, closeSheet,
  undo: () => { if (!undo) return; clearPops(); pendingGift = null; S = normalize(JSON.parse(undo)); undo = null; save(); hideToast(); closeSheet(); if ($('#amt')) { logged = Math.max(0, logged - 1); spendScreen(); } render(); toast('Undone'); },
  spend: () => { fromOpen = false; startSpend(); }, key, swipe: logSpend, spendEnd,
  none: () => { remember(); const n = sayNone(S), x = n ? claimDaily() : 0; save(); spendEnd('keep'); earned(n + x); confetti(40); toast(`Thanks for checking in! +${plural(n, 'ball')}${bonusText(x)}`, true); },
  closeFlow: () => { closeOv(); render(); },
  metOpen: v => { remember(); const n = catchUp(S, v), x = n ? claimDaily() : 0; save(); closeOv(); mood = 'star'; render(); earned(n + x); confetti(60); toast(n ? `Lovely! +${plural(n, 'ball')}${bonusText(x)}` : 'Lovely!', true); },
  met: v => { remember(); const n = catchUp(S, v), x = n ? claimDaily() : 0; commit(); snd('good'); confetti(60); toast(n ? `Lovely! +${plural(n, 'ball')}${bonusText(x)}` : 'Lovely! Countdown restarted.', true); },
  delSpend: v => { remember(); removeSpend(S, v); commit(); toast('Deleted', true); },
  step: () => {
    remember();
    const a = S.active, r = doStep(S), x = claimDaily(), it = r.finished ? taskLoot(S, a.tier, a.lucky) : null;
    if (it) pushPop(() => itemSheet(it));
    mood = r.finished ? 'star' : 'happy'; commit(); earned(r.n + x); snd('good');
    if (r.finished) confetti(100);
    if (r.finished) pushPop(() => doneSheet(r.id, r.name));
    toast(`${r.finished ? 'Task done!' : 'Step done!'} +${plural(r.n, 'ball')}${bonusText(x)}`, true);
    setTimeout(() => { if (mood) { mood = ''; const f = $('.pipbox > .art'); if (f && ['home'].includes(tab) && !$('#ov').classList.contains('on')) f.outerHTML = pipArt({ balls: S.balls, label: `Pip with ${plural(S.balls, 'ball')}` }); } }, 2600);
  },
  escapeAsk: () => confirmSheet('Escape this task?', `It costs ${plural(S.set.escape, 'ball')}. The task goes back in the machine and any finished steps are cleared.`, 'escapeGo', `Pay ${plural(S.set.escape, 'ball')}`),
  escapeGo: () => { closeSheet(); if (escapeTask(S)) { commit(); toast('You’re free! The machine is unlocked.'); } },
  crank, skipPull, motion: chooseMotion, odds, showDone: () => { $('#show').className = ''; $('#show').innerHTML = ''; $('#app').inert = false; render(); $('#main').scrollTop = 0; },
  dropTo: v => { dropTo = v; render(); }, drop: v => drop(+v),
  tick, weekEdit: weekSheet, weekRemove: v => { remember(); removeWeekly(S, v); closeSheet(); keepScroll(() => commit()); toast('Taken off the list', true); },
  poke, tuckInfo, openGift: openGiftNow, wear: wearItem, goalEdit: goalSheet, shareGo,
  goalDrop: () => { remember(); dropGoal(S); closeSheet(); if (dropTo === 'goal') dropTo = 'fun'; commit(); toast('Goal cleared', true); },
  goalClaim: () => { const g = claimGoal(S); if (!g) return; closeSheet(); if (dropTo === 'goal') dropTo = 'fun'; mood = 'heart'; commit(); confetti(160); snd('big'); toast(`Enjoy ${g.name}! You earned it.`); },
  shareLucky: () => sharePic(luckyPoster(S.active.name), 'pip-lucky-epic.png'),
  shareReview: v => { const r = review(S, v); sharePic(reviewPoster(r, verdictFor(r)), 'pip-review.png'); },
  quick: quickSheet, quickAdd, keepTask: () => { closeSheet(); toast('Back in the machine it goes'); },
  retireTask: v => { remember(); retire(S, v); closeSheet(); commit(); toast('Taken out of the machine', true); },
  editTask: taskSheet, delTask: v => { S.tasks = S.tasks.filter(t => t.id !== v); closeSheet(); commit(); toast('Task deleted'); },
  editPerson: personSheet, delPerson: v => { S.people = S.people.filter(p => p.id !== v); closeSheet(); commit(); if (S.start) toast('Removed'); else setup(); },
  backup: backupFile,
  copyBackup: async () => { const before = S.backup; S.backup = today(); try { await navigator.clipboard.writeText(JSON.stringify(S)); commit(); toast('Copied. Paste it into Notes to keep it.'); } catch { S.backup = before; toast('Copying is blocked here.'); } },
  restore: () => openSheet('Restore a backup', `<label>Pick your backup file<input type="file" id="rfile" accept=".json,application/json,text/plain"></label><form data-f="restore" style="display:contents"><label>Or paste the backup text<textarea name="t" id="rtext" rows="3"></textarea></label><button class="btn">Check pasted text</button></form>`),
  restoreGo: () => { if (!pending) return; S = pending; pending = null; save(); closeSheet(); closeOv(); go('home'); toast('Welcome back!'); },
  resetAsk: () => confirmSheet('Erase everything?', 'All spends, tasks, people and balls will be gone for good. Save a backup first if you might want them back.', 'resetGo', 'Erase everything'),
  resetGo: () => { S = fresh(); save(); setCalm(); closeSheet(); step = 0; tab = 'home'; render(); setup(); },
  reviewDone: v => { S.reviewed = v; save(); startSpend(); },
  setupHere: () => { step = -1; setup(); }, setupNext: () => { step = step < 1 ? 1 : step + 1; setup(); }, setupBack: () => { step--; if (step < 1) step = -1; setup(); }, sigClear: () => { $('#signBtn').disabled = true; sigPad(); },
  sign: () => {
    S.start = today(); S.sig = sigPts.slice(0, 20000); S.balls += 3; S.set.ball = Math.max(1, draft.ball);
    S.rates = []; setRates(S, { fun: draft.fun, food: draft.food, pool: draft.pool }); save(); step = 7; setup();
    try { navigator.storage?.persist?.(); } catch { /* optional */ }
  },
  setupDone: () => { fromOpen = true; closeOv(); render(); startSpend(); },
};
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return closeSheet();
  const b = e.target.closest('[data-a]');
  if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b);
});
const FORMS = {
  weekly: (f, id) => { const name = f.get('name').trim(); if (!name) return; remember(); saveWeekly(S, id, name, Math.min(7, Math.max(1, +f.get('times') || 1))); closeSheet(); keepScroll(() => commit()); toast(id ? 'Saved' : 'On the list!', true); },
  task: (f, id) => {
    const tier = +f.get('tier'), name = f.get('name').trim(); if (!name) return;
    const t = { id: id || uid(), name, tier, steps: stepsFor(tier, tier ? [f.get('s0'), f.get('s1'), f.get('s2')] : []), repeat: true };
    const i = S.tasks.findIndex(x => x.id === id);
    if (i < 0) S.tasks.push(t); else S.tasks[i] = t;
    closeSheet(); commit(); toast('Task saved');
  },
  person: (f, id) => {
    const name = f.get('name').trim(); if (!name) return;
    const every = Math.min(3650, Math.max(1, parseInt(f.get('every') === 'x' ? f.get('days') : f.get('every'), 10) || 30));
    const last = isDate(f.get('last')) && f.get('last') <= today() ? f.get('last') : '';
    const p = S.people.find(x => x.id === id);
    if (p) Object.assign(p, { name, every, last }); else S.people.push({ id: uid(), name, every, last, added: today() });
    closeSheet(); commit(); if (S.start) toast('Saved'); else setup();
  },
  goal: f => { const name = f.get('name').trim(), amt = cents(f.get('amt')); if (!name) return; if (!amt) return toast('How much does it cost?'); S.goal = { name, amt, saved: S.goal ? S.goal.saved : 0 }; dropTo = goalFull(S) ? 'fun' : 'goal'; closeSheet(); commit(); toast('Goal set. Drop prizes into it!'); if (goalFull(S)) pushPop(goalPop); },
  quick: () => { if ($('#qname').value.trim()) $('#qhint').textContent = 'Now tap a size to drop it in.'; $('#qname').blur(); },
  ask: f => { const k = ASK[step - 1][0], c = cents(f.get('v')); if (c === null || (k === 'ball' && c < 1)) return toast('Papa Pip needs a number.'); draft[k] = k === 'ball' ? Math.min(100000, c) : c; step++; setup(); },
  restore: f => restoreText(f.get('t')),
};
document.addEventListener('submit', e => { e.preventDefault(); FORMS[e.target.dataset.f]?.(new FormData(e.target), e.target.dataset.id); });
document.addEventListener('input', e => { if (e.target.id === 'ask-in') $('#askhint').textContent = askHint(ASK[step - 1][0], cents(e.target.value)); });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.set) changeSetting(t);
  if (t.id === 'ttier') document.querySelectorAll('.stp').forEach((l, i) => { const on = +t.value > 0 && i <= +t.value; l.hidden = !on; l.style.display = on ? '' : 'none'; });
  if (t.id === 'pevery') { const on = t.value === 'x'; $('#pown').hidden = !on; $('#pown').style.display = on ? '' : 'none'; }
  if (t.id === 'rfile' && t.files[0]) restoreText(await t.files[0].text());
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#sheet').classList.contains('on')) return closeSheet();
  if (!$('#amt') || $('#sheet').classList.contains('on')) return;
  if (/^[\d.]$/.test(e.key)) key(e.key); else if (e.key === 'Backspace') key('del');
  else { const d = { ArrowLeft: 'fun', ArrowRight: 'food', ArrowUp: 'fees' }[e.key]; if (d) { e.preventDefault(); logSpend(d); } }
});

/* Coming back after a minute or more counts as opening the app again. */
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!S.start || !hiddenAt || Date.now() - hiddenAt < 60000) return;
  const busy = $('#show').classList.contains('on') || $('#sheet').classList.contains('on') || dropping || ($('#amt') && pad$);
  if (!busy) { fromOpen = true; openFlow(); }
});

S = load();
setCalm();
render();
if (S.start) openFlow(); else setup();
if ('serviceWorker' in navigator && !framed && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('sw.js').catch(() => {});
