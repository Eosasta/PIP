/* PIP art: Pip, his parents, capsules and the machine, all drawn as SVG. */
const INK = '#2A2350', SKIN = '#FFF1CF';
const BALLS = ['#FF7A59', '#FFD23F', '#6FB7FF', '#B58CFF'];
const SHELL = {
  teal: ['#17B3A3', '#0E8F84', '#A8E8DF', '#7FE0D4'], papa: ['#4A5FC1', '#33459B', '#C5CEF5', '#8E9FEA'], mama: ['#C94F8C', '#9E3569', '#F7C9DF', '#EE9CC4'],
  berry: ['#FF6B8B', '#D93A5F', '#FFD0DA', '#FFB3C3'], night: ['#34408F', '#222B69', '#B9C2F2', '#6D7ACB'], melon: ['#58C06A', '#2F8A43', '#CDEFD2', '#A5E3AF'], bean: ['#9A6A48', '#6E472D', '#E3CDBB', '#C79A79'], ocean: ['#45AEE0', '#2180B5', '#C5E9FA', '#9AD8F5'], tile: ['#F29BB8', '#D06488', '#FBDCE6', '#FBC7D7'], lava: ['#F0603A', '#B93A1B', '#FFD2C2', '#FFA688'], galaxy: ['#6A48C4', '#4A2E96', '#D9CBFA', '#A78DEB'],
  0: ['#4C9BFF', '#2B6FD6', '#BBD9FF', '#A9CEFF'], 1: ['#A56BF2', '#7A3FD0', '#DCC4FF', '#CFADFF'], 2: ['#FFC42E', '#E09A00', '#FFE9A8', '#FFE48F'],
};
const el = (x, y, rx, ry, f, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${extra}/>`;
const flat = 'stroke="none"';
const stroke = (d, w = 5, c = '') => `<path d="${d}" fill="none" stroke-width="${w}" ${c ? `stroke="${c}"` : ''}/>`;
const STAR = 'M0-24l8 16 18 3-13 12 3 18-16-9-16 9 3-18-13-12 18-3Z';
const sproutArt = (x, y, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0C-4-16-20-20-28-14C-24 0-12 4 0 0C4-16 20-20 28-14C24 0 12 4 0 0Z" fill="#5CC46B" stroke-width="5"/>`;

function ballPile(n, stage) {
  const ex = [1, 1, 60, 62][stage], ey = [1, 1, 44, 37][stage];
  let out = '', left = n;
  for (let r = 0; r < 9 && left > 0; r++) {
    const y = 175 - 20.4 * r;
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
      const x = 180 + 23.6 * k + (r % 2 ? 11.8 : 0);
      if (left < 1 || Math.hypot(x - 180, Math.min(0, y - 170)) > 102) continue;
      if (((x - 180) / ex) ** 2 + ((y - 116) / ey) ** 2 < 1) continue;
      out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11.6" fill="${BALLS[(((k * 3 + r * 2) % 4) + 4) % 4]}" stroke-width="4"/>`;
      left--;
    }
  }
  return out;
}

