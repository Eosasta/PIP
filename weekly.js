/* PIP weekly list: what you want to do every week, which days you did it, and the weeks before. */
const DAYNAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dayName = d => DAYNAMES[daysBetween(mondayOf(d), d)];
const agoText = d => { if (!d) return 'Not done yet'; const n = daysBetween(d, today()); return `Last done ${n < 1 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`}`; };
const paidToday = () => S.ticks.some(t => t.d === today() && t.paid);

function weekCard() {
  const c = weekCount(S);
  if (!weekList(S).length) return `<button class="btn plain sm" data-a="tab" data-v="weekly">Start a weekly list</button>`;
  return `<button class="card money week" data-a="tab" data-v="weekly"><span class="srow"><b>This week: ${c.done} of ${c.boxes}</b>${S.set.weekPay && !paidToday() && !weekFull(S) ? `<span class="lvl">+${S.set.weekPay}</span>` : ''}</span><span class="meter"><i style="width:${c.boxes ? c.done / c.boxes * 100 : 0}%"></i></span></button>`;
}
function runCard() {
  const r = weekRun(S), m = monthName(r.ym), gold = !!S.album.employee;
  const marks = `<div class="run" role="img" aria-label="${r.full} of 4 full weeks">${r.marks.map(x => `<i class="${x}">${x === 'full' ? icon('tick', 4) : ''}</i>`).join('')}</div>`;
  const again = `The next run starts on Monday ${niceDate(r.next)}.`;
  const text = r.won ? `Four full weeks! ${again}` : r.open ? `${r.full} of 4 full weeks from the start of ${m}${gold ? '.' : ', for the gold capsule.'}` : again;
  return `<section class="card"><div class="srow"><b>${r.won ? `${m}: done!` : r.open ? `${m}’s run` : 'Four-week run'}</b><span class="small">${plural(fullWeeks(S), 'full week')} so far</span></div>${r.open || r.won ? marks : ''}<span class="small">${text}</span></section>`;
}
function weekly() {
  const list = weekList(S), c = weekCount(S), now = today();
  const head = back('home', 'Weekly list');
  if (!list.length) return `${head}<div class="pipbox" style="width:min(50vw,190px)">${pipArt({ balls: S.balls, mood: 'happy' })}</div><p class="say pip c">What do you want to do every week? Laundry? Gym? Calling Mama?</p><button class="btn" data-a="weekEdit">Add the first one</button>${pastWeeks()}`;
  const pay = !S.set.weekPay ? '' : paidToday() ? `Today’s ${plural(S.set.weekPay, 'ball')} earned. Extra ticks still count!` : `Your first tick today pays ${plural(S.set.weekPay, 'ball')}.`;
  return `${head}
<section class="card"><div class="weektop"><div class="pipbox" style="width:92px;margin:0">${pipArt({ balls: S.balls, mood: weekFull(S) ? 'star' : 'happy' })}</div><div style="flex:1"><h2>${c.done} of ${c.boxes} this week</h2><div class="meter" style="margin:7px 0"><i style="width:${c.done / c.boxes * 100}%"></i></div><span class="small">${weekFull(S) ? 'A full week! Papa is speechless.' : pay}</span></div></div></section>
${list.map(t => {
    const days = tickDays(S, t.id), ok = days.length >= t.times;
    return `<section class="card wk ${ok ? 'okd' : ''}"><div class="srow"><div style="flex:1"><h2>${esc(t.name)}</h2><span class="small">${t.times > 1 || days.length > 1 ? `${days.length} of ${t.times} · ` : ''}${agoText(lastDone(S, t.id))}</span></div><button class="link" data-a="weekEdit" data-v="${t.id}" aria-label="Edit ${esc(t.name)}">Edit</button></div>
<div class="strip">${DAYNAMES.map((n, i) => { const d = addDays(S.week, i), on = days.includes(d); return `<button data-a="tick" data-v="${t.id}|${d}" aria-pressed="${on}" ${d > now ? 'disabled' : ''} class="${d === now ? 'now' : ''}" aria-label="${esc(t.name)}, ${n}"><span>${n[0]}</span><i>${on ? icon('tick', 4) : ''}</i></button>`; }).join('')}</div></section>`;
  }).join('')}
<button class="btn plain" data-a="weekEdit">Add to the list</button>
${runCard()}
${pastWeeks()}
<p class="small c">The ticks clear every Monday and the list stays. Tap an earlier day if you forgot to tick it.</p>`;
}
/* The last four weeks side by side, then every week with its days. */
function pastWeeks() {
  if (!S.weeks.length) return '';
  const w4 = S.weeks.slice(-4), names = new Map();
  weekList(S).forEach(t => names.set(t.id, t.name));
  [...w4].reverse().forEach(w => w.rows.forEach(r => { if (!names.has(r.id)) names.set(r.id, r.name); }));
  return `<h2>Past weeks</h2><section class="card"><table class="past"><tr><th></th>${w4.map(w => `<th>${niceDate(w.w)}</th>`).join('')}</tr>${[...names].map(([id, n]) => `<tr><td>${esc(n)}</td>${w4.map(w => { const r = w.rows.find(x => x.id === id); return `<td class="${r && r.days.length >= r.times ? 'yes' : ''}">${r ? r.days.length : '–'}</td>`; }).join('')}</tr>`).join('')}</table>
