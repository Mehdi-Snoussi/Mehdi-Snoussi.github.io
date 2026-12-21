// The avatar maker. The drawing is the app's own kit (kit.js); what may be worn with what is in look.mjs.
import { COLOR_OF, dress, pack, shuffle, SWITCHES, TABS, unpack, wear } from './look.mjs';
import { Walker } from './walker.mjs';

const box = document.querySelector('#maker'), D = JSON.parse(box.querySelector('script').textContent), T = D.words, $ = s => box.querySelector(s), NS = 'http://www.w3.org/2000/svg', root = document.documentElement;
const SHOTS = { whole: [-28, -12, 256, 256], face: [10, -8, 180, 180] }, CROP = { hair: '18 6 164 176', head: '22 4 156 140', top: '34 108 132 100', bottom: '38 166 124 72', full: '26 96 148 142', shoes: '60 194 80 42', build: '14 6 172 232', beard: '34 54 132 120', extra: '22 60 156 160' }, near = ['glasses', 'hearts', 'earrings', 'shades'];
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } }, kept = unpack(location.hash.slice(1), D.base, D.options) ?? unpack(keep('mini') ?? '', D.base, D.options) ?? { who: 'f', look: { ...D.base.f } };
let { who, look } = kept, tab = 'hair', shot = 'whole', paper = 2, edge = true, past = [];

const drawn = new Map(), spare = document.createElementNS(NS, 'g');
/** A mini as SVG, without the layers that don't show. */
export function mini(slot, l, w = who) { const key = w + slot + JSON.stringify(l); if (!drawn.has(key)) { if (drawn.size > 400) drawn.clear(); window.MM_WHO = w; spare.innerHTML = window.MMLook.render(slot, l); for (const e of spare.querySelectorAll('[opacity="0"]')) e.remove(); drawn.set(key, spare.innerHTML); } return drawn.get(key); }
const svg = (inner, view, more = '') => `<svg viewBox="${view}" aria-hidden="true"${more}>${inner}</svg>`, crop = (key, id) => (key === 'extra' ? (near.includes(id) ? '36 54 128 96' : id === 'none' ? '22 4 156 230' : CROP.extra) : CROP[key] ?? '42 58 116 82');
const tile = (key, id, label, on, l) => `<button type="button" data-key="${key}" value="${id}" aria-pressed="${on}">${svg(mini('full', l).replaceAll('k2Blink', 'none'), crop(key, id))}<span>${label}</span></button>`, dots = (list, key) => list.map(([name, hex], i) => `<button type="button" data-color="${key}" value="${i}" style="--c:${hex}" aria-label="${name}" title="${name}" aria-pressed="${look[key] === i}"></button>`).join('');

function show(all = true) {
  root.dataset.world = who; const [x, y, w] = SHOTS[shot]; $('.stage').style.setProperty('--paper', D.papers[paper] || 'none'); $('.stage').classList.toggle('bare', !D.papers[paper]); $('.stage').innerHTML = svg(`<g class="me">${mini('full', look)}</g>`, `${x} ${y} ${w} ${w}`, edge ? ' class="edge"' : '');
  for (const b of box.querySelectorAll('[name=who]')) b.setAttribute('aria-pressed', b.value === who); for (const b of box.querySelectorAll('[name=shot]')) b.setAttribute('aria-pressed', b.value === shot); for (const b of box.querySelectorAll('[name=paper]')) b.setAttribute('aria-pressed', +b.value === paper); $('[name=edge]').checked = edge; $('[name=undo]').disabled = !past.length; $('[name=tab][value=' + tab + ']').parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.value === tab));
  const q = pack(who, look, D.base); history.replaceState(null, '', '#' + q); keep('mini', q); walker.dress(who, look); if (!all) return;
  $('.looks').innerHTML = D.looks[who].map(([label, hex], i) => `<button type="button" name="ready" value="${i}"><i style="background:${hex}"></i>${label}</button>`).join('');
  const key = COLOR_OF[tab]; $('.options').innerHTML = TABS[tab].flatMap(k => D.options[k].filter(o => k !== 'lips' && k !== 'beard' || o[2] === 'n' || o[2] === who || look[k] !== 'none').map(([id, label]) => tile(k, id, label, look[k] === id, wear(look, k, id)))).join('') + (tab === 'face' ? SWITCHES.map(k => tile(k, '', T[k], look[k], { ...look, [k]: true })).join('') : '');
  $('.dots').innerHTML = key ? dots(key === 'skin' ? D.skins : key === 'hairColor' ? D.hairs : D.colors, key) : ''; $('.dots').setAttribute('aria-label', key ? T[key] : '');
}
function change(next) { past = [...past, [who, look]].slice(-40); look = next; const s = $('.options').scrollTop; show(); $('.options').scrollTop = s; }

/** The picture as a file: square, 1024 px, with the paper and the white edge of a sticker if wanted. */
function drawing(width) { const [x, y, w] = SHOTS[shot], bg = D.papers[paper]; return `<svg xmlns="${NS}" viewBox="${x} ${y} ${w} ${w}" width="${width}" height="${width}">${bg ? `<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${bg}"/>` : ''}${mini('full', look).replace(/ style="[^"]*"/g, '')}</svg>`; }
async function picture(size = 1024) {
  const load = async s => { const u = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })), i = new Image(); i.src = u; await i.decode(); return i; }, sheet = () => Object.assign(document.createElement('canvas'), { width: size, height: size }), was = paper, out = sheet(), g = out.getContext('2d'); paper = 0; const me = await load(drawing(size)); paper = was;
  if (D.papers[paper]) { g.fillStyle = D.papers[paper]; g.fillRect(0, 0, size, size); }
  if (edge) { const white = sheet(), x = white.getContext('2d'); x.drawImage(me, 0, 0, size, size); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); const r = size * 0.017; for (let a = 0; a < 32; a++) g.drawImage(white, Math.cos((a / 16) * Math.PI) * r, Math.sin((a / 16) * Math.PI) * r); }
  g.drawImage(me, 0, 0, size, size); return out;
}
const save = (blob, name) => { const u = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };

box.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const { key, color } = b.dataset;
  if (key) change(SWITCHES.includes(key) ? { ...look, [key]: !look[key] } : wear(look, key, b.value)); else if (color) change({ ...look, [color]: +b.value });
  else if (b.name === 'who') { if (b.value !== who) { past = [...past, [who, look]]; who = b.value; look = { ...D.base[who] }; show(); } } else if (b.name === 'tab') { tab = b.value; show(); $('.options').scrollTop = 0; } else if (b.name === 'ready') change(dress(look, D.looks[who][+b.value][2]));
  else if (b.name === 'random') change(shuffle(look, who, D.options)); else if (b.name === 'undo') { if (past.length) { [who, look] = past.pop(); show(); } } else if (b.name === 'shot') { shot = b.value; show(false); } else if (b.name === 'paper') { paper = +b.value; show(false); }
  else if (b.name === 'png') (await picture()).toBlob(p => save(p, 'mini-me.png')); else if (b.name === 'svg') save(new Blob([drawing(1024)], { type: 'image/svg+xml' }), 'mini-me.svg');
});
$('[name=edge]').addEventListener('change', e => { edge = e.target.checked; show(false); });
const walker = new Walker(document.querySelector('#walker'), mini, T); box.removeAttribute('data-late'); show(); walker.start();