/* Hats sit on top of the capsule; (0,0) is the top of the glass. */
const spikes = (n, a, b, from = Math.PI, to = 2 * Math.PI) => Array.from({ length: n * 2 + 1 }, (_, i) => { const t = from + (to - from) * i / (n * 2), q = i % 2 ? b : a; return `${i ? 'L' : 'M'}${(Math.cos(t) * q).toFixed(1)} ${(Math.sin(t) * q + 10).toFixed(1)}`; }).join('');
const flower = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${[0, 1, 2, 3, 4].map(i => `<circle cx="${(Math.cos(i * 1.257 - 1.57) * 10).toFixed(1)}" cy="${(Math.sin(i * 1.257 - 1.57) * 10).toFixed(1)}" r="8" fill="${c}" stroke-width="4"/>`).join('')}<circle r="6" fill="#FFD23F" stroke-width="3"/></g>`;
const HATS = {
  party: `<path d="M-36 8L0-68L36 8Q0 20-36 8Z" fill="#FF7A59"/>${stroke('M-24-14L12-40M-31 6L25-14', 6, '#FFD23F')}<circle cy="-70" r="11" fill="#FFD23F"/>`,
  beanie: `<path d="M-52 10Q-54-46 0-46Q54-46 52 10Z" fill="#6FB7FF"/>${stroke('M-22-36V0M0-42V0M22-36V0', 5, '#3F86D0')}<rect x="-60" y="-2" width="120" height="22" rx="11" fill="#fff"/><circle cy="-52" r="14" fill="#fff"/>`,
  crown: `<path d="M-48 10L-56-42L-27-17L0-56L27-17L56-42L48 10Q0 24-48 10Z" fill="#FFD23F"/><circle cx="0" cy="-2" r="7" fill="#FF7A59" stroke-width="4"/><circle cx="-25" cy="1" r="5" fill="#6FB7FF" stroke-width="4"/><circle cx="25" cy="1" r="5" fill="#6FB7FF" stroke-width="4"/>`,
  chef: `<path d="M-38 10V-12C-72-18-64-62-30-54C-20-82 24-82 32-54C66-62 72-18 38-12V10Q0 22-38 10Z" fill="#fff"/>${stroke('M-38-8Q0 4 38-8', 5)}`,
  tophat: `<path d="M-36 6V-66Q0-74 36-66V6Z" fill="#33459B"/><path d="M-36-14Q0-6 36-14V6H-36Z" fill="#E8574A"/><ellipse cy="8" rx="64" ry="11" fill="#33459B"/>`,
  flowers: flower(-56, 20, '#FF9FBD') + flower(-30, 4, '#B58CFF') + flower(30, 4, '#6FB7FF') + flower(56, 20, '#FF9FBD') + flower(0, -3, '#FF7A59', 1.25),
  wizard: `<path d="M-34 6Q-16-52 26-88Q14-40 36 6Z" fill="#8A5BE0"/><path transform="translate(2 -24) scale(.42)" d="${STAR}" fill="#FFD23F"/><ellipse cy="8" rx="66" ry="12" fill="#8A5BE0"/>`,
  phones: `${stroke('M-116 78A122 122 0 0 1 116 78', 24)}${stroke('M-116 78A122 122 0 0 1 116 78', 13, '#FF7A59')}<rect x="-138" y="70" width="34" height="62" rx="16" fill="#FFD23F"/><rect x="104" y="70" width="34" height="62" rx="16" fill="#FFD23F"/>`,
  propeller: `<path d="M-50 10Q-52-38 0-38Q52-38 50 10Q0 22-50 10Z" fill="#FFD23F"/><path d="M-18 15Q-22-36 0-38Q22-36 18 15Q0 18-18 15Z" fill="#E8574A"/>${stroke('M0-38V-54', 6)}<g class="prop"><ellipse cx="-25" cy="-57" rx="25" ry="8" fill="#6FB7FF"/><ellipse cx="25" cy="-57" rx="25" ry="8" fill="#6FB7FF"/></g>`,
  grad: `<path d="M-36-18V8Q0 22 36 8V-18Z" fill="#4A5FC1"/><path d="M0-52L70-26L0 0L-70-26Z" fill="#33459B"/>${stroke('M0-26L48-14V10', 5, '#FFD23F')}<circle cx="48" cy="14" r="7" fill="#FFD23F" stroke-width="4"/>`,
  durian: `<path d="${spikes(9, 54, 74)}Q0 26-54 10Z" fill="#A9C64A"/>${stroke('M-24-14l6-9l6 9M12-14l6-9l6 9M-6-34l6-9l6 9M-40 4l5-8l5 8M30 4l5-8l5 8', 5, '#6F8A22')}<path d="M-6-62V-80H8V-62Z" fill="#8A5838"/>`,
  kopi: `<ellipse cy="8" rx="56" ry="10" fill="#fff"/><path d="M34-34C62-38 62-2 28-6" fill="none"/><path d="M-36-44H36L27 6Q0 12-27 6Z" fill="#fff"/><ellipse cy="-44" rx="36" ry="9" fill="#8A5838"/>${stroke('M-29-16H29', 6, '#17B3A3')}${stroke('M-10-60Q-18-70-10-80M10-60Q2-70 10-80', 5, '#fff')}`,
};
const SPOT = [[96, 222], [112, 250], [140, 274], [220, 274], [248, 250], [264, 222], [136, 228], [224, 228]];
const PATTERN = {
  berry: SPOT.map(p => el(p[0], p[1], 4, 6, '#FFE27A', flat)).join(''), night: SPOT.map((p, i) => `<path transform="translate(${p[0]} ${p[1]}) scale(${i % 2 ? .22 : .32})" d="${STAR}" fill="#FFF3B0" ${flat}/>`).join(''),
  melon: stroke('M100 214Q104 252 128 276M136 214Q134 262 156 290M224 214Q226 262 204 290M260 214Q256 252 232 276', 7, '#2F8A43'), bean: SPOT.map((p, i) => `<g transform="translate(${p[0]} ${p[1]}) rotate(${i * 40})">${el(0, 0, 8, 6, '#5E3A22', flat)}${stroke('M-6 0H6', 2, '#C79A79')}</g>`).join(''),
  ocean: stroke('M84 228q12-12 24 0t24 0M228 228q12-12 24 0t24 0M104 258q11-11 22 0t22 0M212 258q11-11 22 0t22 0', 6, '#fff'), tile: SPOT.map((p, i) => `<path transform="translate(${p[0]} ${p[1]})" d="M0-10L10 0L0 10L-10 0Z" fill="${i % 2 ? '#17B3A3' : '#fff'}" stroke-width="3"/>`).join(''),
  lava: SPOT.map((p, i) => el(p[0], p[1], 6 + i % 3 * 3, 8 + i % 2 * 4, '#FFD23F', flat)).join(''), galaxy: stroke('M80 236Q180 296 282 226', 5, '#FF7AB0') + stroke('M86 246Q180 304 276 238', 5, '#6FD0FF') + SPOT.slice(0, 6).map((p, i) => el(p[0], p[1] - 6, 2 + i % 2 * 2, 2 + i % 2 * 2, '#fff', flat)).join(''),
};
/* Months of the year: each has its own machine. */
const SYM = {
  heart: 'M0 22C-30 2-26-20-10-20C-3-20 0-14 0-12C0-14 3-20 10-20C26-20 30 2 0 22Z', drop: 'M0-24C10-8 17 0 17 9A17 17 0 0 1-17 9C-17 0-10-8 0-24Z', flower: 'M0-24A10 10 0 0 1 10-10A10 10 0 0 1 22 2A10 10 0 0 1 10 16A10 10 0 0 1-10 16A10 10 0 0 1-22 2A10 10 0 0 1-10-10A10 10 0 0 1 0-24Z',
  gem: 'M0-24L20 0L0 24L-20 0Z', flame: 'M0-26C4-12 20-6 16 10A16 16 0 0 1-16 10C-18 0-8-4-8-12C-2-10 0-16 0-26Z', moon: 'M8-22A23 23 0 1 0 20 12A19 19 0 0 1 8-22Z', ghost: 'M-18 22V-4A18 18 0 0 1 18-4V22L9 14L0 22L-9 14Z', planet: 'M-15 0A15 15 0 1 0 15 0A15 15 0 1 0-15 0ZM-27 9L27-9', gift: 'M-20-6H20V20H-20ZM-24-16H24V-6H-24ZM0-16V20', star: STAR,
  sun: Array.from({ length: 24 }, (_, i) => `${i ? 'L' : 'M'}${(Math.cos(i * .2618) * (i % 2 ? 15 : 25)).toFixed(1)} ${(Math.sin(i * .2618) * (i % 2 ? 15 : 25)).toFixed(1)}`).join('') + 'Z',
};
const THEMES = [
  ['Fresh Start', '#E8574A', '#B93425', '#FFD23F', 'sun'], ['Sweetheart', '#F58AAE', '#D05C84', '#FF5E7E', 'heart'], ['Monsoon', '#5C86C9', '#3D62A0', '#8FD3FF', 'drop'], ['Garden', '#62B96B', '#3F8E4A', '#FF9FBD', 'flower'],
  ['Arcade', '#8A5BE0', '#6238B5', '#43E0C8', 'gem'], ['Beach Day', '#35B6C6', '#1C8A99', '#FFD23F', 'sun'], ['Hawker Night', '#D9702E', '#A84E15', '#FFC42E', 'flame'], ['Lion City', '#E23B3B', '#FFFFFF', '#FFFFFF', 'star'],
  ['Mooncake', '#B9803F', '#8A5A24', '#FFE48F', 'moon'], ['Spooky', '#4B3B7A', '#F28A2E', '#FFFFFF', 'ghost'], ['Outer Space', '#33459B', '#22306F', '#FFD23F', 'planet'], ['Gingerbread', '#B06A3B', '#FFFFFF', '#E8574A', 'gift'],
].map(([name, body, trim, accent, sym]) => ({ name, body, trim, accent, sym }));
/* Monthly specials: a hat drawn for each month, and a capsule in that month's machine colours. */
Object.assign(HATS, {
  m1hat: `${stroke('M0 0V-30M-26 4L-40-26M26 4L40-26M-48 14L-70-6M48 14L70-6', 6, '#FFD23F')}${[[0, -48, '#FF7A59'], [-46, -40, '#6FB7FF'], [46, -40, '#B58CFF'], [-80, -14, '#FFD23F'], [80, -14, '#FF9FBD']].map(p => `<path transform="translate(${p[0]} ${p[1]}) scale(.72)" d="${SYM.sun}" fill="${p[2]}" stroke-width="6"/>`).join('')}<path d="M-54 14Q0-18 54 14L48 26Q0-4-48 26Z" fill="#E8574A"/>`,
  m2hat: `${stroke('M-54 16Q0-16 54 16', 11)}${stroke('M-54 16Q0-16 54 16', 3, '#fff')}${stroke('M-26 0Q-30-26-40-36M26 0Q30-26 40-36', 5)}<path transform="translate(-44 -52) rotate(-14)" d="${SYM.heart}" fill="#FF5E7E"/><path transform="translate(44 -52) rotate(14)" d="${SYM.heart}" fill="#FF5E7E"/>`,
  m3hat: `${stroke('M0 6V-52', 8)}<path d="M-76-24Q-70-84 0-86Q70-84 76-24Q60-36 50-22Q36-38 25-22Q12-38 0-22Q-12-38-25-22Q-36-38-50-22Q-60-36-76-24Z" fill="#FFD23F"/>${stroke('M-25-22Q-22-64 0-86Q22-64 25-22', 4)}<circle cy="-90" r="6" fill="#5C86C9"/>`,
  m4hat: `${stroke('M0-34V-58', 7, '#3F8E4A')}${flower(0, -74, '#FF9FBD', 1.3)}<path d="M4-46Q26-62 34-48Q22-34 4-42Z" fill="#62B96B" stroke-width="4"/><path d="M-32-24H32L24 12Q0 20-24 12Z" fill="#D9702E"/><rect x="-40" y="-38" width="80" height="18" rx="6" fill="#E98B4B"/>`,
  m5hat: `<path d="M-48 14Q-44-14 0-14Q44-14 48 14Q0 26-48 14Z" fill="#8A5BE0"/>${stroke('M0-14V-46', 11)}${stroke('M0-16V-46', 4, '#fff')}<circle cy="-58" r="19" fill="#E8574A"/><circle cx="-6" cy="-64" r="5" fill="#fff" stroke="none"/><circle cx="-28" cy="4" r="6" fill="#43E0C8" stroke-width="4"/><circle cx="28" cy="4" r="6" fill="#FFD23F" stroke-width="4"/>`,
  m6hat: `<ellipse cy="8" rx="88" ry="17" fill="#F3CF7A"/><path d="M-42 4Q-44-48 0-48Q44-48 42 4Q0 16-42 4Z" fill="#F8DE9A"/><path d="M-43-10Q0 4 43-10L42 4Q0 16-42 4Z" fill="#35B6C6"/>${flower(28, -4, '#FF7A59', .8)}`,
  m7hat: `${stroke('M54-8L100-20', 13)}${stroke('M56-8L98-19', 4, '#D9702E')}<path d="M-64-20Q-58 24 0 24Q58 24 64-20Z" fill="#4B4668"/><ellipse cy="-20" rx="64" ry="13" fill="#6E6890"/>${stroke('M-36-26q8-12 16 0t16 0t16 0t16 0', 6, '#FFC42E')}<circle cx="-14" cy="-32" r="7" fill="#FF7A59" stroke-width="4"/><circle cx="18" cy="-31" r="6" fill="#62B96B" stroke-width="4"/>${stroke('M-20-52q-8-9 0-18M14-54q-8-9 0-18', 5, '#fff')}`,
  m8hat: `<path d="${Array.from({ length: 23 }, (_, i) => { const t = Math.PI * (1.04 + i / 22 * .92), q = i % 2 ? 122 : 148; return `${i ? 'L' : 'M'}${(Math.cos(t) * q).toFixed(1)} ${(112 + Math.sin(t) * q).toFixed(1)}`; }).join('')}L100 76A108 108 0 0 0-100 76Z" fill="#F28A2E"/><circle cx="-58" cy="-6" r="17" fill="#FFC42E"/><circle cx="58" cy="-6" r="17" fill="#FFC42E"/><circle cx="-58" cy="-6" r="7" fill="#F28A2E" stroke="none"/><circle cx="58" cy="-6" r="7" fill="#F28A2E" stroke="none"/>`,
  m9hat: `<path d="M-58-14V6Q-58 24 0 24Q58 24 58 6V-14Z" fill="#B9803F"/>${stroke('M-36 2V17M-12 6V21M12 6V21M36 2V17', 5, '#8A5A24')}<ellipse cy="-14" rx="58" ry="17" fill="#E0AC62"/><path transform="translate(0 -15) scale(.95 .42)" d="${SYM.flower}" fill="#FFE48F"/>`,
  m10hat: `<ellipse cx="-30" cy="-16" rx="28" ry="32" fill="#F28A2E"/><ellipse cx="30" cy="-16" rx="28" ry="32" fill="#F28A2E"/><ellipse cy="-15" rx="27" ry="35" fill="#FFA64D"/><path d="M-5-48Q-2-66 12-68L16-58Q6-56 7-48Z" fill="#62B96B"/><path d="M-26-18l9-12l9 12ZM8-18l9-12l9 12ZM-22-4H22Q0 20-22-4Z" fill="${INK}" stroke-width="3"/>`,
  m11hat: `<path d="M-32-30A32 32 0 0 1 32-30Z" fill="#BFF3E6"/><circle cx="-8" cy="-40" r="4" fill="${INK}" stroke="none"/><circle cx="8" cy="-40" r="4" fill="${INK}" stroke="none"/><ellipse cy="-22" rx="72" ry="18" fill="#8E9FEA"/>${[-44, -15, 15, 44].map((x, i) => `<circle cx="${x}" cy="${i % 3 ? -15 : -20}" r="5.5" fill="#FFD23F" stroke-width="4"/>`).join('')}<path d="M-30-4L-44 20H44L30-4Z" fill="#FFF3B0" opacity=".8" stroke="none"/>${stroke('M0-62V-74', 5)}<circle cy="-78" r="6" fill="#E8574A" stroke-width="4"/>`,
  m12hat: `<path d="M-38-20H38V14Q0 24-38 14Z" fill="#B06A3B"/><path d="M0-74L56-16Q46-8 38-18Q30-8 20-18Q10-8 0-18Q-10-8-20-18Q-30-8-38-18Q-46-8-56-16Z" fill="#fff"/><path d="M-9 18V-1A9 9 0 0 1 9-1V18Z" fill="#E8574A" stroke-width="4"/><circle cx="-24" cy="0" r="6" fill="#62B96B" stroke-width="4"/><circle cx="24" cy="0" r="6" fill="#FFD23F" stroke-width="4"/><circle cy="-40" r="7" fill="#E8574A" stroke-width="4"/>`,
});
THEMES.forEach((t, i) => {
  SHELL[`m${i + 1}shell`] = [t.body, t.trim, 'rgba(255,255,255,.9)', 'rgba(255,255,255,.5)'];
  PATTERN[`m${i + 1}shell`] = SPOT.map(p => `<path transform="translate(${p[0]} ${p[1]}) scale(.34)" d="${SYM[t.sym]}" fill="${t.accent}" stroke-width="8"/>`).join('');
});
/* The two earned skins: a shirt and tie, and a gold capsule with a rosette. They replace the star. */
const NOSTAR = ['office', 'employee'];
SHELL.office = ['#FFFFFF', '#33459B', '#C5CEF5', '#D5DCF0'];
SHELL.employee = ['#FFC42E', '#D98F00', '#FFF3C4', '#FFF0B0'];
PATTERN.office = stroke('M180 226V296', 3, '#B9C2DA') + '<path d="M168 214H192L187 228L196 266L180 284L164 266L173 228Z" fill="#E8574A" stroke-width="5"/>' + stroke('M173 228H187', 5) + '<path d="M138 206L180 216L156 240Z" fill="#fff" stroke-width="5"/><path d="M222 206L180 216L204 240Z" fill="#fff" stroke-width="5"/>' + stroke('M226 250H254', 5) + stroke('M234 248V236', 6, '#17B3A3') + stroke('M244 248V239', 6, '#FF7A59');
const twinkle = (x, y, k, d) => `<path class="twk" style="animation-delay:${d}s" transform="translate(${x} ${y}) scale(${k})" d="M0-14Q2-2 14 0Q2 2 0 14Q-2 2-14 0Q-2-2 0-14Z" fill="#fff" stroke="none"/>`;
PATTERN.employee = twinkle(100, 224, .9, 0) + twinkle(126, 266, .7, .5) + twinkle(258, 222, .8, .9) + twinkle(238, 264, 1, .3) + '<path d="M162 258L150 296L168 288L179 302L190 288L208 296L198 258Z" fill="#33459B" stroke-width="5"/>' + `<path transform="translate(180 238)" d="${Array.from({ length: 25 }, (_, i) => `${i ? 'L' : 'M'}${(Math.cos(i * Math.PI / 12) * (i % 2 ? 24 : 31)).toFixed(1)} ${(Math.sin(i * Math.PI / 12) * (i % 2 ? 24 : 31)).toFixed(1)}`).join('')}Z" fill="#4A5FC1" stroke-width="5"/>` + '<circle cx="180" cy="238" r="18" fill="#FFF1CF" stroke-width="4"/>' + `<path transform="translate(180 239) scale(.5)" d="${STAR}" fill="#E8574A" stroke-width="7"/>`;
const symArt = (t, k = 1) => `<path transform="scale(${k})" d="${SYM[t.sym]}" fill="${t.accent}"/>`;

/* who: pip | papa | mama; mood: '' | happy | star | sleep */
function pipArt({ balls = 0, mood = '', who = 'pip', shell = '', label = '', wear = typeof S === 'undefined' ? {} : S.wear } = {}) {
  const mine = who === 'pip' ? wear : {}, pat = shell === '' ? mine.shell : '';
  if (shell === '') shell = mine.shell || 'teal';
  if (!mood && mine.face) mood = mine.face;
  const [M, D, L, G] = SHELL[who === 'pip' ? shell : who];
  const st = balls < 1 ? 0 : balls < 10 ? 1 : balls < 30 ? 2 : 3;
  const [rx, ry, cy] = [[76, 62, 146], [76, 62, 140], [72, 62, 132], [78, 56, 122]][st];
  const y = [134, 122, 116, 114][st], cheek = '#FF9F96', red = '#E8574A';
  let s = el(180, 312, 112, 9, 'rgba(42,35,80,.16)', flat) + el(140, 296, 26, 14, SKIN) + el(220, 296, 26, 14, SKIN);
  if (st === 3 && !mine.hat) s += sproutArt(180, 56, 1.1);
  s += '<path d="M64 196V170A116 116 0 0 1 296 170V196Z" fill="#F2FFFC"/>';
  if (st < 3) s += sproutArt(180, cy - ry + 4);
  s += el(180, cy, rx, ry, SKIN) + ballPile(balls, st);
  const cheeks = (dx, dy, a, b) => el(180 - dx, y + dy, a, b, cheek, flat) + el(180 + dx, y + dy, a, b, cheek, flat);
  const eyes = (dx, dy, r, px) => [180 - dx, 180 + dx].map(x => `<circle cx="${x}" cy="${y + dy}" r="${r}" fill="${INK}" ${flat}/><circle cx="${x + px}" cy="${y + dy - 5}" r="${r * .38}" fill="#fff" ${flat}/>`).join('');
  const open = `<path d="M167 ${y + 13}Q180 ${y + 34} 193 ${y + 13}Z" fill="${red}" stroke-width="5"/>`;
  let f;
  if (mood === 'sleep') f = cheeks(44, 16, 10, 6) + stroke(`M140 ${y}Q150 ${y + 9} 160 ${y}M200 ${y}Q210 ${y + 9} 220 ${y}`) + `<circle cx="180" cy="${y + 18}" r="6" fill="${red}" stroke-width="4"/>`;
  else if (mood === 'star') f = cheeks(50, 20, 10, 6) + [152, 208].map(x => `<path transform="translate(${x} ${y}) scale(.72)" d="${STAR}" fill="#FFD23F" stroke-width="5"/>`).join('') + open;
  else if (mood === 'wink') f = cheeks(46, 16, 10, 6) + `<circle cx="150" cy="${y}" r="12" fill="${INK}" ${flat}/><circle cx="154" cy="${y - 5}" r="4.5" fill="#fff" ${flat}/>` + stroke(`M198 ${y - 6}L220 ${y}L198 ${y + 6}`, 6) + open;
  else if (mood === 'smug') f = cheeks(46, 14, 10, 6) + stroke(`M138 ${y - 6}H162M198 ${y - 6}H222`, 7) + el(152, y + 1, 7, 7, INK, flat) + el(212, y + 1, 7, 7, INK, flat) + stroke(`M166 ${y + 16}Q184 ${y + 26} 198 ${y + 12}`);
  else if (mood === 'heart') f = cheeks(50, 20, 10, 6) + [150, 210].map(x => `<path transform="translate(${x} ${y}) scale(.72)" d="${SYM.heart}" fill="#FF5E7E" stroke-width="5"/>`).join('') + open;
  else if (mood === 'shades') f = cheeks(50, 20, 10, 6) + `<path d="M126 ${y - 12}H234L228 ${y + 4}Q222 ${y + 14} 208 ${y + 14}Q190 ${y + 14} 186 ${y - 4}H174Q170 ${y + 14} 152 ${y + 14}Q138 ${y + 14} 132 ${y + 4}Z" fill="${INK}"/>` + stroke(`M140 ${y - 4}L150 ${y + 6}M200 ${y - 4}L210 ${y + 6}`, 4, '#fff') + stroke(`M168 ${y + 22}Q182 ${y + 30} 194 ${y + 20}`);
  else if (mood === 'wow') f = eyes(30, -2, 14, 4) + cheeks(50, 18, 10, 6) + el(180, y + 21, 9, 12, red, 'stroke-width="5"');
  else if (mood === 'tongue') f = eyes(30, 0, 12, 4) + cheeks(50, 18, 10, 6) + stroke(`M164 ${y + 14}H196`) + `<path d="M174 ${y + 14}V${y + 24}A8 8 0 0 0 190 ${y + 24}V${y + 14}Z" fill="#FF7A8E" stroke-width="4"/>`;
  else if (mood === 'happy' && st < 3) f = cheeks(46, 16, 11, 7) + stroke(`M140 ${y + 2}Q150 ${y - 10} 160 ${y + 2}M200 ${y + 2}Q210 ${y - 10} 220 ${y + 2}`) + open;
  else if (st === 0) f = eyes(30, 0, 12, 0) + cheeks(50, 18, 10, 6) + stroke(`M170 ${y + 17}Q180 ${y + 27} 190 ${y + 17}`);
  else if (st === 1) f = eyes(30, 0, 12, 4) + cheeks(50, 18, 10, 6) + open;
  else if (st === 2) f = eyes(26, -4, 11, 3) + cheeks(40, 15, 13, 9) + stroke(`M168 ${y + 12}Q174 ${y + 20} 180 ${y + 12}Q186 ${y + 20} 192 ${y + 12}`);
  else f = stroke(`M142 ${y - 14}L158 ${y - 5}L142 ${y + 4}M218 ${y - 14}L202 ${y - 5}L218 ${y + 4}`, 6) + cheeks(42, 16, 14, 9) + `<path d="M162 ${y + 8}Q180 ${y + 36} 198 ${y + 8}Z" fill="${red}" stroke-width="5"/>`;
  s += `<g class="face">${f}</g>` + stroke('M82 146Q90 106 118 86', 8, L);
  s += `<path d="M66 198H294C294 264 246 298 180 298S66 264 66 198Z" fill="${M}"/>${pat && PATTERN[pat] ? PATTERN[pat] : ''}<rect x="52" y="186" width="256" height="24" rx="12" fill="${D}"/>`;
  if (st === 0) s += el(128, 188, 19, 14, SKIN) + el(232, 188, 19, 14, SKIN);
  if (who === 'pip' && !NOSTAR.includes(pat)) s += `<path transform="translate(180 252)" d="${STAR}" fill="${shell === 2 || shell === 'lava' ? '#fff' : '#FFD23F'}" stroke-width="5"/>`;
  s += stroke('M92 228Q102 256 128 270', 8, G);
  if (who === 'papa') s += '<circle cx="150" cy="134" r="20" fill="none" stroke-width="5"/><circle cx="210" cy="134" r="20" fill="none" stroke-width="5"/>' + stroke('M170 132Q180 127 190 132') +
    '<path d="M180 152C170 142 156 146 150 156C162 160 174 160 180 152C186 160 198 160 210 156C204 146 190 142 180 152Z" fill="#8A5838" stroke-width="4"/><path d="M168 208H192L187 222L196 262L180 280L164 262L173 222Z" fill="#E8574A" stroke-width="5"/>' + stroke('M173 222H187');
  if (who === 'mama') s += '<g transform="translate(214 84)">' + [[0, -10], [10, -2], [6, 9], [-6, 9], [-10, -2]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="8" fill="#FF7A59" stroke-width="4"/>`).join('') + '<circle r="6" fill="#FFD23F" stroke-width="3"/></g>' +
    [[116, 218], [134, 228], [154, 235], [180, 238], [206, 235], [226, 228], [244, 218]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="8" fill="#fff" stroke-width="4"/>`).join('') +
    stroke('M137 124L127 117M135 132L124 129M223 124L233 117M225 132L236 129') + '<path d="M180 278C166 268 160 256 170 252C176 250 180 256 180 258C180 256 184 250 190 252C200 256 194 268 180 278Z" fill="#FFD23F" stroke-width="4"/>';
  if (mine.hat && HATS[mine.hat]) s += `<g class="hat" transform="translate(180 58)">${HATS[mine.hat]}</g>`;
  if (mood === 'sleep') s += stroke('M262 74H280L262 96H280M292 44H304L292 58H304', 5);
  return `<svg class="art" viewBox="0 0 360 330" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`;
}

/* A closed capsule: clear top, coloured bottom. The two halves are groups so they can fly apart. */
function capsuleArt(tier, crack = false) {
  const [M, D, L, G] = SHELL[tier];
  return `<svg class="art" viewBox="0 0 240 240" aria-hidden="true" stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<g class="half top"><path d="M24 120A96 96 0 0 1 216 120Z" fill="#F2FFFC"/>${stroke('M50 92Q62 60 92 46', 9, L)}</g>
<g class="half bot"><path d="M24 120H216A96 96 0 0 1 24 120Z" fill="${M}"/><rect x="12" y="108" width="216" height="24" rx="12" fill="${D}"/>${stroke('M50 154Q62 184 92 198', 9, G)}<path transform="translate(120 172)" d="${STAR}" fill="#fff" stroke-width="5"/></g>
${crack ? stroke('M96 30L112 62L94 84L118 112L104 146L126 172', 7, '#FFFFFF') + stroke('M156 52L140 82L158 104L146 136', 6, '#FFFFFF') : ''}</svg>`;
}

const machineArt = (t = THEMES[new Date().getMonth()]) => `<svg class="art" viewBox="0 0 300 400" aria-hidden="true" stroke="${INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
${el(150, 390, 118, 8, 'rgba(42,35,80,.16)', flat)}
<path d="M44 236H256L272 372Q273 384 260 384H40Q27 384 28 372Z" fill="${t.body}"/>
${[0, 1, 2, 3, 4, 5].map(i => `<g transform="translate(${54 + i * 38.4} 369) scale(.36)">${symArt(t)}</g>`).join('')}${[0, 1, 2, 3, 4].map(i => `<g transform="translate(${70 + i * 40} 263) scale(.3)">${symArt(t)}</g>`).join('')}
<rect x="26" y="222" width="248" height="28" rx="14" fill="${t.trim}"/>
<circle cx="150" cy="128" r="112" fill="#F2FFFC"/>
<rect x="52" y="276" width="76" height="80" rx="16" fill="#FFF1CF"/>
<g class="crank"><circle cx="90" cy="316" r="27" fill="#FFD23F"/><rect x="82" y="285" width="16" height="62" rx="8" fill="#fff"/></g>
<rect x="160" y="276" width="92" height="80" rx="16" fill="${INK}"/><path d="M166 340H246" stroke="#5B5290"/>
</svg>`;

const ICONS = {
  home: 'M4 11L12 4L20 11V20H14V14H10V20H4Z', tasks: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM3 12H21', plinko: 'M12 5h.01M7 12h.01M17 12h.01M12 12h.01M4 19h.01M12 19h.01M20 19h.01',
  people: 'M9 11A3.5 3.5 0 1 0 9 4A3.5 3.5 0 1 0 9 11ZM2.5 20C2.5 16 5 14 9 14S15.5 16 15.5 20M16 4.5A3.5 3.5 0 0 1 16 10.7M18 14.5C20.3 15.3 21.5 17 21.5 20',
  gear: 'M12 15.5A3.5 3.5 0 1 0 12 8.5A3.5 3.5 0 1 0 12 15.5ZM12 2.5V5M12 19V21.5M2.5 12H5M19 12H21.5M5.3 5.3L7 7M17 17L18.7 18.7M18.7 5.3L17 7M7 17L5.3 18.7',
  list: 'M4 6.5L6 8.5L9.5 4.5M4 16L6 18L9.5 14M13 7H20.5M13 16.5H20.5', back: 'M15 5L8 12L15 19', x: 'M6 6L18 18M18 6L6 18', tick: 'M5 12.5L10 17.5L19 7', del: 'M9 5H20V19H9L3 12ZM12 9.5L17 14.5M17 9.5L12 14.5',
};
const icon = (n, w = 2.4) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${n === 'plinko' ? 4 : w}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[n]}"/></svg>`;