<details><summary>Every week, day by day</summary>${[...S.weeks].reverse().map(w => `<p><b>Week of ${niceDate(w.w)}${w.full ? ' · full week' : ''}</b><br>${w.rows.map(r => `${esc(r.name)}: ${r.days.map(dayName).join(', ') || 'none'}`).join('<br>')}</p>`).join('')}</details></section>`;
}

function weekSheet(id) {
  const t = S.weekly.find(x => x.id === id) || { id: '', name: '', times: 1 };
  openSheet(id ? 'Edit' : 'Add to your week', `<form data-f="weekly" data-id="${t.id}" style="display:contents"><label>What is it?<input name="name" id="wname" maxlength="60" required autocomplete="off" enterkeyhint="done" value="${esc(t.name)}" placeholder="Laundry"></label>
<fieldset class="times"><legend>How many days a week?</legend>${[1, 2, 3, 4, 5, 6, 7].map(n => `<label><input type="radio" name="times" value="${n}" ${n === t.times ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
<button class="btn">Save</button>${id ? `<button type="button" class="link" data-a="weekRemove" data-v="${t.id}">Take it off the list</button>` : ''}</form>`);
  $('#sheet').classList.add('high');
  if (!id) $('#wname').focus();
}
const keepScroll = fn => { const y = $('#main').scrollTop; fn(); $('#main').scrollTop = y; };
function tick(v) {
  const [id, d] = v.split('|');
  remember();
  const r = toggleTick(S, id, d);
  if (!r) { undo = null; undoFresh = false; return render(); }
  const x = r.on && r.pay ? claimDaily('w-' + id) : 0;
  keepScroll(() => commit());
  if (!r.on) return toast(r.back ? `Unticked. ${plural(r.back, 'ball')} went back.` : 'Unticked', true);
  snd('good'); earned((r.pay || 0) + x);
  toast(r.pay ? `Ticked! +${plural(r.pay, 'ball')}${bonusText(x)}` : d === today() ? 'Ticked! Nice one.' : `Ticked for ${dayName(d)}`, true);
  if (r.full) { confetti(120); r.won.forEach(k => pushPop(() => earnedSheet(k))); if (!r.won.length) pushPop(() => { if (weekFull(S)) openSheet('A full week!', `<div class="pipbox" style="width:150px">${pipArt({ balls: S.balls, mood: 'star' })}</div><p class="c">Everything on the list, done. That’s ${plural(fullWeeks(S), 'full week')} so far.</p><button class="btn" data-a="closeSheet">Woohoo!</button>`); }); }
}
/* Papa Pip hands these over in person. */
function earnedSheet(k) {
  if (!S.album[k]) return;
  const it = ITEMS.find(i => i.id === k), gold = k === 'employee';
  openSheet(gold ? 'Employee of the Month' : 'Your first full week!', `<div style="display:flex;align-items:flex-end;justify-content:center;gap:4px"><div style="width:44%;max-width:170px">${pipArt({ who: 'papa', label: 'Papa Pip' })}</div><div style="width:44%;max-width:170px">${pipArt({ balls: 5, mood: 'star', wear: { shell: k }, label: it.name })}</div></div>
<p class="say papa">${gold ? 'Four full weeks. From the very first Monday. I am not crying. It is dusty in here.' : 'A full week. Every item. My son has asked to dress like me. I have had something in my eye since.'}</p><button class="btn" data-a="wear" data-v="${k}">Wear ${it.name}</button><button class="btn plain" data-a="closeSheet">Keep it in the album</button>`);
  confetti(gold ? 260 : 150); snd('big');
}
/* How the two earned skins look in the album, before and after. */
function earnCells(cell) {
  const r = weekRun(S);
  const how = { office: 'Tick off a full week on your weekly list', employee: `Four full weeks in a row from the first Monday of a month${r.open ? `. ${r.full} of 4 so far` : ''}` };
  const l = ITEMS.filter(i => i.earn);
  return `<h2>Earned, never found · ${l.filter(i => S.album[i.id]).length} of ${l.length}</h2><div class="album two-up">${l.map(i => S.album[i.id] ? cell(i) : `<div class="lost earn">${itemArt(i)}<span><b>${i.name}</b><br>${how[i.id]}</span></div>`).join('')}</div>`;
}
