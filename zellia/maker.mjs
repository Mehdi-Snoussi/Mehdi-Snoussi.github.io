// The pattern maker: a wall, an angle, the glazes, and the drawing to take away.
import { svg, RANGE } from './pattern.mjs';

const box = document.querySelector('#maker'), $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)], out = $('.sheet'), REPEATS = { squares: [9, 6], octagons: [5, 3], hexagons: [7, 3], twelves: [3, 1] };
let now = { wall: 'octagons', angle: 45, star: '#1E4B8F', small: '#D9A11E', between: '#F1EBDD', grout: '#EDE3CC', hand: 0.6 };
try { now = { ...now, ...Object.fromEntries(new URLSearchParams(location.hash.slice(1))) }; now.angle = +now.angle; now.hand = +now.hand; if (!RANGE[now.wall]) now.wall = 'octagons'; } catch { /* a broken address shows the first pattern */ }
const draw = (width = 1200) => { const [c, r] = REPEATS[now.wall]; return svg(now.wall, now.angle, c, r, now, { hand: now.hand, width }); };

function show() {
  const [a, b] = RANGE[now.wall], range = $('[name=angle]'); range.min = a; range.max = b; now.angle = Math.max(a, Math.min(b, now.angle)); range.value = now.angle; $('[name=hand]').value = now.hand; out.innerHTML = draw(); $('.deg').textContent = `${now.angle}°`;
  for (const x of all('[name=wall]')) x.setAttribute('aria-pressed', x.value === now.wall); for (const x of all('[data-part] button')) x.setAttribute('aria-pressed', x.value === now[x.closest('[data-part]').dataset.part]); $('[data-part=small]').hidden = now.wall === 'squares' || now.wall === 'hexagons';
  history.replaceState(null, '', '#' + new URLSearchParams(now));
}
const save = (href, name) => { const a = Object.assign(document.createElement('a'), { href, download: name }); document.body.append(a); a.click(); a.remove(); };
box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const part = b.closest('[data-part]')?.dataset.part;
  if (b.name === 'wall') { now.wall = b.value; show(); } else if (part) { now[part] = b.value; show(); }
  else if (b.name === 'svg') { const u = URL.createObjectURL(new Blob([draw(2000)], { type: 'image/svg+xml' })); save(u, `zellige-${now.wall}-${now.angle}.svg`); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  else if (b.name === 'png') { const u = URL.createObjectURL(new Blob([draw(3000)], { type: 'image/svg+xml' })), i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); c.toBlob(p => { const q = URL.createObjectURL(p); save(q, `zellige-${now.wall}-${now.angle}.png`); setTimeout(() => URL.revokeObjectURL(q), 5000); }); URL.revokeObjectURL(u); }; i.src = u; }
  else if (b.name === 'any') { const pick = a => a[Math.floor(Math.random() * a.length)], g = all('[data-part=star] button').map(x => x.value), w = pick(Object.keys(RANGE)), star = pick(g.filter(c => c !== '#F1EBDD')); now = { ...now, wall: w, angle: Math.round(RANGE[w][0] + Math.random() * (RANGE[w][1] - RANGE[w][0])), star, small: pick(g.filter(c => c !== star)), between: Math.random() < 0.6 ? '#F1EBDD' : pick(g.filter(c => c !== star)) }; show(); }
});
$('[name=angle]').addEventListener('input', e => { now.angle = +e.target.value; show(); }); $('[name=hand]').addEventListener('input', e => { now.hand = +e.target.value; show(); });
box.removeAttribute('data-late'); show();
