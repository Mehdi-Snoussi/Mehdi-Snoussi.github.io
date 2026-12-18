// The misbaha as the app draws it (lib/features/counter/presentation/widgets/misbaha_dial.dart): 33 beads on a thread,
// two gold dividers after the 11th and the 22nd, the khatam where the leader bead hangs.
import { lit, loops, marks, BEADS } from './tally.mjs';

const SLOTS = BEADS + 3, slotOf = i => i + (i > 22 ? 2 : i > 11 ? 1 : 0);
const AMBER = ['#F7E3AA', '#CF9C40', '#5E3D0E'], JADE = ['#6FAA8D', '#1F5440', '#04120C'], CELADON = ['#FBFCF7', '#CBDCCD', '#6F9480'];

function khatam(g, x, y, r) {
  const inner = (r * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);
  g.beginPath();
  for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 8, d = i % 2 ? inner : r; g[i ? 'lineTo' : 'moveTo'](x + d * Math.cos(a), y + d * Math.sin(a)); }
  g.closePath();
}

/** Draws [state] on [canvas]. [pull] 0 to 1: how far the bead just counted has come. [page]: the colour behind the star. */
export function drawRing(canvas, state, { pull = 1, night = false, rtl = false, page = '#F4ECD9' } = {}) {
  const px = canvas.clientWidth, ratio = Math.min(3, window.devicePixelRatio || 1);
  if (!px) return;
  if (canvas.width !== Math.round(px * ratio)) canvas.width = canvas.height = Math.round(px * ratio);
  const g = canvas.getContext('2d'); g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, px, px);
  const r = px * 0.031, R = px / 2 - r * 1.6, c = px / 2, on = state.done ? BEADS : lit(state.count), later = night ? JADE : CELADON;
  const angle = s => Math.PI / 2 + ((rtl ? -1 : 1) * s * 2 * Math.PI) / SLOTS, at = s => [c + R * Math.cos(angle(s)), c + R * Math.sin(angle(s))];

  g.beginPath(); g.arc(c, c, R, 0, 2 * Math.PI); g.lineWidth = r * 0.16; g.strokeStyle = `rgba(122, 98, 53, ${night ? 0.9 : 0.75})`; g.stroke();

  for (const s of [12, 24]) {
    const [x, y] = at(s), past = on >= (s === 12 ? 11 : 22), w = r * 2.5, h = r * 1.25;
    g.save(); g.translate(x, y); g.rotate(angle(s) + Math.PI / 2);
    const metal = g.createLinearGradient(0, -h / 2, 0, h / 2);
    (past ? ['#F7E3AA', '#C29A45', '#8F6E2A'] : night ? ['#8F6E2A', '#4A3A18', '#1E170A'] : ['#E9DDBE', '#C9B48A', '#8F7A52']).forEach((k, i) => metal.addColorStop(i / 2, k));
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fillStyle = metal; g.fill(); g.lineWidth = r * 0.08; g.strokeStyle = 'rgba(0, 0, 0, .3)'; g.stroke(); g.restore();
  }

  const stone = (x, y, size, colors) => {
    if (!night) { g.save(); g.filter = `blur(${size * 0.18}px)`; g.beginPath(); g.arc(x + size * 0.14, y + size * 0.22, size, 0, 2 * Math.PI); g.fillStyle = 'rgba(58, 42, 16, .16)'; g.fill(); g.restore(); }
    const gx = x - size * 0.38, gy = y - size * 0.42, body = g.createRadialGradient(gx, gy, 0, gx, gy, size * 1.62);
    [0, 0.42, 1].forEach((p, i) => body.addColorStop(p, colors[i]));
    g.beginPath(); g.arc(x, y, size, 0, 2 * Math.PI); g.fillStyle = body; g.fill();
    const lx = x - size * 0.36, ly = y - size * 0.4, glint = g.createRadialGradient(lx, ly, 0, lx, ly, size * 0.34);
    glint.addColorStop(0, 'rgba(255, 255, 255, .72)'); glint.addColorStop(1, 'rgba(255, 255, 255, 0)'); g.beginPath(); g.arc(lx, ly, size * 0.34, 0, 2 * Math.PI); g.fillStyle = glint; g.fill();
  };
  for (let i = 1; i <= BEADS; i++) {
    const last = i === on && !state.done, [x, y] = at(slotOf(i) + (last ? (1 - pull) * 0.9 : 0));
    stone(x, y, r * (last ? 1 + 0.18 * (1 - pull) : 1), i <= on ? AMBER : later);
  }

  const [sx, sy] = at(0), sr = r * 1.42;
  g.beginPath(); g.arc(sx, sy, sr * 1.08, 0, 2 * Math.PI); g.fillStyle = page; g.fill();
  const gold = g.createLinearGradient(sx - sr, sy - sr, sx + sr, sy + sr); ['#F7E3AA', '#C29A45', '#8F6E2A'].forEach((k, i) => gold.addColorStop(i / 2, k));
  khatam(g, sx, sy, sr); g.fillStyle = gold; g.fill(); g.lineWidth = r * 0.1; g.strokeStyle = '#8F6E2A'; g.stroke();
  khatam(g, sx, sy, sr * 0.58); if (state.done) { g.fillStyle = '#F7E3AA'; g.fill(); } else { g.lineWidth = r * 0.12; g.stroke(); }

  const m = marks(state.target), past = state.done ? m : loops(state.count);
  for (let k = 0; k < m; k++) {
    const x = sx + (rtl ? -1 : 1) * (k - (m - 1) / 2) * r * 1.9, y = sy - sr - r;
    g.beginPath(); g.moveTo(x, y - r * 0.55); g.lineTo(x + r * 0.4, y); g.lineTo(x, y + r * 0.55); g.lineTo(x - r * 0.4, y); g.closePath();
    if (k < past) { g.fillStyle = '#C29A45'; g.fill(); } else { g.lineWidth = r * 0.16; g.strokeStyle = 'rgba(194, 154, 69, .6)'; g.stroke(); }
  }
}
