/* PIP extras: the pop-up queue, tomorrow's capsule, the album, the goal jar, Pip's reactions and share pictures. */

/* ---------- pop-ups take turns ---------- */
let pops = [], popT = 0;
const pushPop = fn => { pops.push(fn); if (!popT) popT = setTimeout(pump, isCalm() ? 50 : 1000); };
function pump() {
  popT = 0;
  if (!pops.length) return;
  const busy = ['#sheet', '#ov', '#show'].some(q => $(q).classList.contains('on')) || dropping;
  if (!busy) pops.shift()();
  if (pops.length) popT = setTimeout(pump, 350);
}
const clearPops = () => { pops = []; clearTimeout(popT); popT = 0; };

/* ---------- the sealed capsule ---------- */
function giftCard() {
  if (!S.gift) return '';
  const ready = S.gift < today();
  return `<section class="card gift"><span class="mini ${ready ? 'jig' : ''}">${capsuleArt(1)}</span><div><b>${ready ? 'Something’s waiting for you' : 'Pip tucked something away'}</b><br><span class="small">${ready ? 'It opens with your next ball.' : 'It opens with your first ball another day. No rush, it keeps.'}</span></div></section>`;
}
/* The same capsule peeks out beside Pip, so it is the first thing you see. */
const tuckBadge = () => S.gift ? `<button class="tuck ${S.gift < today() ? 'jig' : ''}" data-a="tuckInfo" aria-label="Pip’s sealed capsule">${capsuleArt(1)}</button>` : '';
const tuckInfo = () => toast(S.gift < today() ? 'It opens with your next ball!' : 'Pip’s keeping it shut. It opens with your first ball another day.');
function giftPop(g) {
  openSheet('Pip’s sealed capsule', `<div class="giftcap jig">${capsuleArt(1)}</div><p class="c">He’s been sitting on this since last time.</p><button class="btn" data-a="openGift">Open it</button>`);
  pendingGift = g;
}
let pendingGift = null;
function openGiftNow() {
  const g = pendingGift; pendingGift = null;
  if (!g) return closeSheet();
  boom(.25); hiss(.15, 2400, { vol: .3 }); [0, 2, 4, 5].forEach((n, i) => tone(SCALE[n], .3, { at: i * .07 })); confetti(80);
  if (g.type === 'item') return itemSheet(g.it);
  if (g.type === 'note') return openSheet('A note from Pip, and a ball', `<div class="pipbox" style="width:140px">${pipArt({ mood: 'happy' })}</div><p class="note">${g.text}</p><button class="btn" data-a="closeSheet">Thanks, Pip</button>`);
  openSheet(`Pip Family Files, page ${g.n + 1}`, `<div class="pipbox" style="width:150px">${pipArt({ mood: 'smug' })}</div><p class="say pip gossip">Psst. ${STORY[g.n]}</p><p class="small c">${g.n + 1 < STORY.length ? `Page ${g.n + 1} of ${STORY.length}. It’s kept in your album.` : 'That’s the last page, for now.'}</p><button class="btn" data-a="closeSheet">No way!</button>`);
}

