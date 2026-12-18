// Drop and merge, for the browser: circles with weight in a bin, as in the game (lib/game/tiers.dart for the sizes, the points
// and what may fall). Plain numbers, no drawing: the page plays it and page/blog/runs.mjs measures it.
export const RADII = [0.34, 0.44, 0.56, 0.7, 0.86, 1.04, 1.24, 1.46, 1.72, 2.02, 2.36], TOP = RADII.length - 1, FALLS = 5;
export const WIDTH = 6.2, HEIGHT = 8.35, LINE = 0.6, G = 32;
export const points = tier => ((tier + 1) * (tier + 2)) / 2;
const STEP = 1 / 60, SUB = 6, h = STEP / SUB, GROW = 0.14, REST = 1.4, OVER = 1.8;

export class Bin {
  /** [roll]: numbers from 0 to 1. The first five sizes fall, each as likely as the next. */
  constructor(roll = Math.random) { Object.assign(this, { roll, balls: [], score: 0, drops: 0, units: 0, merges: 0, best: 0, novas: 0, over: false, above: 0, chain: 0, calm: 0, events: [] }); this.held = this.draw(); this.next = this.draw(); }
  draw() { return Math.floor(this.roll() * FALLS); }
  reach(tier, x) { const r = RADII[tier]; return Math.max(r, Math.min(WIDTH - r, x)); }

  drop(x) {
    if (this.over) return null; const tier = this.held, b = { tier, x: this.reach(tier, x), y: -RADII[tier], vx: 0, vy: 0, r: RADII[tier], age: 0, turn: 0, id: this.drops };
    this.balls.push(b); this.drops++; this.units += 2 ** tier; this.held = this.next; this.next = this.draw(); return b;
  }

  /** One sixtieth of a second. What happened is in [events]: merges with their place, size and link in the chain. */
  step() {
    this.events = []; if (this.over) return; const B = this.balls;
    for (let s = 0; s < SUB; s++) {
      for (const b of B) { b.vy += G * h; b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h; b.age += h; b.r = RADII[b.tier] * (b.born === undefined ? 1 : Math.min(1, 0.72 + (0.28 * (b.age - b.born)) / GROW)); }
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
          const a = B[i], c = B[j], dx = c.x - a.x, dy = c.y - a.y, sum = a.r + c.r; if (dx > sum || dx < -sum || dy > sum || dy < -sum) continue;
          const d2 = dx * dx + dy * dy; if (d2 >= sum * sum) continue; if (a.tier === c.tier && !a.gone && !c.gone) { a.gone = c; c.gone = a; continue; } if (a.gone || c.gone) continue;
          const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d, ma = a.r * a.r, mc = c.r * c.r, push = (sum - d) / (ma + mc), slip = ((c.x - c.px - a.x + a.px) * -ny + (c.y - c.py - a.y + a.py) * nx) * 0.18 / (ma + mc);
          a.x -= nx * push * mc + ny * slip * mc; a.y -= ny * push * mc - nx * slip * mc; c.x += nx * push * ma + ny * slip * ma; c.y += ny * push * ma - nx * slip * ma;
        }
        for (const b of B) { if (b.x < b.r) b.x = b.r; else if (b.x > WIDTH - b.r) b.x = WIDTH - b.r; if (b.y > HEIGHT - b.r) { b.y = HEIGHT - b.r; b.x -= (b.x - b.px) * 0.12; } }
      }
      for (const b of B) { const vx = (b.x - b.px) / h, vy = (b.y - b.py) / h, v = Math.hypot(vx, vy), cut = v > 26 ? 26 / v : 1; b.vx = vx * cut * 0.9985; b.vy = vy * cut * 0.9985; b.turn += (b.vx * h) / b.r; }
      if (B.some(b => b.gone)) this.merge();
    }
    this.calm += STEP; if (this.calm > 0.9) this.chain = 0;
    const high = this.balls.some(b => b.age > REST && b.y - b.r < LINE && b.vx * b.vx + b.vy * b.vy < 2.5); this.above = high ? this.above + STEP : 0; if (this.above > OVER) this.over = true;
  }
  merge() {
    const done = new Set(), made = [];
    for (const a of this.balls) { const c = a.gone; if (!c || done.has(a)) continue; done.add(a); done.add(c);
      const x = (a.x + c.x) / 2, y = (a.y + c.y) / 2, tier = a.tier + 1; this.merges++; this.chain++; this.calm = 0;
      if (tier > TOP) { this.novas++; this.score += points(TOP) * 2; this.units -= 2 ** tier; this.events.push({ x, y, tier: TOP, chain: this.chain, clear: true }); continue; }
      this.score += points(tier); this.best = Math.max(this.best, tier); made.push({ tier, x: this.reach(tier, x), y: Math.min(HEIGHT - RADII[tier] * 0.72, y), vx: (a.vx + c.vx) / 2, vy: (a.vy + c.vy) / 2, r: RADII[tier] * 0.72, age: 0, born: 0, turn: a.turn, id: a.id }); this.events.push({ x, y, tier, chain: this.chain });
    }
    this.balls = this.balls.filter(b => !done.has(b)).concat(made);
  }
}

/** mulberry32: the same seed deals the same balls everywhere. */
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
