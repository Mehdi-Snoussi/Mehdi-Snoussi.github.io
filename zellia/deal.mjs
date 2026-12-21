// A layered board of tiles, dealt backwards from a way to win it, as in the game (lib/generation/generator.dart).
export const TRAY = 7;
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const over = (a, b) => a.z > b.z && Math.abs(a.x - b.x) < 0.999 && Math.abs(a.y - b.y) < 0.999;

/** Places for [n] tiles (a multiple of three): whole layers, each half a tile off the one below and smaller. */
export function places(n, roll, cols = 6) {
  const out = []; let z = 0, w = cols, h = Math.ceil((n * 0.5) / cols) + 1, dx = 0;
  while (out.length < n && w > 0 && h > 0) { const row = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) row.push({ x: x + dx, y: y + dx, z }); row.sort((a, b) => Math.hypot(a.x - (cols - 1) / 2, (a.y - 2) * 0.9) + roll() * 1.6 - Math.hypot(b.x - (cols - 1) / 2, (b.y - 2) * 0.9) - roll() * 1.6); out.push(...row.slice(0, Math.min(n - out.length, Math.ceil(w * h * (z ? 0.62 : 0.86))))); z++; w--; h--; dx += 0.5; }
  return out.length === n ? out : places(n, roll, cols + 1);
}
export const covers = slots => slots.map(b => slots.flatMap((a, i) => (over(a, b) ? [i] : [])));
export const free = (covering, gone) => covering.flatMap((c, i) => (!gone[i] && c.every(k => gone[k]) ? [i] : []));

/** The kinds, given along an order in which the tiles can be taken, so that the tray never holds more than [tray] - 1. */
export function deal(n, kinds, seed, { tray = TRAY, tidy = 5 } = {}) {
  const roll = dice(seed), slots = places(n, roll), covering = covers(slots), gone = slots.map(() => false), kind = slots.map(() => -1), order = []; let open = [], last = -1;
  for (let left = n; left > 0; left--) {
    const f = free(covering, gone), take = f[Math.floor(roll() * f.length)], need = open.reduce((s, g) => s + 3 - g.have, 0), held = open.reduce((s, g) => s + g.have, 0); gone[take] = true; order.push(take);
    let g; if (open.length && (left - need < 3 || held + 1 > Math.min(tidy, tray - 1) || roll() < 0.42)) g = held >= tidy ? open.reduce((a, b) => (b.have > a.have ? b : a)) : open[Math.floor(roll() * open.length)]; // a full tray closes its nearest three
    else { const used = new Set(open.map(o => o.kind)), can = Array.from({ length: kinds }, (_, i) => i).filter(k => !used.has(k) && k !== last); g = { kind: (can.length ? can : [last])[Math.floor(roll() * Math.max(1, can.length))], have: 0 }; open.push(g); last = g.kind; }
    kind[take] = g.kind; if (++g.have === 3) open = open.filter(o => o !== g);
  }
  return { slots, covering, kind, order };
}
/** The same places with the kinds shaken at random, as a careless game would. */
export function shaken(n, kinds, seed) { const b = deal(n, kinds, seed), roll = dice(seed + 5e6), bag = Array.from({ length: n }, (_, i) => Math.floor(i / 3) % kinds); for (let i = n - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } return { ...b, kind: bag, order: null }; }

/** A game being played: take(i) moves a free tile to the tray; three alike leave it. */
export class Play {
  constructor(board, tray = TRAY) { Object.assign(this, { board, size: tray, gone: board.slots.map(() => false), tray: [], past: [], lost: false }); }
  get free() { return free(this.board.covering, this.gone); }
  get won() { return this.gone.every(Boolean) && !this.tray.length; }
  can(i) { return !this.lost && !this.gone[i] && this.board.covering[i].every(k => this.gone[k]); }
  take(i) {
    if (!this.can(i)) return null; this.past.push({ gone: this.gone.slice(), tray: this.tray.slice() }); this.gone[i] = true; const k = this.board.kind[i], at = this.tray.findLastIndex(t => t.kind === k); this.tray.splice(at < 0 ? this.tray.length : at + 1, 0, { kind: k, id: i });
    const same = this.tray.filter(t => t.kind === k), clear = same.length >= 3 ? same.slice(0, 3).map(t => t.id) : []; if (clear.length) this.tray = this.tray.filter(t => !clear.includes(t.id)); this.lost = this.tray.length >= this.size; return { clear };
  }
  undo() { const p = this.past.pop(); if (p) { this.gone = p.gone; this.tray = p.tray; this.lost = false; } return !!p; }
}
