// The bench on the page: a relic under crust and dust, three tools, and gold for the cracks.
import { cleaned, dab, GRID, Mend, Shelf, sweep, TOOLS, walk } from './clean.mjs';

const box = document.querySelector('#bench'), T = JSON.parse(box.querySelector('script').textContent), $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)], at = p => new URL(p, import.meta.url).href, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = 720, REACH = S * 0.085, view = $('canvas'), g = view.getContext('2d'), layer = () => Object.assign(document.createElement('canvas'), { width: S, height: S }), dust = layer(), crust = layer(), gold = layer(), tmp = layer(), small = Object.assign(document.createElement('canvas'), { width: GRID, height: GRID }), sg = small.getContext('2d', { willReadFrequently: true });
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } }, pics = {}, load = name => pics[name] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = at(name + '.webp'); });
let kept = []; try { kept = JSON.parse(keep('relic-shelf') ?? '[]'); } catch { /* an unreadable shelf is an empty one */ } const shelf = new Shelf(T.relics.length, Array.isArray(kept) ? kept : []);

const stamp = layer(); { const s = stamp.getContext('2d'), r = s.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, '#000'); r.addColorStop(0.62, '#000'); r.addColorStop(1, '#0000'); s.fillStyle = r; s.fillRect(0, 0, S, S); }
let now = -1, pic, shine, body, mend, phase = 'wait', tool = 'brush', share = 0, fade = 1, hand = null, last = null, bits = [], looked = 0, running = false, helping = false, lifted = false, tools = {};
const alpha = c => { sg.clearRect(0, 0, GRID, GRID); sg.drawImage(c, 0, 0, GRID, GRID); return sg.getImageData(0, 0, GRID, GRID).data.filter((_, i) => i % 4 === 3); };

const sounds = {}; let loud = false, scrubbed = 0; const play = (n, v = 0.5) => { if (!loud) return; const a = sounds[n] ??= new Audio(at(`sounds/${n}.mp3`)); a.volume = v; a.currentTime = 0; a.play().catch(() => {}); };

async function bring(i) {
  phase = 'wait'; now = i; const [c, m, cast, grime, grey] = await Promise.all([load(`relics/${i}-clean`), load(`relics/${i}-mended`), load(`relics/${i}-cast`), load('relics/grime'), load('relics/dust')]); if (now !== i) return; pic = c; shine = m; mend = new Mend(T.relics[i].seams);
  for (const [l, tex] of [[crust, grime], [dust, grey]]) { const x = l.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, S, S); x.drawImage(cast, 0, 0, S, S); x.globalCompositeOperation = 'source-in'; x.drawImage(tex, 0, 0, S, S); x.globalCompositeOperation = 'destination-out'; }
  tmp.getContext('2d').clearRect(0, 0, S, S); tmp.getContext('2d').drawImage(cast, 0, 0, S, S); body = alpha(tmp); gold.getContext('2d').clearRect(0, 0, S, S); share = 0; fade = 1; bits = []; tool = 'brush'; phase = 'clean'; say(); draw();
}
function say() {
  const r = T.relics[now], known = phase !== 'clean' || share >= r.reveal; $('.what').textContent = known ? r.name : T.unknown; $('.what').classList.toggle('known', known);
  const dusty = phase === 'clean' && tool === 'brush' && share < 0.3; $('.hint').textContent = phase === 'clean' ? (share > 0.02 ? T.cleaned.replace('{pct}', Math.floor(share * 100)) + '. ' : '') + (dusty ? T.dust : share < 0.9 && tool !== 'sponge' ? T.crust : '') : phase === 'mend' ? T.gold : phase === 'done' ? T.count.replace('{n}', shelf.kept.length).replace('{all}', shelf.size) : '';
  for (const b of all('[name=tool]')) { b.hidden = (b.value === 'gold') !== (phase === 'mend'); b.setAttribute('aria-pressed', b.value === tool); } $('.roll').classList.toggle('off', phase === 'done'); $('[name=help]').hidden = phase === 'done' || helping; $('[name=next]').hidden = phase !== 'done';
}
function draw() {
  if (!pic) return; g.clearRect(0, 0, S, S); g.drawImage(pic, 0, 0, S, S);
  if (phase === 'done') g.drawImage(shine, 0, 0, S, S); else if (mend.done.size) { const t = tmp.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, S, S); t.drawImage(gold, 0, 0); t.globalCompositeOperation = 'source-in'; t.drawImage(shine, 0, 0, S, S); t.globalCompositeOperation = 'source-over'; g.drawImage(tmp, 0, 0); }
  if (phase === 'clean' || fade > 0) { g.globalAlpha = fade; g.drawImage(crust, 0, 0); g.drawImage(dust, 0, 0); g.globalAlpha = 1; }
  for (const b of bits) { g.globalAlpha = Math.min(1, b.life); g.fillStyle = b.c; g.fillRect(b.x, b.y, b.s, b.s * 0.8); } g.globalAlpha = 1;
  if (hand && tools[tool] && phase !== 'done') { g.save(); g.translate(hand.x, hand.y); g.rotate(tool === 'sponge' ? 0 : 0.5); g.drawImage(tools[tool], -180, -350 + (tool === 'sponge' ? 60 : 0), 360, 360); g.restore(); }
}
function tick() {
  if (phase === 'mend' && fade > 0) fade = Math.max(0, fade - 0.06); for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += 0.35; b.life -= 0.025; } bits = bits.filter(b => b.life > 0 && b.y < S); draw();
  running = bits.length > 0 || (phase === 'mend' && fade > 0) || helping; if (running) requestAnimationFrame(tick);
}
const wake = () => { if (!running) { running = true; requestAnimationFrame(tick); } };