/* ---------- the album ---------- */
const KINDS = [['hat', 'Hats'], ['shell', 'Capsules'], ['face', 'Faces']];
const itemArt = i => pipArt({ balls: i.kind === 'face' ? 0 : 5, wear: { [i.kind]: i.id } });
function itemSheet(it) {
  openSheet('New for your album!', `<div class="pipbox newitem" style="width:170px">${pipArt({ balls: 5, mood: it.kind === 'face' ? '' : 'star', wear: { [it.kind]: it.id } })}</div><p class="upg" style="font-size:28px">${it.name}</p><p class="small c">${Object.keys(S.album).length} of ${unlocked(S).length} collected${it.month ? ` · a ${monthName(`2027-${pad(it.month)}`)} special` : ''}</p><button class="btn" data-a="wear" data-v="${it.id}">Wear it now</button><button class="btn plain" data-a="closeSheet">Keep it in the album</button>`);
  confetti(70); snd('big');
}
function album() {
  const all = unlocked(S), n = Object.keys(S.album).length, m = +today().slice(5, 7), now = all.filter(i => i.month === m);
  const cell = i => S.album[i.id] ? `<button data-a="wear" data-v="${i.id}" aria-pressed="${S.wear[i.kind] === i.id}">${itemArt(i)}<span>${i.name}</span></button>` : `<div class="lost">${itemArt(i)}<span>???</span></div>`;
  return `${back('home', 'Album')}<div class="pipbox" style="width:min(44vw,170px)">${pipArt({ balls: 5, label: 'Pip, dressed up' })}</div>
<div><p class="c" style="margin-bottom:6px">${n} of ${all.length} collected</p><div class="meter"><i style="width:${n / all.length * 100}%"></i></div></div>
<p class="small c">Finished tasks can bring something new, and so can Pip’s sealed capsules. Tap one to wear it.</p>
${now.length ? `<h2>${monthName(today().slice(0, 7))} specials · ${now.filter(i => S.album[i.id]).length} of ${now.length}</h2><div class="album two-up">${now.map(cell).join('')}</div>` : ''}<p class="small c">${all.length < ITEMS.length ? 'Two new specials arrive with each month’s machine. They never leave, so there’s no rush.' : 'You’ve reached every month’s specials.'}</p>
${earnCells(cell)}
${KINDS.map(([k, t]) => { const l = all.filter(i => i.kind === k && !i.earn && !(i.month && i.month === m)); return `<h2>${t} · ${l.filter(i => S.album[i.id]).length} of ${l.length}</h2><div class="album">${l.map(cell).join('')}</div>`; }).join('')}
<h2>Pip Family Files · ${S.story} of ${STORY.length}</h2>
${S.story ? `<section class="card">${STORY.slice(0, S.story).map((t, i) => `<p><b>${i + 1}.</b> ${t}</p>`).join('')}</section>` : ''}${S.story < STORY.length ? `<p class="small c">The next page is in one of Pip’s sealed capsules.</p>` : ''}`;
}
function wearItem(id) {
  const it = ITEMS.find(i => i.id === id);
  if (!it || !S.album[id]) return;
  const off = S.wear[it.kind] === id && tab === 'album' && !$('#sheet').classList.contains('on');
  S.wear[it.kind] = off ? '' : id;
  closeSheet(); const y = $('#main').scrollTop; commit(); $('#main').scrollTop = y; snd('good');
  toast(off ? `${it.name} is back in the album` : `Pip loves it!`);
}

/* ---------- the goal ---------- */
const pct = g => Math.min(100, Math.floor(g.saved / g.amt * 100));
function goalCard() {
  const g = S.goal;
  if (!g) return `<button class="btn plain sm" data-a="goalEdit">Save up for something</button>`;
  return `<section class="card ${goalFull(S) ? 'full-goal' : ''}"><div class="srow"><b>${esc(g.name)}</b><button class="link" style="padding:0 4px;min-height:36px" data-a="goalEdit">Edit</button></div>
<div class="meter goal"><i style="width:${pct(g)}%"></i></div><span class="small">${goalFull(S) ? 'You did it! It’s all there.' : `${money(g.saved)} of ${whole(g.amt)}`}</span>${goalFull(S) ? '<button class="btn sm" data-a="goalClaim">Go and enjoy it</button>' : ''}</section>`;
}
function goalSheet() {
  const g = S.goal;
  openSheet(g ? 'Your goal' : 'Save up for something', `<form data-f="goal" style="display:contents"><label>What do you want?<input name="name" id="gname" maxlength="40" required autocomplete="off" value="${g ? esc(g.name) : ''}" placeholder="Ramen night"></label>
<label class="cur">How much is it?<input name="amt" id="gamt" inputmode="decimal" required autocomplete="off" value="${g ? (g.amt / 100).toFixed(2).replace('.00', '') : ''}" placeholder="30"></label>
<p class="small">Prizes you drop into it stay in its own jar, apart from Fun and Food.</p><button class="btn">Save</button>${g ? `<button type="button" class="link" data-a="goalDrop">Give up this goal${g.saved ? ` and move ${money(g.saved)} to Fun` : ''}</button>` : ''}</form>`);
  $('#sheet').classList.add('high');
}
function goalPop() {
  if (!goalFull(S)) return;
  openSheet('Goal reached!', `<div class="pipbox" style="width:160px">${pipArt({ balls: S.balls, mood: 'star' })}</div><p class="upg" style="font-size:28px">${esc(S.goal.name)}</p><p class="c">${whole(S.goal.amt)}, all earned by you. No need to log this one when you buy it.</p><button class="btn" data-a="goalClaim">Go and enjoy it</button><button class="btn plain" data-a="closeSheet">Not yet</button>`);
  confetti(200); snd('big');
}

