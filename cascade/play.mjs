// The bin on the page: move, let go, and two alike become the next size.
import { Bin, RADII, WIDTH, HEIGHT, LINE } from './merge.mjs';

const box = document.querySelector('#game'), canvas = box.querySelector('canvas'), g = canvas.getContext('2d'), $ = s => box.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const HEAD = 2.05, INK = ['#29A8FF', '#35E0C2', '#1E88E5', '#5BD75B', '#E8E337', '#FFA726', '#FF5252', '#FF7BAC', '#C33FD6', '#7C5CFF', '#FFD24A'];
const base = new URL('./balls/', import.meta.url), load = n => Object.assign(new Image(), { src: new URL(n, base) }), body = INK.map((_, t) => load(`${t}-body.webp`)), line = INK.map((_, t) => load(`${t}-line.webp`));
let bin = new Bin(), x = WIDTH / 2, wait = 0, dots = [], best = +(keep('cascade-best') ?? 0), numbers = keep('cascade-numbers') === '1', seen = true, scale = 1, last = 0, rest = 0, left = 0, drift = 0, timer = 0;

function size() { const w = canvas.clientWidth, r = Math.min(3, devicePixelRatio || 1); if (!w) return; canvas.width = Math.round(w * r); canvas.height = Math.round(((w * (HEIGHT + HEAD)) / WIDTH) * r); scale = canvas.width / WIDTH; paint(); }
function ball(t, bx, by, r, turn, off = 0) {
  const w = r * 1.12 * 2 * scale, px = bx * scale, py = (by + HEAD) * scale;
  if (body[t].complete && body[t].naturalWidth) g.drawImage(body[t], px - w / 2 + off * scale, py - w / 2 + off * scale, w, w); else { g.fillStyle = INK[t]; g.beginPath(); g.arc(px, py, r * scale, 0, 7); g.fill(); }
  g.save(); g.translate(px - off * 0.6 * scale, py - off * 0.4 * scale); if (!numbers) g.rotate(turn);
  if (numbers) { g.font = `800 ${r * scale * (t > 8 ? 0.8 : 1)}px Bricolage, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = r * scale * 0.16; g.lineJoin = 'round'; g.strokeStyle = '#10142A'; g.strokeText(t + 1, 0, r * scale * 0.05); g.fillStyle = '#fff'; g.fillText(t + 1, 0, r * scale * 0.05); }
  else if (line[t].complete && line[t].naturalWidth) g.drawImage(line[t], -w / 2, -w / 2, w, w);
  g.restore();
}
function paint() {
  g.clearRect(0, 0, canvas.width, canvas.height); const ly = (LINE + HEAD) * scale;
  g.setLineDash([0.26 * scale, 0.18 * scale]); g.lineWidth = 0.045 * scale; g.strokeStyle = bin.above > 0.2 ? '#FF5C9E' : '#8E95AE'; g.beginPath(); g.moveTo(0, ly); g.lineTo(canvas.width, ly); g.stroke(); g.setLineDash([]);
  if (!bin.over) {
    const r = RADII[bin.held], hx = bin.reach(bin.held, x);
    if (wait <= 0) { g.fillStyle = INK[bin.held]; g.globalAlpha = 0.55; for (let y = 0.2; y < HEIGHT; y += 0.42) { g.beginPath(); g.arc(hx * scale, (y + HEAD) * scale, 0.035 * scale, 0, 7); g.fill(); } }
    g.globalAlpha = wait > 0 ? 0.35 : 1; ball(bin.held, hx, -r - 0.15, r, 0); g.globalAlpha = 1;
  }
  for (const b of bin.balls) ball(b.tier, b.x, b.y, b.r, b.turn, drift * b.r);
  for (const d of dots) { g.globalAlpha = Math.max(0, d.life); g.fillStyle = d.ink; g.beginPath(); g.arc(d.x * scale, (d.y + HEAD) * scale, d.r * scale * d.life, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
function hud() {
  $('.score b').textContent = bin.score; if (bin.score > best) { best = bin.score; keep('cascade-best', best); } $('.best b').textContent = best;
  const n = $('.next img'); if (n.dataset.t !== String(bin.next)) { n.dataset.t = bin.next; n.src = new URL(`${bin.next}.webp`, base); }
  document.querySelectorAll('.sizes li').forEach((l, i) => l.classList.toggle('met', i <= bin.best)); $('.done').hidden = !bin.over; if (bin.over) $('.done b').textContent = bin.score;
}
function happen(e) {
  const n = calm.matches ? 0 : 7 + e.tier * 2;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1.5 + Math.random() * (3 + e.tier * 0.4); dots.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0.05 + Math.random() * 0.09 + e.tier * 0.008, ink: i % 3 ? INK[e.tier] : ['#FF5C9E', '#FFD23F', '#2EC4B6'][(i / 3) % 3], life: 1 }); }
  if (e.chain >= 3) { $('.chain').textContent = `Cascade ×${e.chain}`; $('.chain').hidden = false; if (!calm.matches) { drift = 0.16; document.documentElement.classList.add('drift'); } clearTimeout(timer); timer = setTimeout(() => { document.documentElement.classList.remove('drift'); $('.chain').hidden = true; }, 620); }
  navigator.vibrate?.(e.tier > 5 ? 30 : 8);
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!seen || document.hidden) return; left += dt; let ran = false;
  while (left > 1 / 60) {
    left -= 1 / 60; if (bin.over || rest > 2.5) continue; // a pile at rest is not worked out again until something falls
    bin.step(); ran = true; rest = bin.above || bin.balls.some(b => b.vx * b.vx + b.vy * b.vy > 0.05) ? 0 : rest + 1 / 60; for (const e of bin.events) { rest = 0; happen(e); }
  }
  const waited = wait > -0.1; wait -= dt; drift *= 0.9; for (const d of dots) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 9 * dt; d.life -= dt * 2.2; } dots = dots.filter(d => d.life > 0);
  if (ran || dots.length || waited) { paint(); hud(); }
}
const at = e => { const r = canvas.getBoundingClientRect(); x = ((e.clientX - r.left) / r.width) * WIDTH; paint(); };
function drop() { if (bin.over || wait > 0) return; bin.drop(x); wait = 0.45; rest = 0; $('.hint').hidden = true; }
canvas.addEventListener('pointermove', at); canvas.addEventListener('pointerdown', e => { if (e.button) return; canvas.setPointerCapture(e.pointerId); at(e); }); canvas.addEventListener('pointerup', e => { if (e.button) return; at(e); drop(); });
canvas.addEventListener('keydown', e => {
  const k = { ArrowLeft: -0.22, ArrowRight: 0.22 }[e.key];
  if (k) { e.preventDefault(); x = Math.max(0, Math.min(WIDTH, x + k * (e.shiftKey ? 4 : 1))); paint(); } else if ([' ', 'ArrowDown', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) drop(); }
});
for (const b of box.querySelectorAll('[name=again]')) b.addEventListener('click', () => { bin = new Bin(); wait = 0; rest = 0; dots = []; paint(); hud(); canvas.focus({ preventScroll: true }); });
$('[name=numbers]').addEventListener('click', e => { numbers = !numbers; keep('cascade-numbers', numbers ? '1' : '0'); e.currentTarget.setAttribute('aria-pressed', numbers); paint(); }); $('[name=numbers]').setAttribute('aria-pressed', numbers);
box.removeAttribute('data-late'); size(); hud(); addEventListener('resize', size); for (const i of [...body, ...line]) i.addEventListener('load', paint);
new IntersectionObserver(e => { seen = e[0].isIntersecting; }, { threshold: 0.05 }).observe(canvas); requestAnimationFrame(t => { last = t; frame(t); });
window.cascade = { get bin() { return bin; } }; // for trying things out in the console
