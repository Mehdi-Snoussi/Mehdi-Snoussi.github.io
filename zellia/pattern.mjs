// Star patterns from polygons: tile the wall, find the middle of every side, and draw two lines inward from it at one angle.
// E. H. Hankin saw the method in old plaster in India; Craig Kaplan wrote it down for computers (polygons in contact).
const TAU = Math.PI * 2, at = (cx, cy, r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
export const regular = (cx, cy, n, side, turn) => { const r = side / (2 * Math.sin(Math.PI / n)); return Array.from({ length: n }, (_, i) => at(cx, cy, r, turn + (TAU * i) / n)); };
export const area = p => Math.abs(p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0)) / 2;

/** Each wall: the size of its repeat and the polygons in it, sides 1 long. */
export const WALLS = {
  squares: () => ({ w: 1, h: 1, polys: [regular(0.5, 0.5, 4, 1, TAU / 8)] }),
  octagons: () => { const a = 1 + Math.SQRT2; return { w: a, h: a, polys: [regular(a / 2, a / 2, 8, 1, TAU / 16), regular(0, 0, 4, 1, 0)] }; },
  hexagons: () => { const h = Math.sqrt(3); return { w: h, h: 3, polys: [regular(h / 2, 0.5, 6, 1, TAU / 12), regular(0, 2, 6, 1, TAU / 12)] }; },
  twelves: () => { const a = 2 + Math.sqrt(3), h = a * Math.sqrt(3), polys = []; for (const [x, y] of [[0, 0], [a / 2, h / 2]]) { polys.push(regular(x, y, 12, 1, TAU / 24)); const d = a / Math.sqrt(3); polys.push(regular(x, y + d, 3, 1, TAU / 4)); polys.push(regular(x, y - d, 3, 1, -TAU / 4)); } return { w: a, h, polys }; },
};

const meet = ([x, y], a, [u, v], b) => { const c = Math.cos(a), s = Math.sin(a), d = Math.cos(b), t = Math.sin(b), k = ((u - x) * t - (v - y) * d) / (c * t - s * d); return [x + c * k, y + s * k]; };

/** The star in one polygon: side middles and the points where neighbouring lines cross, in turn. [angle] in degrees from the side. */
export function star(poly, angle) {
  const n = poly.length, mid = poly.map(([x, y], i) => { const [u, v] = poly[(i + 1) % n]; return [(x + u) / 2, (y + v) / 2]; }), dir = poly.map(([x, y], i) => { const [u, v] = poly[(i + 1) % n]; return Math.atan2(v - y, u - x); });
  const inside = Math.sign(poly.reduce((s, [x, y], i) => { const [u, v] = poly[(i + 1) % n]; return s + x * v - u * y; }, 0)), t = (angle * Math.PI) / 180 * inside;
  return poly.flatMap((_, i) => { const j = (i + 1) % n; return [mid[i], meet(mid[i], dir[i] + t, mid[j], dir[j] + Math.PI - t)]; });
}
/** The steepest angle at which neighbouring lines still meet before they pass the centre, in every polygon of a wall. */
export const steepest = wall => Math.min(...WALLS[wall]().polys.map(p => 90 - 180 / p.length)) - 1;
/** The angles worth turning through. Past [steepest] the small polygon's lines cross, which draws the sharp little stars of old walls. */
export const RANGE = { squares: [22, 44], octagons: [24, 66], hexagons: [24, 58], twelves: [24, 54] };

/** Every piece over [cols] by [rows] repeats: { kind, points }. kind: the polygon's sides for a star, 0 for the pieces between. */
export function pieces(wall, angle, cols, rows) {
  const { w, h, polys } = WALLS[wall](), out = [], corners = new Map(), name = ([x, y]) => `${Math.round(x * 1e4 + 0.137)},${Math.round(y * 1e4 + 0.137)}`;
  for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) for (const base of polys) {
    const p = base.map(([x, y]) => [x + c * w, y + r * h]), s = star(p, angle), n = p.length; out.push({ kind: n, points: s, from: p });
    for (let i = 0; i < n; i++) { const k = name(p[i]); if (!corners.has(k)) corners.set(k, { at: p[i], parts: [] }); corners.get(k).parts.push([s[2 * ((i + n - 1) % n)], s[(2 * ((i + n - 1) % n) + 1) % (2 * n)], s[2 * i]]); }
  }
  for (const { at: [x, y], parts } of corners.values()) {
    const turn = ([u, v]) => Math.atan2(v - y, u - x), ring = [], left = parts.slice(); let part = left.pop(); ring.push(...part.slice(0, 2)); let end = part[2];
    while (left.length) { const i = left.findIndex(q => Math.hypot(q[0][0] - end[0], q[0][1] - end[1]) < 1e-3 || Math.hypot(q[2][0] - end[0], q[2][1] - end[1]) < 1e-3); if (i < 0) break; const q = left.splice(i, 1)[0], go = Math.hypot(q[0][0] - end[0], q[0][1] - end[1]) < 1e-3 ? q : q.slice().reverse(); ring.push(go[0], go[1]); end = go[2]; }
    if (!left.length && Math.hypot(ring[0][0] - end[0], ring[0][1] - end[1]) < 1e-3) out.push({ kind: 0, points: ring, spin: turn(ring[0]) });
  }
  return { w: w * cols, h: h * rows, pieces: out };
}

/** A steady number from 0 to 1 for a place: the same piece always has the same shade. */
export const shade = ([x, y]) => { const s = Math.sin(Math.round(x * 97) * 12.9898 + Math.round(y * 97) * 78.233) * 43758.5453; return s - Math.floor(s); };
export function tint(hex, by) { const k = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), f = by < 0 ? 0 : 255, a = Math.abs(by); return '#' + k.map(c => Math.round(c + (f - c) * a).toString(16).padStart(2, '0')).join(''); }

/** The wall as an SVG file. [colours]: { star, small, between, grout }. [hand] 0 to 1: how much the glaze and the cut vary. */
export function svg(wall, angle, cols, rows, colours, { hand = 0.5, joint = 0.035, width = 1000 } = {}) {
  const { w, h, pieces: all } = pieces(wall, angle, cols, rows), big = Math.max(...all.map(p => p.kind)), n = v => +v.toFixed(4);
  const paths = all.map(p => { const c = p.points.reduce(([a, b], [x, y]) => [a + x / p.points.length, b + y / p.points.length], [0, 0]), base = p.kind === 0 ? colours.between : p.kind === big ? colours.star : colours.small;
    return c[0] < -2 || c[1] < -2 || c[0] > w + 2 || c[1] > h + 2 ? '' : `<path fill="${tint(base, (shade(c) - 0.55) * 0.34 * hand)}" d="M${p.points.map(([x, y], i) => { const s = hand * 0.012; return `${n(x + (shade([x + i, y]) - 0.5) * s)} ${n(y + (shade([y, x + i]) - 0.5) * s)}`; }).join('L')}Z"/>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="${width}" height="${Math.round((width * h) / w)}"><rect width="100%" height="100%" fill="${colours.grout}"/><g stroke="${colours.grout}" stroke-width="${joint}" stroke-linejoin="round">${paths}</g></svg>`;
}