/* ---------- poke Pip ---------- */
const POKES = ['Hehe! That tickles.', 'Hello! I was just thinking about balls.', 'Do I look taller today?', 'If you drink water, I feel hydrated. It’s science.', 'I counted the balls. Then I lost count. Happy times.', 'Papa says posture is a deliverable.', 'What’s your favourite capsule? Mine is this one. I live here.',
  'I practised my wave. Watch! …I have no arms out right now.', 'You’re my favourite person. Don’t tell Row 3.', 'Is it kopi time? It feels like kopi time.', 'I tried to do a push-up. The capsule rolled.', 'Someone told me the moon is a big ball. I WANT IT.', 'Boop! I felt that.', 'Mama says you’re doing well. I said “I KNOW”.', 'My leaf grew. Did you notice? You noticed.'];
const RARE = [
  ['flip', 'BACKFLIP! Did you see?! Please say you saw!'], ['slide', 'I call this one “the merger”.'], ['gold', 'I’m… GOLD?! This never happens!'], ['sneeze', 'Ah… ah… ACHOO! Sorry. Balls everywhere.'],
];
let lastPoke = -1;
function poke(v, b) {
  const box = b.closest('.pipbox'), say = $('#say'); if (!box || box.dataset.busy) return;
  const rare = rnd() < .07 && !isCalm();
  if (!rare) {
    let i; do i = Math.floor(rnd() * POKES.length); while (i === lastPoke); lastPoke = i;
    if (say) say.textContent = POKES[i];
    tone(520 + rnd() * 260, .12, { to: 800, type: 'sine', vol: .16 }); box.classList.remove('bonk'); void box.offsetWidth; box.classList.add('bonk'); return;
  }
  const [k, t] = pickOne(RARE);
  if (say) say.textContent = t;
  box.dataset.busy = 1; snd('big'); confetti(60);
  if (k === 'gold') box.querySelector(':scope > .art').outerHTML = pipArt({ balls: S.balls, mood: 'star', shell: 2 });
  if (k === 'sneeze') confetti(120);
  box.classList.add('r-' + k);
  setTimeout(() => { if (box.isConnected) { box.classList.remove('r-' + k); delete box.dataset.busy; if (k === 'gold') render(); } }, k === 'gold' ? 4000 : 1500);
}

