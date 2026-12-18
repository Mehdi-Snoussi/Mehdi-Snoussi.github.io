// Water sort, solved. A board is a list of tubes; a tube is a list of colours from the bottom up; HIDDEN is a unit not yet seen.
// The rules are the game's: pour onto the same colour or into an empty tube, as much of the top colour as fits.
export const HIDDEN = -1;

export const run = t => { let n = 0; while (n < t.length && t[t.length - 1 - n] === t[t.length - 1]) n++; return t.length && t[t.length - 1] === HIDDEN ? 1 : n; };
export const finished = (t, cap = 4) => t.length === cap && t[0] !== HIDDEN && t.every(c => c === t[0]);
export const solved = (board, cap = 4) => board.every(t => !t.length || finished(t, cap));

/** How many units a pour from [a] to [b] moves; 0 when the rules forbid it. */
export function room(board, a, b, cap = 4) {
  const s = board[a], d = board[b];
  if (a === b || !s.length || d.length >= cap || s.at(-1) === HIDDEN || (d.length && d.at(-1) !== s.at(-1))) return 0;
  return Math.min(run(s), cap - d.length);
}

export function pour(board, a, b, cap = 4) {
  const n = room(board, a, b, cap); if (!n) return null;
  const next = board.slice(); next[a] = board[a].slice(0, -n); next[b] = board[b].concat(board[a].slice(-n)); return next;
}

/** The pours worth trying: never out of a finished tube, never a whole tube into an empty one, one empty tube stands for all. */
export function pours(board, cap = 4) {
  const out = [];
  for (let a = 0; a < board.length; a++) {
    const s = board[a]; if (!s.length || finished(s, cap)) continue;
    const single = run(s) === s.length; let empty = false;
    for (let b = 0; b < board.length; b++) {
      if (!room(board, a, b, cap)) continue;
      if (!board[b].length) { if (single || empty) continue; empty = true; }
      out.push([a, b]);
    }
  }
  return out;
}

const key = board => board.map(t => String.fromCharCode(...t.map(c => c + 66))).sort().join('|');
const blocks = board => { let n = 0; for (const t of board) for (let i = 0; i < t.length; i++) if (!i || t[i] !== t[i - 1]) n++; return n; };

/** The shortest way to a board where [done] holds, by A*. One pour joins at most one pair of blocks, so blocks - colours never
 *  overstates what is left; [weight] above 1 trades the shortest answer for a quick one. null: none exists. undefined: gave up at [limit]. */
function search(board, cap, done, floor, weight, limit) {
  const seen = new Map([[key(board), 0]]), rows = [], first = { board, up: null, move: null, n: 0, k: key(board) };
  const put = (node, f) => (rows[f] ??= []).push(node); put(first, Math.round(weight * (blocks(board) - floor)));
  for (let f = 0; f < rows.length; f++) while (rows[f]?.length) {
    const node = rows[f].pop(); if (seen.get(node.k) < node.n) continue; // a shorter way here was found since
    if (done(node.board)) { const path = []; for (let x = node; x.up; x = x.up) path.unshift(x.move); return path; }
    for (const [a, b] of pours(node.board, cap)) {
      const next = pour(node.board, a, b, cap), k = key(next); if (seen.get(k) <= node.n + 1) continue;
      if (seen.size >= limit) return undefined;
      seen.set(k, node.n + 1); put({ board: next, up: node, move: [a, b], n: node.n + 1, k }, Math.max(f, Math.round(node.n + 1 + weight * (blocks(next) - floor))));
    }
  }
  return null;
}

/** { moves, shortest } | { stuck: true } (proved: no way) | { gaveUp: true }. With hidden units, the way to the next one: { moves, reveals }. */
export function solve(board, cap = 4, limit = 60000) {
  if (solved(board, cap)) return { moves: [], shortest: true };
  if (board.some(t => t.includes(HIDDEN))) {
    const open = b => b.some(t => t.length && t.at(-1) === HIDDEN), moves = search(board, cap, open, 0, 0, limit);
    return moves ? { moves, reveals: true } : moves === null ? { stuck: true } : { gaveUp: true };
  }
  const colours = new Set(board.flat()).size, win = b => solved(b, cap);
  const first = search(board, cap, win, colours, 1, limit);
  if (first) return { moves: first, shortest: true };
  if (first === null) return { stuck: true };
  for (const w of [1.6, 3, 6]) { const r = search(board, cap, win, colours, w, limit * 3); if (r) return { moves: r, shortest: false }; if (r === null) return { stuck: true }; }
  return { gaveUp: true };
}

/** What is wrong with a board somebody typed in, in a word the page can explain, or null. */
export function wrong(board, cap = 4) {
  const n = new Map(); let hidden = 0;
  for (const c of board.flat()) c === HIDDEN ? hidden++ : n.set(c, (n.get(c) ?? 0) + 1);
  if (!n.size) return { what: 'empty' };
  const over = [...n].find(([, k]) => k > cap); if (over) return { what: 'over', colour: over[0], count: over[1] };
  const short = [...n].filter(([, k]) => k < cap), missing = short.reduce((s, [, k]) => s + cap - k, 0);
  if (!hidden && short.length) return { what: 'short', colour: short[0][0], count: short[0][1] };
  if (hidden && (hidden - missing < 0 || (hidden - missing) % cap)) return { what: 'hidden', count: hidden, missing };
  return null;
}

/** mulberry32: the same seed gives the same board in every browser. */
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** A random deal: [colours] tubes filled from a shuffled bag, and [empty] empty ones. It may have no solution. */
export function deal(colours, empty, random, cap = 4) {
  const bag = Array.from({ length: colours * cap }, (_, i) => Math.floor(i / cap));
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  return [...Array.from({ length: colours }, (_, i) => bag.slice(i * cap, i * cap + cap)), ...Array.from({ length: empty }, () => [])];
}

/** A board the solver has finished, with the number of pours it needed. */
export function experiment(colours, empty, seed) {
  for (let k = 0; ; k++) { const board = deal(colours, empty, dice(seed * 7919 + k)), r = solve(board); if (r.moves?.length && r.shortest) return { board, pours: r.moves.length }; }
}
