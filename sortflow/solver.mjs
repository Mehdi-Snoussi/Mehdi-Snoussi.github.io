// The solver's page: type the tubes in, get the pours. The search runs beside the page (worker.mjs), so nothing freezes.
import { pour, room, wrong, HIDDEN, deal, dice, solve } from './solve.mjs';
import { Rack, PIGMENTS } from './rack.mjs';

const box = document.querySelector('#solver'), T = JSON.parse(document.querySelector('#t').textContent), say = (k, v = {}) => T[k].replace(/\{(\w)\}/g, (_, x) => v[x] ?? '');
const $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)], name = c => (c === HIDDEN ? T.hid : T.names[c]);
const store = v => { try { if (v) localStorage.setItem('sortflow-solver', JSON.stringify(v)); else return JSON.parse(localStorage.getItem('sortflow-solver')); } catch { return null; } };

let board = store() ?? Array.from({ length: 7 }, () => []), brush = 0, answer = null, at = 0, busy = false;
const rack = new Rack($('.bench'), { tap, numbers: true, name: (t, i) => `${say('tube', { a: i + 1 })}: ${t.length ? t.map(name).join(', ') : T.empty_t}` });

function tap(i) {
  if (answer || busy) return;
  board = board.slice(); if (brush === 'erase') board[i] = board[i].slice(0, -1); else if (board[i].length < 4) board[i] = [...board[i], brush];
  edit();
}
function edit() { store(board); answer = null; $('.steps').hidden = true; for (const x of all('.enter')) x.hidden = false; $('.say').textContent = ''; $('[name=less]').disabled = board.length <= 3; $('[name=more]').disabled = board.length >= 16; rack.show(board); counts(); }
function counts() { const n = {}; for (const c of board.flat()) n[c] = (n[c] ?? 0) + 1; for (const b of all('[name=color]')) { const k = +b.value; b.setAttribute('aria-pressed', brush === k); b.querySelector('b').textContent = n[k] ?? ''; b.classList.toggle('over', k >= 0 && n[k] > 4); } $('[name=erase]').setAttribute('aria-pressed', brush === 'erase'); }

const worker = (() => { try { return new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }); } catch { return null; } })();
const work = b => new Promise(done => { if (!worker) return done(solve(b)); worker.onmessage = e => done(e.data); worker.onerror = () => done(solve(b)); worker.postMessage(b); });

async function go() {
  const bad = wrong(board); if (bad) { $('.say').textContent = bad.what === 'empty' ? T.nothing : bad.what === 'hidden' ? T.hidden_w : say(bad.what, { c: name(bad.colour), n: bad.count }); return; }
  busy = true; $('[name=solve]').disabled = true; $('.say').textContent = T.think; const r = await work(board); busy = false; $('[name=solve]').disabled = false;
  if (!r.moves) { $('.say').textContent = r.stuck ? T.nosol : T.gave; return; }
  if (!r.moves.length) { $('.say').textContent = T.done; return; }
  const boards = [board]; for (const [a, b] of r.moves) boards.push(pour(boards.at(-1), a, b));
  answer = { ...r, boards }; at = 0; for (const x of all('.enter')) x.hidden = true; $('.steps').hidden = false; $('.say').textContent = r.reveals ? say('reveal', { n: r.moves.length }) : say(r.shortest ? 'fewest' : 'some', { n: r.moves.length });
  $('.list').innerHTML = r.moves.map(([a, b], i) => `<li><button type="button" value="${i}">${say('step', { a: `<b>${a + 1}</b>`, b: `<b>${b + 1}</b>` })}</button></li>`).join(''); step(); $('.steps').scrollIntoView({ block: 'nearest' });
}
function step() { const m = answer.moves[at]; rack.show(answer.boards[at], m ? { from: m[0], to: m[1] } : {}); all('.list li').forEach((l, i) => { l.classList.toggle('now', i === at); l.classList.toggle('past', i < at); }); $('.list .now')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); $('[name=next]').disabled = !m; $('[name=prev]').disabled = !at; }

$('[name=next]').addEventListener('click', async () => { if (busy || !answer.moves[at]) return; const [a, b] = answer.moves[at], n = room(answer.boards[at], a, b); busy = true; await rack.pour(a, b, n, answer.boards[++at]); busy = false; step(); });
$('[name=prev]').addEventListener('click', () => { if (!busy && at) { at--; step(); } });
$('.list').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !busy) { at = +b.value; step(); } });
$('[name=edit]').addEventListener('click', () => { if (busy) return; if (answer.reveals) board = answer.boards.at(-1).map(t => t.slice()); edit(); });
$('[name=solve]').addEventListener('click', go);
for (const b of all('[name=color]')) b.addEventListener('click', () => { brush = +b.value; counts(); });
$('[name=erase]').addEventListener('click', () => { brush = 'erase'; counts(); });
$('[name=clear]').addEventListener('click', () => { board = board.map(() => []); edit(); });
$('[name=more]').addEventListener('click', () => { board = [...board, []]; edit(); });
$('[name=less]').addEventListener('click', () => { const e = board.findLastIndex(t => !t.length); board = board.filter((_, i) => i !== (e < 0 ? board.length - 1 : e)); edit(); });
$('[name=example]').addEventListener('click', () => { for (let s = Date.now() % 1e6; ; s++) { board = deal(7, 2, dice(s)); if (solve(board).shortest) break; } edit(); });
box.removeAttribute('data-late'); edit(); new ResizeObserver(() => { if (!busy) (answer ? step() : rack.show(board)); }).observe(rack.el);
