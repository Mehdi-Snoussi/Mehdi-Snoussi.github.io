// The board on the page. Every three you clear turns a part of the wall under it from bare clay to glaze.
import { deal, Play, TRAY } from './deal.mjs';

const box = document.querySelector('#game'), T = JSON.parse(box.querySelector('script').textContent), $ = s => box.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)'), base = new URL('./tiles/', import.meta.url);
const wall = [...document.querySelectorAll('.dado path')], LEVELS = [[24, 6], [33, 8], [42, 10], [54, 12], [60, 13], [72, 14]], keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
for (const [i, p] of wall.entries()) { p.dataset.glaze = p.getAttribute('fill'); p.dataset.at = (Math.sin(i * 12.9898) * 43758.5453) % 1; } const laid = wall.slice().sort((a, b) => a.getBBox().x + a.getBBox().width / 2 - b.getBBox().x - b.getBBox().width / 2);

let level = Math.min(LEVELS.length - 1, +(keep('zellia-level') ?? 0)), game, n, cols, rows, busy = false, seed = 2026; // the first board is always the same, so the page knows its size before it is dealt
const pic = k => `<img src="${new URL(`${k}.webp`, base)}" width="192" height="192" alt="" draggable="false">`, name = (i, f) => `${T.tile} ${game.board.kind[i] + 1}${f ? '' : ', ' + T.under}`;

function start(next = 0) {
  level = Math.max(0, Math.min(LEVELS.length - 1, level + next)); if (game) seed = Math.floor(Math.random() * 1e6); keep('zellia-level', level); const [tiles, kinds] = LEVELS[level]; n = tiles; game = new Play(deal(n, kinds, ++seed)); const s = game.board.slots; cols = Math.max(...s.map(p => p.x)) + 1; rows = Math.max(...s.map(p => p.y)) + 1; const x0 = Math.min(...s.map(p => p.x)), y0 = Math.min(...s.map(p => p.y)); cols -= x0; rows -= y0;
  const b = $('.board'); b.style.setProperty('--cols', cols); b.style.aspectRatio = `${cols}/${rows}`; b.innerHTML = s.map((p, i) => `<button type="button" data-i="${i}" style="left:${((p.x - x0) / cols) * 100}%;top:${((p.y - y0) / rows) * 100}%;z-index:${p.z + 1}">${pic(game.board.kind[i])}</button>`).join(''); show();
}
function show() {
  const f = new Set(game.free); for (const b of box.querySelectorAll('.board button')) { const i = +b.dataset.i; b.hidden = game.gone[i]; b.classList.toggle('under', !f.has(i)); b.disabled = !f.has(i) || game.lost; b.setAttribute('aria-label', name(i, f.has(i))); }
  $('.tray').innerHTML = Array.from({ length: TRAY }, (_, i) => `<li>${game.tray[i] ? pic(game.tray[i].kind) : ''}</li>`).join(''); $('.tray').classList.toggle('full', game.tray.length >= TRAY - 1); $('[name=undo]').disabled = !game.past.length || game.won;
  $('.say').textContent = game.won ? T.won : game.lost ? T.lost : T.hint; box.classList.toggle('won', game.won); $('[name=new]').textContent = game.won ? T.next : T.new;
  const done = game.gone.filter(Boolean).length - game.tray.length, part = game.won ? 1 : done / n, m = Math.round(part * laid.length); laid.forEach((p, i) => { p.setAttribute('fill', i < m ? p.dataset.glaze : 'var(--clay)'); });
}
async function take(b) {
  const i = +b.dataset.i; if (busy || !game.can(i)) return; const from = b.getBoundingClientRect(), k = game.board.kind[i], at = game.tray.findLastIndex(t => t.kind === k), slot = $('.tray').children[at < 0 ? game.tray.length : at + 1]?.getBoundingClientRect(); busy = true;
  if (slot && !calm.matches && b.animate) { b.style.zIndex = 99; await b.animate([{ transform: 'none' }, { transform: `translate(${slot.left - from.left}px, ${slot.top - from.top}px) scale(${slot.width / from.width})` }], { duration: 190, easing: 'cubic-bezier(.3, 0, .3, 1)' }).finished; }
  const { clear } = game.take(i); if (clear.length && !calm.matches) { const li = [...$('.tray').children].filter((_, j) => game.past.at(-1).tray[j]?.kind === k); for (const l of li) l.animate([{ transform: 'none' }, { transform: 'scale(1.14) rotateY(90deg)' }], { duration: 170 }); await new Promise(r => setTimeout(r, 150)); }
  busy = false; show(); if (clear.length) navigator.vibrate?.(15);
}
$('.board').addEventListener('click', e => { const b = e.target.closest('button'); if (b) take(b); });
$('[name=undo]').addEventListener('click', () => { if (!busy && game.undo()) show(); }); $('[name=new]').addEventListener('click', () => { if (!busy) start(game.won ? 1 : 0); });
box.removeAttribute('data-late'); start(); window.zellia = { get game() { return game; } }; // for trying things out in the console
