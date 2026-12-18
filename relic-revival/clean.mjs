// What the bench knows: how much dirt is left, which cracks are gilded, what stands on the shelf. No drawing here, so it can be tested.
export const GRID = 48;

/** The game's own tools (lib/features/workbench/tools.dart): reach, and the work one pass does on dust and on crust. */
export const TOOLS = { brush: { reach: 1, dust: 1, crust: 0.25 }, sponge: { reach: 1.1, dust: 0.5, crust: 1 }, swab: { reach: 0.5, dust: 0.4, crust: 0.7 } };

/** A stroke lays about six dabs on each spot; what one of them has to take for the whole pass to do `work`. */
export const dab = (work, dabs = 6) => 1 - (1 - Math.min(work, 0.985)) ** (1 / dabs);

/** Share of the relic that is clean, 0..1. Each list is alpha per cell; the crust counts for more than the dust on it. */
export function cleaned(body, dust, crust) {
  let all = 0, left = 0; for (let i = 0; i < body.length; i++) if (body[i] > 60) { all += 1; left += (0.35 * dust[i] + 0.65 * crust[i]) / body[i]; }
  return all ? Math.max(0, Math.min(1, 1 - left / all)) : 0;
}

/** Points from a to b, no further apart than `step`, b included. */
export function walk(a, b, step) { const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step)); return Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * (i + 1)) / n, y: a.y + ((b.y - a.y) * (i + 1)) / n })); }

/** The restorer's way over a relic: back and forth, from the top down. */
export function sweep(rows = 9, from = 0.08, to = 0.94) { const out = []; for (let r = 0; r < rows; r++) { const y = from + ((to - from) * r) / (rows - 1), ends = [{ x: from, y }, { x: to, y }]; out.push(...(r % 2 ? ends.reverse() : ends)); } return out; }

/** The cracks, as points to be touched with the gold brush. */
export class Mend {
  constructor(seams, step = 0.012) { this.points = seams.flatMap(s => s.slice(1).reduce((all, [x, y], i) => [...all, ...walk({ x: s[i][0], y: s[i][1] }, { x, y }, step)], [{ x: s[0][0], y: s[0][1] }])); this.done = new Set(); }
  touch(x, y, r) { const now = []; this.points.forEach((p, i) => { if (!this.done.has(i) && Math.hypot(p.x - x, p.y - y) <= r) { this.done.add(i); now.push(p); } }); return now; }
  get share() { return this.points.length ? this.done.size / this.points.length : 1; }
  /** The game takes the mend as done at 85%. */
  get whole() { return this.share >= 0.85; }
}

/** The relics cleaned so far, in the order they were put on the shelf. */
export class Shelf {
  constructor(size, kept = []) { this.size = size; this.kept = [...new Set(kept)].filter(i => Number.isInteger(i) && i >= 0 && i < size); }
  has(i) { return this.kept.includes(i); }
  add(i) { if (!this.has(i)) this.kept.push(i); }
  /** The next one to clean: the first that isn't on the shelf yet, then round again. */
  next(after = -1) { for (let k = 1; k <= this.size; k++) { const i = (after + k) % this.size; if (!this.has(i)) return i; } return (after + 1) % this.size; }
}
