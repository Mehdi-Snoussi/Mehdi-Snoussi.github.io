// The board to play: today's experiment, the same for everybody, and others after it. The solver proves each one first.
import { pour, pours, room, solved, experiment, HIDDEN } from './solve.mjs';
import { Rack } from './rack.mjs';

const box = document.querySelector('#bench'), T = JSON.parse(document.querySelector('#t').textContent), say = (k, v = {}) => T[k].replace(/\{(\w)\}/g, (_, x) => v[x] ?? '');
const $ = s => box.querySelector(s), keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5) - 20805; // day 1 is 18 December 2026
const SIZES = [4, 5, 4, 6, 5, 4, 6]; // pigments by day, then growing with each board asked for

let no = Math.max(1, today + 1), size = SIZES[no % 7], made, board, past = [], lifted = -1, busy = false;
const rack = new Rack($('.bench'), { tap, signs: keep('sortflow-signs') === '1', name: (t, i) => `${say('tube', { a: i + 1 })}: ${t.length ? t.map(c => (c === HIDDEN ? T.hid : T.names[c])).join(', ') : T.empty_t}` });

function show(opt = {}) {
  rack.show(board, { lifted, ...opt });
  const n = past.length, won = solved(board), dead = !won && !pours(board).length;
  $('.say').textContent = won ? say(n <= made.pours ? 'best' : 'win', { n, p: made.pours }) : dead ? T.stuck : say('poured', { n });
  box.classList.toggle('won', won); $('[name=undo]').disabled = !n || won; $('[name=again]').disabled = !n;
}
function set(number, colours) { made = experiment(colours, 2, number); board = made.board; past = []; lifted = -1; $('.exp').textContent = say('exp', { n: String(number).padStart(4, '0'), c: colours, p: made.pours }); show(); }
async function tap(i) {
  if (busy || solved(board)) return;
  if (lifted < 0) { if (board[i].length && pours(board).some(([a]) => a === i)) { lifted = i; show(); } else nudge(i); return; }
  const a = lifted, n = room(board, a, i); lifted = -1;
  if (!n) { if (a !== i && board[i].length) return tap(i); return show(); }
  const next = pour(board, a, i); past.push(board); board = next; busy = true; await rack.pour(a, i, n, next); busy = false; show();
}
function nudge(i) { rack.tubes()[i].animate?.([0, -4, 4, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 180 }); }

$('[name=undo]').addEventListener('click', () => { if (busy || !past.length) return; board = past.pop(); lifted = -1; show(); });
$('[name=again]').addEventListener('click', () => { if (busy) return; board = made.board; past = []; lifted = -1; show(); });
$('[name=new]').addEventListener('click', () => { if (busy) return; no += 1000; size = Math.min(8, size + 1); set(no, size); });
$('[name=signs]').addEventListener('click', e => { rack.look.signs = !rack.look.signs; keep('sortflow-signs', rack.look.signs ? '1' : '0'); e.currentTarget.setAttribute('aria-pressed', rack.look.signs); show(); });
$('[name=signs]').setAttribute('aria-pressed', rack.look.signs);
box.removeAttribute('data-late'); set(no, size); new ResizeObserver(() => { if (!busy) show(); }).observe(rack.el);
