/* PIP core: every rule of the app, with no screen code. All money is in cents. */
const TIERS = ['Common', 'Rare', 'Epic'];
const ODDS = [60, 30, 10];
const MULT = [10, 5, 2, 1, 0.5, 1, 2, 5, 10];
const SLOT_ODDS = [1, 8, 28, 56, 70, 56, 28, 8, 1].map(n => n / 256);
const AVG_MULT = MULT.reduce((a, m, i) => a + m * SLOT_ODDS[i], 0);

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const uid = () => Date.now().toString(36) + Math.floor(rnd() * 1e6).toString(36);

/* ---------- dates: local, as YYYY-MM-DD ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const utc = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const daysIn = ym => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
const nextMonth = ym => { const y = +ym.slice(0, 4), m = +ym.slice(5, 7); return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`; };
const prevMonth = ym => { const y = +ym.slice(0, 4), m = +ym.slice(5, 7); return m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`; };
const isDate = s => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);

/* ---------- starter tasks ---------- */
const STARTERS = [
  ...['Drink a glass of water', 'Make your bed', 'Stretch for 5 minutes', 'Clear one drawer', 'Wipe down your desk',
    'Delete 20 old photos', 'Unsubscribe from 3 mailing lists', 'Send someone a thank-you message',
    'Write down 3 good things from today', 'Get 5 minutes of fresh air'].map(n => [0, n, []]),
  [1, 'Take a 20-minute walk', ['10 minutes walked', '10 more minutes walked']],
  [1, 'Read 10 pages of a book', ['5 pages read', '5 more pages read']],
  [1, 'Cook a simple meal', ['Dish picked, ingredients ready', 'Meal cooked']],
  [1, 'Phone a family member', ['Time agreed by message', 'Call made']],
  [1, 'Clean the bathroom sink and mirror', ['Mirror wiped', 'Sink scrubbed']],
  [1, 'Donate 5 pieces of clothing', ['5 pieces picked and bagged', 'Bag dropped off']],
  [1, 'Plan meals for the next 3 days', ['Meals written down', 'Shopping list made']],
  [2, 'Deep clean one room', ['Floor and surfaces cleared', 'Everything dusted and wiped', 'Floor vacuumed and mopped']],
  [2, 'Explore a neighbourhood on foot', ['Area and route picked', '30 minutes walked there', 'One new spot tried']],
  [2, 'Spend an hour on a hobby or skill', ['20 minutes done', '40 minutes done', '60 minutes done']],
];
const stepsFor = (tier, steps) => Array.from({ length: tier + 1 }, (_, i) =>
  (steps && steps[i] && String(steps[i]).trim()) || (tier === 0 ? 'Done' : `Part ${i + 1} of ${tier + 1}`));

/* ---------- things to collect ---------- */
const ITEMS = [
  ['party', 'hat', 'Party hat'], ['beanie', 'hat', 'Cosy beanie'], ['crown', 'hat', 'Tiny crown'], ['chef', 'hat', 'Chef hat'], ['tophat', 'hat', 'Papa’s old top hat'], ['flowers', 'hat', 'Flower crown'],
  ['wizard', 'hat', 'Wizard hat'], ['phones', 'hat', 'Big headphones'], ['propeller', 'hat', 'Propeller cap'], ['grad', 'hat', 'Graduation cap'], ['durian', 'hat', 'Durian helmet'], ['kopi', 'hat', 'Kopi cup'],
  ['berry', 'shell', 'Strawberry'], ['night', 'shell', 'Midnight'], ['melon', 'shell', 'Watermelon'], ['bean', 'shell', 'Kopi bean'], ['ocean', 'shell', 'Ocean'], ['tile', 'shell', 'Shophouse tile'], ['lava', 'shell', 'Lava lamp'], ['galaxy', 'shell', 'Galaxy'],
  ['wink', 'face', 'Wink'], ['smug', 'face', 'Smug'], ['heart', 'face', 'Heart eyes'], ['shades', 'face', 'Too cool'], ['wow', 'face', 'Gasp'], ['tongue', 'face', 'Cheeky'],
].map(([id, kind, name]) => ({ id, kind, name, month: 0 }));
/* Two specials arrive with each month's machine. Once they have arrived they stay findable for good. */
[['Firework crown', 'Fresh Start'], ['Heart boppers', 'Sweetheart'], ['Little umbrella', 'Monsoon'], ['Flowerpot', 'Garden'], ['Joystick', 'Arcade'], ['Straw sun hat', 'Beach Day'],
  ['Hawker wok', 'Hawker Night'], ['Lion mane', 'Lion City'], ['Mooncake', 'Mooncake capsule'], ['Pumpkin', 'Spooky'], ['Tiny UFO', 'Outer Space'], ['Gingerbread house', 'Gingerbread']]
  .forEach(([h, c], i) => ITEMS.push({ id: `m${i + 1}hat`, kind: 'hat', name: h, month: i + 1 }, { id: `m${i + 1}shell`, kind: 'shell', name: c, month: i + 1 }));