function look(force) {
  const t = performance.now(); if (!force && t - looked < 90) return; looked = t; const was = Math.floor(share * 10), before = share >= T.relics[now].reveal; share = cleaned(body, alpha(dust), alpha(crust)); if (Math.floor(share * 10) > was) play('tink' + (1 + (was % 3)), 0.35); if (!before && share >= T.relics[now].reveal) play('shimmer', 0.5);
  if (share >= 0.965) { share = 1; phase = 'mend'; tool = 'gold'; lifted = !helping; navigator.vibrate?.(20); } say();
}
function work(p) {
  if (phase === 'clean') {
    const t = TOOLS[tool], r = REACH * t.reach; for (const [l, w] of [[dust, t.dust], [crust, t.crust]]) { const x = l.getContext('2d'); x.globalAlpha = dab(w); x.drawImage(stamp, p.x - r, p.y - r, 2 * r, 2 * r); x.globalAlpha = 1; }
    if (!calm && bits.length < 70 && Math.random() < 0.5) bits.push({ x: p.x + (Math.random() - 0.5) * r, y: p.y + (Math.random() - 0.5) * r, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, s: 2 + Math.random() * 6, c: tool === 'brush' && share < 0.35 ? '#A89A80' : '#3A3022', life: 1.1 });
  } else if (phase === 'mend') {
    const x = gold.getContext('2d'); for (const q of mend.touch(p.x / S, p.y / S, 0.045)) x.drawImage(stamp, q.x * S - 16, q.y * S - 16, 32, 32);
    if (mend.whole) { phase = 'done'; fade = 0; shelf.add(now); keep('relic-shelf', JSON.stringify(shelf.kept)); play('chime', 0.45); stand(); say(); }
  }
}
function stroke(p) { if (lifted) return; const pts = last ? walk(last, p, phase === 'mend' ? 8 : REACH / 3) : [p]; last = p; for (const q of pts) work(q); const t = performance.now(); if (phase === 'clean' && t - scrubbed > 150) { scrubbed = t; play('scrub' + (1 + Math.floor(Math.random() * 3)), 0.4); } if (phase === 'clean') look(); }

const spot = e => { const r = view.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * S, y: ((e.clientY - r.top) / r.height) * S }; };
view.addEventListener('pointerdown', e => { if (e.button || helping) return; view.setPointerCapture(e.pointerId); last = null; lifted = false; hand = spot(e); stroke(hand); wake(); });
view.addEventListener('pointermove', e => { if (helping) return; hand = spot(e); if (view.hasPointerCapture(e.pointerId)) for (const c of e.getCoalescedEvents?.() ?? [e]) stroke(spot(c)); wake(); });
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { last = null; if (phase === 'clean') look(true); if (e.pointerType !== 'mouse') hand = null; wake(); }); view.addEventListener('pointerleave', () => { if (!helping) { hand = null; wake(); } });

/** The restorer takes over: the same strokes, made for you. With a keyboard it's the way to play. */
async function help() {
  if (helping || phase === 'done' || phase === 'wait') return; helping = true; say(); wake(); const mine = now, frame = () => new Promise(r => (calm ? r() : requestAnimationFrame(r)));
  for (const t of ['brush', 'sponge', 'sponge']) { if (phase !== 'clean') break; tool = t; say(); const way = sweep(); for (let i = 1; i < way.length && phase === 'clean' && now === mine; i++) { const pts = walk({ x: way[i - 1].x * S, y: way[i - 1].y * S }, { x: way[i].x * S, y: way[i].y * S }, REACH / 3); for (let k = 0; k < pts.length && phase === 'clean'; k++) { hand = pts[k]; work(hand); if (k % 2 === 0) { look(); await frame(); } } } if (phase === 'clean') look(true); }
  if (phase === 'clean') { share = 1; phase = 'mend'; tool = 'gold'; say(); }
  for (const p of mend.points) { if (phase !== 'mend' || now !== mine) break; hand = { x: p.x * S, y: p.y * S }; work(hand); await frame(); } hand = null; helping = false; say(); wake();
}
function stand() { for (const b of all('.shelf button')) { const i = +b.value, on = shelf.has(i); b.classList.toggle('on', on); b.querySelector('img').src = at(`relics/${i}-${on ? 'shelf' : 'blank'}.webp`); b.setAttribute('aria-label', on ? T.relics[i].name : T.unknown); } }

box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.name === 'tool') { tool = b.value; say(); } else if (b.name === 'help') help(); else if (b.name === 'next') bring(shelf.next(now)); else if (b.name === 'pick' && !helping) bring(+b.value);
  else if (b.name === 'sound') { loud = !loud; b.setAttribute('aria-pressed', loud); play('shimmer', 0.4); }
});
Promise.all(['brush', 'sponge', 'swab', 'gold'].map(async t => { tools[t] = await load('relics/tool-' + t); })); document.querySelector('#table').removeAttribute('data-late'); stand(); bring(shelf.next()); window.relic = { get state() { return { now, phase, tool, share, gold: mend?.share, kept: shelf.kept }; } }; // for trying things out in the console