/* ---------- share pictures ---------- */
let shareFile = null;
function wrap(t, max) {
  const out = ['']; for (const w of String(t).split(/\s+/)) { if ((out[out.length - 1] + ' ' + w).trim().length > max) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); }
  return out.length > 3 ? [...out.slice(0, 2), out[2].slice(0, max - 1) + '…'] : out;
}
const nest = (art, x, y, w) => art.replace('<svg class="art"', `<svg x="${x}" y="${y}" width="${w}" height="${w * 330 / 360}" overflow="visible"`);
const lines = (t, y, size, max, fill, gap = 1.15) => wrap(t, max).map((l, i) => `<text x="540" y="${y + i * size * gap}" font-size="${size}" fill="${fill}">${esc(l)}</text>`).join('');
function poster(body, bg, ray) {
  const rays = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283, q = .09; return `<path d="M540 520L${540 + Math.cos(a - q) * 1500} ${520 + Math.sin(a - q) * 1500}L${540 + Math.cos(a + q) * 1500} ${520 + Math.sin(a + q) * 1500}Z" fill="${typeof ray === 'function' ? ray(i) : ray}" opacity=".32"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350" text-anchor="middle" font-weight="800" font-family="ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', system-ui, sans-serif"><rect width="1080" height="1350" fill="${bg}"/>${rays}${body}<text x="540" y="1306" font-size="34" fill="#fff" opacity=".85">Plan In Plinko</text></svg>`;
}
function luckyPoster(name) {
  const tilt = ['LUCKY EPIC!'];
  return poster(`<text x="540" y="190" font-size="124" fill="#FFD23F" stroke="${INK}" stroke-width="20" paint-order="stroke" font-weight="900">${tilt[0]}</text><text x="540" y="262" font-size="40" fill="#fff">${tierChances(S).lucky > .005 ? `About 1 pull in ${Math.round(1 / tierChances(S).lucky)}. ` : ""}I am now responsible for:</text>
${nest(pipArt({ mood: 'star', shell: 2 }), 290, 330, 500)}<rect x="90" y="850" width="900" height="330" rx="48" fill="#fff"/>${lines(name, 965 + (3 - wrap(name, 22).length) * 32, 68, 22, INK)}<text x="540" y="1236" font-size="38" fill="#FFD23F">Pip believes in me. No pressure.</text>`, '#1F1747', i => `hsl(${i * 20},95%,62%)`);
}
function reviewPoster(r, verdict) {
  const who = r.parent === 'mama' ? 'Mama Pip' : 'Papa Pip';
  const rows = [['Attendance', plural(r.days, 'day')], ['Tasks delivered', String(r.tasks)], ['Stakeholders engaged', String(r.people)], ...(r.weekly ? [['Weekly duties', `${r.weekly} completed`]] : []), ['Savings retained', 'CLASSIFIED']], h = 36 + rows.length * 76;
  return poster(`<text x="540" y="130" font-size="44" fill="#fff">${monthName(r.ym)}</text><text x="540" y="218" font-size="82" fill="#fff" font-weight="900">Performance Review</text>
${nest(pipArt({ who: r.parent }), 200, 260, 430)}${nest(pipArt({ balls: S.balls, mood: 'happy' }), 640, 400, 250)}<rect x="90" y="${r.weekly ? 670 : 700}" width="900" height="${h}" rx="44" fill="#fff"/>
${rows.map((x, i) => `<text x="140" y="${(r.weekly ? 746 : 776) + i * 76}" font-size="42" fill="${INK}" text-anchor="start">${x[0]}</text><text x="940" y="${(r.weekly ? 746 : 776) + i * 76}" font-size="42" fill="${i === rows.length - 1 ? '#B3261E' : INK}" text-anchor="end">${x[1]}</text>`).join('')}
<rect x="90" y="${r.weekly ? 1112 : 1076}" width="900" height="160" rx="44" fill="#FFD23F"/>${lines(`${who}: “${verdict}”`, r.weekly ? 1176 : 1140, 42, 40, INK)}`, r.parent === 'mama' ? '#9E3569' : '#33459B', '#fff');
}
async function sharePic(svg, name) {
  shareFile = null;
  openSheet('Share it', '<p class="c">Drawing your picture…</p>');
  try {
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; cv.getContext('2d').drawImage(img, 0, 0, 1080, 1350);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    shareFile = new File([blob], name, { type: 'image/png' });
    const can = !framed && navigator.canShare && navigator.canShare({ files: [shareFile] });
    openSheet('Share it', `<img class="pic" alt="Picture to share" src="${cv.toDataURL('image/png')}">${framed ? '<p class="small c">Press and hold the picture to save it. The installed app has a Share button.</p>' : `<button class="btn" data-a="shareGo">${can ? 'Share' : 'Save the picture'}</button>`}`);
  } catch { openSheet('Share it', '<p>The picture did not come out this time. Please try again.</p><button class="btn" data-a="closeSheet">OK</button>'); }
}
async function shareGo() {
  if (!shareFile) return;
  try {
    if (navigator.canShare && navigator.canShare({ files: [shareFile] })) await navigator.share({ files: [shareFile] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(shareFile); a.download = shareFile.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
  } catch (e) { if (e.name !== 'AbortError') toast('Sharing did not work. Press and hold the picture instead.'); }
}