/* Two skins that luck can never bring: they are earned on the weekly list. */
ITEMS.push({ id: 'office', kind: 'shell', name: 'Office Pip', month: 0, earn: 'week' }, { id: 'employee', kind: 'shell', name: 'Employee of the Month', month: 0, earn: 'month' });
const LOOT = [0.15, 0.25, 0.5], LOOT_SURE = 8;
const NOTES = [
  'You are doing better than you think. Signed, a capsule.', 'I drew you. I ran out of paper at the hair.', 'Good luck number: all of them.', 'If you find a spare sock, it’s mine. I don’t have feet for it. Long story.', 'Today’s forecast: 100% chance of you.',
  'I tried to write a poem. Ball. Ball. Ball. The end.', 'Secret handshake: tap me twice. That’s it.', 'Mama says rest counts as progress.', 'You’re allowed to do it badly. That still counts.', 'I saved you the last kaya toast. Then I ate it. I saved you the plate.',
  'Papa smiled today. We’ve logged it.', 'Something small and nice will happen. I’m the small and nice thing.', 'Do the easy bit first. Then look: you’ve started.', 'I counted your good days. I need more leaves.', 'Drink some water. The leaf insists.',
  'Someone is glad you exist. It’s me. Also others.', 'Uncle Gogo says: when in doubt, spin.', 'A list with one thing on it is still a list.', 'I’d pick you for my team. We’d lose. It would be great.', 'Your future self says thanks. They also want snacks.',
  'Grandma Pip says to call somebody. She didn’t say who. She looked at the phone.', 'Tiny steps are my only steps. Look how far I’ve rolled.', 'You can start again at any time of day. I checked.', 'This note is good for one deep breath. Go on.', 'I hid this so well that I forgot about it too.',
  'Plan for today: be a bit kind, then a bit silly.', 'If today is a Common, that’s fine. Commons are most of the machine.', 'I believe in you a normal amount, which is loads.', 'Fun fact: capsules can’t frown. The glass is too tight.', 'Whatever you finished last, well done on that one.',
];
const STORY = [
  'Papa keeps a spreadsheet of everyone he trusts. You’re on it! Row 4.',
  'That serious moustache? Mama says it grew the day he sold his first stapler.',
  'Papa used to work inside a claw machine. He does not talk about the claw.',
  'I found an old photo. Papa, NO moustache, dancing. There’s a trophy in the corner.',
  'I asked about the trophy. Papa said “quarterly results” and left the room.',
  'I asked Mama. She laughed for eleven minutes. She knows something.',
  'There’s a locked drawer in Papa’s desk. It hums. In tune.',
  'Mama met Papa at a machine by the sea. He was the last capsule. She had one coin.',
  'The capsule was stuck, so Mama kicked it. Papa calls this “the merger”.',
  'I looked inside the drawer. One shiny shoe. ONE.',
  'Grandma Pip sent a letter. It just says: “Does he still do the spin?”',
  'WHAT SPIN.',
  'Papa caught me practising spins. He said my posture was “below target”. Then he fixed it. Perfectly.',
  'I cleaned the trophy. It says ARCADE DISCO CHAMPIONS. Two names. One is scratched off.',
  'Mama’s pearls aren’t pearls. They’re plinko balls. Winning ones.',
  'I can read the scratched name now. It’s Gogo. Nobody will tell me who Gogo is.',
  'A capsule came in the post with no sender. Inside: the other shoe.',
  'Papa held both shoes for a long time. Then he took off his tie. He NEVER takes off his tie.',
  'Gogo is Papa’s brother. I HAVE AN UNCLE!',
  'They stopped talking over a move called the Double Plink. Each one says he invented it.',
  'I wrote to Uncle Gogo. I signed it “Management”.',
  'Uncle Gogo is visiting! Papa has cleaned the house four times. He calls it “an audit”.',
  'They didn’t say a word. Then the music came on, and they did the Double Plink. It takes two people. It always took two.',
  'There’s a new photo on Papa’s desk with everyone in it. He left a space at the end. He says it’s for you.',
  'Uncle Gogo stayed. He said “one night”. He brought eleven suitcases.',
  'Ten suitcases are full of glitter. He won’t say what’s in the last one. It’s ticking.',
  'Papa made Uncle Gogo a house rota. Uncle Gogo filled in every box with “disco”.',
  'Uncle Gogo puts kaya on EVERYTHING. Papa called it “a hostile takeover of toast”. Then he had four slices.',
  'I asked Uncle Gogo why he left. He went quiet. Then he taught me to moonwalk, which is not an answer.',
  'Mama says some people dance when they’re sad. I think she means both of them.',
  'The ticking suitcase opened! It’s a clock shaped like an arcade. The hands stopped at 9:15.',
  '9:15 was closing time on the last night. The arcade by the sea shut for good, and Papa and Gogo blamed each other.',
  'Grandma Pip wrote again. “It was nobody’s fault. The sea got in. I told them so at the time. Nobody listens to a grandma in a capsule.”',
  'We took the bus to see it. The old sign is still up. Only three letters still light: P, I and P.',
  'Papa pressed his nose against the window for nine minutes. He said he was “assessing the site”.',
  'There’s one machine left inside. It’s the one Mama kicked! You can still see the dent.',
  'Uncle Gogo knew a secret way in. Papa knew who to ask for the key. They argued. We used the key. Gogo still climbed through the window.',
  'It smells of salt and popcorn in there. Papa found his old name tag. It says PAPS. I will never recover.',
  'We swept for three weekends. Papa made a chart. Gogo made a playlist. Mama made everyone stop for lunch.',
  'The clock works again! One tiny part was missing. Papa had been wearing it as a tie clip this whole time.',
  'Grandma Pip arrived. She is VERY small and VERY in charge. She fixed the wiring with a spoon.',
  'Papa wrote a forty-page plan for the grand opening. Page one says “Invite everyone”. The other pages are blank. He says that’s the plan.',
  'I’m doing a solo. A SOLO! I’ve practised the spin 212 times. I’ve fallen over 209 times.',
  'It’s tonight. I can’t feel my leaf.',
  'I fell over. In front of everybody. It went very quiet. Then Papa fell over too. On purpose. Then Gogo. Then the whole room.',
  'They’re calling it the Triple Plonk. It’s the biggest dance by the sea. I INVENTED IT.',
  'The arcade is open on weekends now. We only fixed the three letters that already worked. It’s called PIP.',
  'There’s a coin on top of the machine by the door, for whoever turns up next. Mama says that’s how every good story starts.',
];
/* A fixed roll for a moment in this save, so Undo and doing it again gives the same surprise. */
function luck(s, key) {
  let h = 2166136261;
  for (const c of `${s.seed}|${key}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/* Everything that can be found so far: the regulars, plus specials for each month since this person started. */
function unlocked(s, d = today()) {
  const got = new Set([0]), last = d.slice(0, 7);
  for (let ym = (s.start || d).slice(0, 7), i = 0; ym <= last && i < 12; ym = nextMonth(ym), i++) got.add(+ym.slice(5));
  return ITEMS.filter(i => got.has(i.month) || s.album[i.id]);
}
const missing = (s, d = today()) => unlocked(s, d).filter(i => !s.album[i.id] && !i.earn);
function award(s, key, d) {
  let m = missing(s, d);
  if (!m.length) return null;
  const now = m.filter(i => i.month === +d.slice(5, 7)); /* this month's specials get a head start */
  if (now.length && luck(s, key + 'special') < 0.4) m = now;
  const it = m[Math.floor(luck(s, key + 'which') * m.length)];
  s.album[it.id] = d;
  return it;
}
/* A finished task may bring something new for the album. Never a duplicate, and never more than LOOT_SURE - 1 misses in a row. */
function taskLoot(s, tier, lucky, d = today()) {
  if (!missing(s, d).length || (tier === 0 && quickToday(s, d) > s.set.quick)) return null;
  s.lootMiss++;
  if (!lucky && s.lootMiss < LOOT_SURE && luck(s, 'loot' + s.done.length) >= LOOT[tier]) return null;
  s.lootMiss = 0;
  return award(s, 'loot' + s.done.length, d);
}
/* The sealed capsule: opened by the first ball of a later day, then Pip tucks away the next one. */
function openGift(s, d = today()) {
  const ready = s.gift && s.gift < d;
  if (s.gift && !ready) return null;
  s.gift = d;
  if (!ready) return null;
  const x = luck(s, 'gift' + d);
  if (s.story < STORY.length && (x < 0.34 || !s.story)) return { type: 'story', n: s.story++ };
  if (x >= 0.34 && x < 0.44) { const it = award(s, 'gift' + d, d); if (it) return { type: 'item', it }; }
  /* a pocket note and a ball: runs through all of them before any repeats */
  s.balls++;
  return { type: 'note', text: NOTES[(s.notes++ * 7 + Math.floor(luck(s, 'notes') * NOTES.length)) % NOTES.length] };
}

/* ---------- a goal to save for ---------- */
/* Prizes dropped into the goal are kept in its jar, apart from Fun and Food. */
const goalFull = s => !!s.goal && s.goal.saved >= s.goal.amt;
function giveBack(s, amt, d) { if (amt > 0) s.prizes.push({ d, cat: 'fun', amt, free: true }); }
function claimGoal(s, d = today()) {
  if (!goalFull(s)) return null;
  const g = s.goal;
  giveBack(s, g.saved - g.amt, d);
  s.goals.push({ d, name: g.name, amt: g.amt });
  s.goal = null;
  return g;
}
function dropGoal(s, d = today()) { if (s.goal) giveBack(s, s.goal.saved, d); s.goal = null; }

/* ---------- state ---------- */
const DEFAULT_SET = {
  ball: 50, stepBalls: 3, catchBalls: 9, spendCap: 9, escape: 3, pity: 10, upg: 10, lucky: 1, streak: 4, quick: 5, weekPay: 3, sound: true, parent: 'turns', motion: '',
};
const LIMITS = {
  ball: [1, 100000], stepBalls: [1, 99], catchBalls: [0, 99], spendCap: [0, 99], escape: [0, 99],
  pity: [1, 100], upg: [0, 100], lucky: [0, 99], streak: [0, 20], quick: [0, 99], weekPay: [0, 99],
};
function fresh() {
  return {
    v: 1, start: null, sig: '', set: { ...DEFAULT_SET }, rates: [],
    spends: [], prizes: [], balls: 0, spendBalls: { d: '', n: 0 },
    tasks: STARTERS.map((t, i) => ({ id: 's' + i, name: t[1], tier: t[0], steps: stepsFor(t[0], t[2]), repeat: true })),
    active: null, pityCount: 0, lastTask: '', done: [],
    people: [], meets: [], reviewed: '', backup: '', shown: {},
    seed: uid(), album: {}, wear: { hat: '', shell: '', face: '' }, lootMiss: 0, gift: '', story: 0, notes: 0, none: '', goal: null, goals: [],
    weekly: [], ticks: [], week: '', weeks: [],
  };
}

/* Accepts anything (an old save, a backup file) and returns a safe, complete state, or null. */
function normalize(x) {
  if (!x || typeof x !== 'object' || x.v !== 1 || !Array.isArray(x.tasks) || !Array.isArray(x.spends)) return null;
  const s = fresh();
  const int = (n, lo, hi, d) => Number.isFinite(+n) && n !== null && n !== '' ? Math.min(hi, Math.max(lo, Math.round(+n))) : d;
  const str = (t, max = 120) => String(t ?? '').slice(0, max);
  const id = t => str(t, 40).replace(/[^\w-]/g, '') || uid();
  const arr = a => Array.isArray(a) ? a.filter(o => o && typeof o === 'object') : [];
  const cat = c => ['fun', 'food', 'fees'].includes(c);
  s.start = isDate(x.start) ? x.start : null;
  s.sig = /^[ML\d. -]*$/.test(x.sig || '') ? str(x.sig, 20000) : '';
  for (const k in LIMITS) s.set[k] = int(x.set?.[k], ...LIMITS[k], DEFAULT_SET[k]);
  s.set.sound = x.set?.sound !== false;
  s.set.parent = ['turns', 'mama', 'papa'].includes(x.set?.parent) ? x.set.parent : 'turns';
  s.set.motion = ['full', 'calm'].includes(x.set?.motion) ? x.set.motion : '';
  s.rates = arr(x.rates).filter(r => isDate(r.d)).map(r => ({ d: r.d, fun: int(r.fun, 0, 1e9, 0), food: int(r.food, 0, 1e9, 0), pool: int(r.pool, 0, 1e9, 0) }));
  s.rates.sort((a, b) => a.d < b.d ? -1 : 1);
  s.spends = arr(x.spends).filter(o => isDate(o.d) && cat(o.cat)).map(o => ({ id: id(o.id), d: o.d, cat: o.cat, amt: int(o.amt, 0, 1e9, 0), ball: !!o.ball }));
  s.prizes = arr(x.prizes).filter(o => isDate(o.d) && (cat(o.cat) || o.cat === 'goal')).map(o => ({ d: o.d, cat: o.cat, amt: int(o.amt, 0, 1e9, 0), ...(o.free ? { free: true } : {}) }));
  s.balls = int(x.balls, 0, 1e6, 0);
  s.spendBalls = { d: isDate(x.spendBalls?.d) ? x.spendBalls.d : '', n: int(x.spendBalls?.n, 0, 999, 0) };
  s.tasks = arr(x.tasks).filter(t => str(t.name).trim()).map(t => {
    const tier = int(t.tier, 0, 2, 0);
    return { id: id(t.id), name: str(t.name), tier, steps: stepsFor(tier, arr2(t.steps)), repeat: t.repeat !== false };
  });
  if (x.active && typeof x.active === 'object') {
    const a = x.active, tier = int(a.tier, 0, 2, 0);
    s.active = { id: id(a.id), name: str(a.name), tier, steps: stepsFor(tier, arr2(a.steps)), done: int(a.done, 0, tier, 0), lucky: !!a.lucky, repeat: a.repeat !== false };
  }
  s.pityCount = int(x.pityCount, 0, 1000, 0);
  s.lastTask = str(x.lastTask, 40);
  s.done = arr(x.done).filter(o => isDate(o.d)).map(o => ({ d: o.d, name: str(o.name), tier: int(o.tier, 0, 2, 0), lucky: !!o.lucky }));
  s.people = arr(x.people).filter(p => str(p.name).trim()).map(p => ({
    id: id(p.id), name: str(p.name, 60), every: int(p.every, 1, 3650, 30), last: isDate(p.last) ? p.last : '', added: isDate(p.added) ? p.added : today(),
  }));
  s.meets = arr(x.meets).filter(o => isDate(o.d)).map(o => ({ pid: id(o.pid), name: str(o.name, 60), d: o.d }));
  s.reviewed = /^\d{4}-\d{2}$/.test(x.reviewed || '') ? x.reviewed : '';
  s.backup = isDate(x.backup) ? x.backup : '';
  for (const [ym, o] of Object.entries(x.shown && typeof x.shown === 'object' ? x.shown : {})) if (/^\d{4}-\d{2}$/.test(ym) && (isDate(o?.last) || o?.last === ym + '-00')) {
    s.shown[ym] = { n: int(o.n, 1, 31, 1), last: o.last, log: {} };
    for (const [day, v] of Object.entries(o.log && typeof o.log === 'object' ? o.log : {})) if (/^\d\d$/.test(day) && Array.isArray(v)) s.shown[ym].log[day] = [int(v[0], 0, 99, 0), str(v[1], 40).replace(/[^\w-]/g, '')];
  }
  s.seed = str(x.seed, 40).replace(/[^\w-]/g, '') || s.seed;
  for (const i of ITEMS) if (isDate(x.album?.[i.id])) s.album[i.id] = x.album[i.id];
  for (const k of ['hat', 'shell', 'face']) if (ITEMS.some(i => i.kind === k && i.id === x.wear?.[k] && s.album[i.id])) s.wear[k] = x.wear[k];
  s.lootMiss = int(x.lootMiss, 0, 99, 0);
  s.gift = isDate(x.gift) ? x.gift : '';
  s.notes = int(x.notes, 0, 1e6, 0);
  s.none = isDate(x.none) ? x.none : '';
  s.story = int(x.story, 0, STORY.length, 0);
  if (x.goal && typeof x.goal === 'object' && str(x.goal.name).trim()) s.goal = { name: str(x.goal.name, 40), amt: int(x.goal.amt, 1, 1e9, 100), saved: int(x.goal.saved, 0, 1e9, 0) };
  s.goals = arr(x.goals).filter(o => isDate(o.d)).map(o => ({ d: o.d, name: str(o.name, 40), amt: int(o.amt, 0, 1e9, 0) }));
  const days = a => (Array.isArray(a) ? a : []).filter(isDate);
  s.weekly = arr(x.weekly).filter(t => str(t.name).trim()).map(t => ({ id: id(t.id), name: str(t.name, 60), times: int(t.times, 1, 7, 1), added: isDate(t.added) ? t.added : today(), ...(t.gone ? { gone: true } : {}), ...(t.min ? { min: int(t.min, 1, 7, 1) } : {}) }));
  s.ticks = arr(x.ticks).filter(t => isDate(t.d) && s.weekly.some(w => w.id === t.id)).map(t => ({ id: id(t.id), d: t.d, paid: int(t.paid, 0, 99, 0) }));
  s.week = isDate(x.week) ? x.week : '';
  s.weeks = arr(x.weeks).filter(w => isDate(w.w)).map(w => ({ w: w.w, full: !!w.full, rows: arr(w.rows).map(r => ({ id: id(r.id), name: str(r.name, 60), times: int(r.times, 1, 7, 1), days: days(r.days) })) }));
  if (s.start && !s.rates.length) return null;
  return s;
}
const arr2 = a => Array.isArray(a) ? a.map(v => String(v ?? '').slice(0, 120)) : [];

/* ---------- monthly streak ---------- */
/* Each day of the month with a ball counts. The first ball of the day brings a bonus: +1 in the first
   7 days, +2 in the next 7, and so on up to the limit. A missed day adds nothing but never resets it. */
const streakLevel = (s, day) => Math.min(s.set.streak, Math.floor((Math.max(1, day) - 1) / 7) + 1);
function streakInfo(s, d = today()) {
  const m = s.shown[d.slice(0, 7)], n = m ? m.n : 0, claimed = !!m && m.last === d;
  const day = claimed ? n : n + 1, level = streakLevel(s, day);
  return { n, claimed, level, inWeek: Math.min(7, n - (Math.ceil(Math.max(1, day) / 7) - 1) * 7), next: level < s.set.streak ? Math.ceil(day / 7) * 7 - n : 0 };
}
/* Call when a ball has been earned. Returns the bonus and whether it just went up. */
function dailyBonus(s, d = today(), src = '') {
  const ym = d.slice(0, 7), m = s.shown[ym], entry = m && m.log && m.log[d.slice(8)];
  if (entry && !src) entry[1] = ''; /* earned by more than a spend, so it stays whatever is deleted */
  if (m && m.last >= d) return { bonus: 0, up: false, first: false };
  const n = (m ? m.n : 0) + 1, bonus = streakLevel(s, n);
  s.shown[ym] = { n, last: d, log: { ...(m ? m.log : {}), [d.slice(8)]: [bonus, src] } };
  s.balls += bonus;
  return { bonus, up: n > 1 && bonus > streakLevel(s, n - 1), day: n, first: true };
}

/* If `src` was the only thing that made a day count, the day and its bonus go too. */
function dropDay(s, d, src) {
  const ym = d.slice(0, 7), m = s.shown[ym], day = d.slice(8), e = m && m.log && m.log[day];
  if (!e || e[1] !== src) return;
  const spend = s.spends.find(x => x.d === d && x.ball), tick = s.ticks.find(x => x.d === d && x.paid);
  if (spend || tick) { e[1] = spend ? spend.id : 'w-' + tick.id; return; }
  s.balls = Math.max(0, s.balls - e[0]);
  delete m.log[day];
  if (--m.n < 1) delete s.shown[ym];
  else if (m.last === d) { const left = Object.keys(m.log).sort().pop(); m.last = `${ym}-${left || '00'}`; }
}

/* ---------- the weekly list ---------- */
/* weekly: the list. ticks: this week's ticks, at most one per task per day. weeks: finished weeks, kept for looking back. */
const addDays = (d, n) => new Date(utc(d) + n * 864e5).toISOString().slice(0, 10);
const mondayOf = d => addDays(d, -((new Date(utc(d)).getUTCDay() + 6) % 7));
const tickDays = (s, id) => s.ticks.filter(t => t.id === id).map(t => t.d).sort();
const weekList = s => s.weekly.filter(t => !t.gone);
function weekCount(s) {
  const l = weekList(s);
  return { boxes: l.reduce((a, t) => a + t.times, 0), done: l.reduce((a, t) => a + Math.min(t.times, tickDays(s, t.id).length), 0) };
}
/* A full week: 3 boxes or more, all ticked. Removing or shrinking something that was there on Monday does not make a week full. */
function weekFull(s) {
  const l = weekList(s);
  return l.reduce((a, t) => a + t.times, 0) >= 3
    && l.every(t => tickDays(s, t.id).length >= Math.max(t.times, t.min || 0))
    && s.weekly.every(t => !t.gone || t.added >= s.week || tickDays(s, t.id).length >= Math.max(t.times, t.min || 0));
}
/* On a new Monday, store the finished week and clear the ticks. Weeks when the app stayed shut are stored as empty. */
function rollWeek(s, d = today()) {
  const now = mondayOf(d);
  if (!s.week) { s.week = now; return true; }
  if (now <= s.week) return false;
  for (let w = s.week, i = 0; w < now && i < 60; w = addDays(w, 7), i++) {
    const rows = s.weekly.filter(t => !t.gone || tickDays(s, t.id).length).map(t => ({ id: t.id, name: t.name, times: t.times, days: tickDays(s, t.id) }));
    if (rows.length) s.weeks.push({ w, full: weekFull(s), rows });
    s.ticks = [];
    s.weekly = weekList(s).map(({ min, ...t }) => t);
  }
  s.weeks = s.weeks.slice(-120);
  s.week = now;
  return true;
}
/* The run of four: weeks that start on the first four Mondays of a month, all full. */
function weekRun(s) {
  const ym = s.week.slice(0, 7);
  let m = mondayOf(`${ym}-07`);
  const marks = [0, 1, 2, 3].map(i => {
    const w = addDays(m, i * 7);
    if (w > s.week) return '';
    if (w === s.week) return weekFull(s) ? 'full' : 'now';
    return s.weeks.some(x => x.w === w && x.full) ? 'full' : 'miss';
  });
  const nm = nextMonth(ym);
  return { ym, marks, full: marks.filter(x => x === 'full').length, won: marks.every(x => x === 'full'), open: !marks.includes('miss') && !marks.every(x => x === 'full'), next: mondayOf(`${nm}-07`) };
}
const fullWeeks = s => s.weeks.filter(w => w.full).length + (weekFull(s) ? 1 : 0);
/* Ticks or unticks one day. The first tick for today pays; ticks for earlier days only keep the record right. */
function toggleTick(s, id, d, now = today()) {
  rollWeek(s, now);
  if (!s.weekly.some(t => t.id === id && !t.gone) || d < s.week || d > now) return null;
  const i = s.ticks.findIndex(t => t.id === id && t.d === d), was = weekFull(s);
  if (i >= 0) {
    const [t] = s.ticks.splice(i, 1);
    let back = 0;
    if (t.paid) {
      const other = s.ticks.find(x => x.d === d);
      if (other) other.paid = t.paid; else { back = t.paid; s.balls = Math.max(0, s.balls - t.paid); }
      dropDay(s, d, 'w-' + id);
    }
    if (was && !weekFull(s)) for (const [k, only] of [['office', !s.weeks.some(w => w.full)], ['employee', true]]) if (only && s.album[k] >= s.week) { delete s.album[k]; if (s.wear.shell === k) s.wear.shell = ''; }
    return { on: false, back };
  }
  const pay = d === now && !s.ticks.some(t => t.d === d && t.paid) ? s.set.weekPay : 0;
  s.ticks.push({ id, d, paid: pay });
  s.balls += pay;
  const full = !was && weekFull(s), won = [];
  if (full && !s.album.office) { s.album.office = now; won.push('office'); }
  if (full && weekRun(s).won && !s.album.employee) { s.album.employee = now; won.push('employee'); }
  return { on: true, pay, full, won };
}
function saveWeekly(s, id, name, times, now = today()) {
  const t = s.weekly.find(x => x.id === id);
  if (!t) { s.weekly.push({ id: uid(), name, times, added: now }); return; }
  if (times < t.times && t.added < s.week) t.min = Math.max(t.min || 0, t.times);
  t.name = name; t.times = times;
}
const removeWeekly = (s, id) => { const t = s.weekly.find(x => x.id === id); if (t) t.gone = true; };
function lastDone(s, id) {
  let last = tickDays(s, id).pop() || '';
  for (let i = s.weeks.length - 1; i >= 0 && !last; i--) { const r = s.weeks[i].rows.find(x => x.id === id); if (r && r.days.length) last = r.days[r.days.length - 1]; }
  return last;
}
const weeklyInMonth = (s, ym) => [...s.weeks.flatMap(w => w.rows.flatMap(r => r.days)), ...s.ticks.map(t => t.d)].filter(d => d.startsWith(ym)).length;

/* ---------- budget ---------- */
function rateAt(s, d) {
  let r = s.rates[0] || { fun: 0, food: 0, pool: 0 };
  for (const x of s.rates) if (x.d <= d) r = x;
  return r;
}
function setRates(s, change, d = today()) {
  const now = { ...rateAt(s, d), ...change, d };
  s.rates = s.rates.filter(r => r.d !== d);
  s.rates.push(now);
  s.rates.sort((a, b) => a.d < b.d ? -1 : 1);
}
/* What Fun or Food holds today. Leftovers do not enter a new month (they count as saved); overspending does. */
function bucket(s, cat, d = today()) {
  const saved = {};
  let bal = 0;
  if (!s.start || s.start > d) return { now: 0, saved, share: 0 };
  const last = d.slice(0, 7);
  const sum = (list, ym) => list.reduce((a, o) => a + (o.cat === cat && o.d.startsWith(ym) && o.d <= d ? o.amt : 0), 0);
  for (let ym = s.start.slice(0, 7); ym <= last; ym = nextMonth(ym)) {
    const n = daysIn(ym);
    const from = ym === s.start.slice(0, 7) ? +s.start.slice(8) : 1;
    const to = ym === last ? +d.slice(8) : n;
    for (let i = from; i <= to; i++) bal += rateAt(s, `${ym}-${pad(i)}`)[cat] / n;
    bal += sum(s.prizes, ym) - sum(s.spends, ym);
    if (ym !== last) { saved[ym] = Math.max(0, bal); bal = Math.min(0, bal); }
  }
  return { now: Math.round(bal), saved, share: rateAt(s, d)[cat] / daysIn(last) };
}
const monthSum = (list, ym, cat) => list.reduce((a, o) => a + ((!cat || o.cat === cat) && o.d.startsWith(ym) ? o.amt : 0), 0);
function poolLeft(s, d = today()) {
  return Math.max(0, rateAt(s, d).pool - monthSum(s.prizes.filter(o => !o.free), d.slice(0, 7)));
}
/* "Spent nothing today": one ball a day, only while nothing has been logged. */
const canSayNone = (s, d = today()) => s.spendBalls.d !== d && s.set.spendCap > 0;
function sayNone(s, d = today()) {
  if (!canSayNone(s, d)) return 0;
  s.spendBalls = { d, n: 1 }; s.none = d; s.balls++;
  return 1;
}
/* Adds a spend; returns how many balls it earned. */
function addSpend(s, amt, cat, d = today()) {
  if (s.spendBalls.d !== d) s.spendBalls = { d, n: 0 };
  const swap = s.none === d; /* the day already has its "nothing" ball, so the first spend takes its place */
  if (swap) s.none = '';
  const ball = !swap && s.spendBalls.n < s.set.spendCap;
  if (ball) { s.spendBalls.n++; s.balls++; }
  s.spends.push({ id: uid(), d, cat, amt, ball });
  return ball ? 1 : 0;
}
function removeSpend(s, id) {
  const o = s.spends.find(x => x.id === id);
  if (!o) return;
  s.spends = s.spends.filter(x => x !== o);
  if (o.ball) s.balls = Math.max(0, s.balls - 1);
  dropDay(s, o.d, o.id);
}

/* ---------- gacha ---------- */
function tierChances(s) {
  const has = [0, 1, 2].map(t => s.tasks.some(x => x.tier === t));
  const total = ODDS.reduce((a, o, i) => a + (has[i] ? o : 0), 0);
  const before = ODDS.map((o, i) => has[i] && total ? o / total : 0);
  const u = has[2] ? s.set.upg / 100 : 0;
  return { has, before, after: [before[0] * (1 - u), before[1] * (1 - u), before[2]], lucky: (before[0] + before[1]) * u };
}
const pityLeft = s => Math.max(1, s.set.pity - s.pityCount);
/* Pulls a task and makes it active. `from` is the colour the capsule starts with. */
function pull(s, r = rnd) {
  if (s.active || !s.tasks.length) return null;
  const { has, before } = tierChances(s);
  let tier = 0, lucky = false;
  if (has[2] && pityLeft(s) === 1) tier = 2;
  else {
    let x = r();
    for (tier = 0; tier < 2 && (x >= before[tier]); tier++) x -= before[tier];
    while (!has[tier]) tier = (tier + 2) % 3;
  }
  const from = tier;
  if (tier < 2 && has[2] && r() * 100 < s.set.upg) { tier = 2; lucky = true; }
  let choices = s.tasks.filter(t => t.tier === tier);
  if (choices.length > 1) choices = choices.filter(t => t.id !== s.lastTask);
  const t = choices[Math.floor(r() * choices.length)];
  s.pityCount = tier === 2 ? 0 : s.pityCount + 1;
  s.lastTask = t.id;
  s.active = { id: t.id, name: t.name, tier, steps: [...t.steps], done: 0, lucky, repeat: t.repeat };
  return { from, tier, lucky };
}
/* Quick tasks pay in full a few times a day, then 1 ball each until tomorrow. */
const quickToday = (s, d = today()) => s.done.reduce((n, o) => n + (o.tier === 0 && o.d === d ? 1 : 0), 0);
const quickSpent = (s, d = today()) => quickToday(s, d) >= s.set.quick;
const perStep = (s, a, d = today()) => a.tier === 0 && quickSpent(s, d) ? Math.min(1, s.set.stepBalls) : s.set.stepBalls + (a.lucky ? s.set.lucky : 0);
function doStep(s, d = today()) {
  const a = s.active, n = perStep(s, a, d);
  s.balls += n;
  a.done++;
  const finished = a.done >= a.steps.length;
  if (finished) {
    s.done.push({ d, name: a.name, tier: a.tier, lucky: a.lucky });
    s.active = null;
  }
  return { n, finished, id: a.id, name: a.name };
}
/* Takes a task out of the machine for good. */
const retire = (s, id) => { s.tasks = s.tasks.filter(t => t.id !== id); };
function escapeTask(s) {
  if (!s.active || s.balls < s.set.escape) return false;
  s.balls -= s.set.escape;
  s.active = null;
  return true;
}

/* ---------- plinko ---------- */
/* Drops one ball. The result is decided here; the animation only follows it. */
function dropBall(s, cat, d = today(), r = rnd) {
  const left = poolLeft(s, d);
  if (s.balls < 1 || left < 1 || (cat === 'goal' && (!s.goal || goalFull(s)))) return null;
  const path = Array.from({ length: 8 }, () => r() < 0.5 ? 0 : 1);
  const slot = path.reduce((a, b) => a + b, 0);
  const amt = Math.min(left, Math.max(1, Math.round(s.set.ball * MULT[slot])));
  s.balls--;
  s.prizes.push({ d, cat, amt });
  if (cat === 'goal') s.goal.saved += amt;
  return { path, slot, amt };
}

/* ---------- people ---------- */
const daysLeft = (p, d = today()) => p.every - daysBetween(p.last || p.added, d);
/* The pace that fits everyone in: the tightest "days left / people due by then". */
function plan(s, d = today()) {
  const list = s.people.map(p => ({ p, left: daysLeft(p, d) })).sort((a, b) => a.left - b.left);
  if (!list.length) return null;
  let best = null;
  list.forEach((x, i) => {
    const pace = Math.max(0, x.left) / (i + 1);
    if (!best || pace <= best.pace) best = { pace, count: i + 1, within: Math.max(0, x.left) };
  });
  return { list, next: list[0], ...best, every: Math.max(1, Math.floor(best.pace)) };
}
function catchUp(s, id, d = today()) {
  const p = s.people.find(x => x.id === id);
  if (!p) return 0;
  const paid = !p.last || daysBetween(p.last, d) * 2 >= p.every;
  p.last = d;
  s.meets.push({ pid: p.id, name: p.name, d });
  const n = paid ? s.set.catchBalls : 0;
  s.balls += n;
  return n;
}

/* ---------- monthly review ---------- */
function reviewDue(s, d = today()) {
  if (!s.start) return null;
  const last = prevMonth(d.slice(0, 7));
  return last >= s.start.slice(0, 7) && s.reviewed < last ? last : null;
}
function review(s, ym) {
  const end = `${ym}-${pad(daysIn(ym))}`, after = `${nextMonth(ym)}-01`;
  const tasks = s.done.filter(o => o.d.startsWith(ym));
  const meets = s.meets.filter(o => o.d.startsWith(ym));
  const saved = Math.round(poolLeft(s, end) + (bucket(s, 'fun', after).saved[ym] || 0) + (bucket(s, 'food', after).saved[ym] || 0));
  const best = [...tasks].sort((a, b) => (b.tier + (b.lucky ? 1 : 0)) - (a.tier + (a.lucky ? 1 : 0)))[0];
  const parent = s.set.parent === 'turns' ? (+ym.slice(5) % 2 ? 'papa' : 'mama') : s.set.parent;
  return { ym, tasks: tasks.length, epics: tasks.filter(t => t.tier === 2).length, people: new Set(meets.map(m => m.pid)).size, saved, best, parent, days: s.shown[ym] ? s.shown[ym].n : 0, weekly: weeklyInMonth(s, ym), effort: tasks.length + meets.length + Math.round(weeklyInMonth(s, ym) / 3) };
}

if (typeof module !== 'undefined') module.exports = { mondayOf, addDays, rollWeek, weekCount, weekFull, weekRun, fullWeeks, toggleTick, saveWeekly, removeWeekly, lastDone, weeklyInMonth, NOTES, STORY_COUNT: STORY.length, unlocked, sayNone, canSayNone, quickSpent, ITEMS, STORY, luck, taskLoot, openGift, claimGoal, dropGoal, goalFull, missing, TIERS, MULT, AVG_MULT, SLOT_ODDS, fresh, normalize, bucket, poolLeft, addSpend, removeSpend, setRates, rateAt, tierChances, pityLeft, pull, doStep, retire, streakInfo, dailyBonus, escapeTask, dropBall, plan, catchUp, daysLeft, reviewDue, review, daysBetween, daysIn, nextMonth, prevMonth, stepsFor, perStep };
