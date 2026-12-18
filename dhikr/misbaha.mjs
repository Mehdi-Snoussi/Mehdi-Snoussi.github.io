// The misbaha on the page: touch the ring, or press Space. What is counted stays in this browser, for the day.
import { start, count, undo } from './tally.mjs';
import { drawRing } from './ring.mjs';

const keep = (k, v) => { try { return v === undefined ? JSON.parse(localStorage.getItem(k)) : localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const today = () => new Date().toLocaleDateString('en-CA');

for (const box of document.querySelectorAll('.misbaha')) {
  const phrases = JSON.parse(box.querySelector('script').textContent), $ = s => box.querySelector(s), all = s => [...box.querySelectorAll(s)];
  const ring = $('canvas'), press = $('.ring'), calm = matchMedia('(prefers-reduced-motion: reduce)'), rtl = document.documentElement.dir === 'rtl', full = box.dataset.keep;
  let s = start('after', 0), shake = true, from = 0;
  const kept = full && keep('dhikr-misbaha');
  if (kept?.day === today()) { s = kept.state; shake = kept.shake ?? true; }

  const page = () => getComputedStyle(document.documentElement).getPropertyValue('--vellum').trim();
  const paint = (pull = 1) => drawRing(ring, s, { pull, rtl, night: document.documentElement.classList.contains('night'), page: page() });
  const roll = t => { const p = calm.matches ? 1 : Math.min(1, (t - from) / 140); paint(1 - (1 - p) ** 2); if (p < 1) requestAnimationFrame(roll); };

  function show() {
    const p = phrases[s.phrase];
    $('.ar').textContent = p.ar; $('.num').textContent = s.count; $('.of').textContent = s.target ? box.dataset.of.replace('{}', s.target) : '';
    if ($('.say')) $('.say').textContent = p.tr; if ($('.means')) $('.means').textContent = p.means ?? '';
    if ($('.total')) $('.total').textContent = box.dataset.total.replace('{}', s.total);
    for (const b of all('[name=phrase]')) b.setAttribute('aria-pressed', b.value === s.kind);
    for (const b of all('[name=target]')) { b.setAttribute('aria-pressed', s.kind !== 'after' && +b.value === s.target); b.disabled = s.kind === 'after'; }
    if ($('[name=shake]')) $('[name=shake]').setAttribute('aria-pressed', shake);
    press.setAttribute('aria-label', `${p.tr} ${s.count}`);
    if (full) keep('dhikr-misbaha', { day: today(), state: s, shake });
  }
  function go() {
    const before = s.phrase; s = count(s); show(); from = performance.now(); requestAnimationFrame(roll);
    if (shake && navigator.vibrate) navigator.vibrate(s.done ? [60, 60, 120] : before !== s.phrase ? 60 : 12);
  }
  press.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); press.focus({ preventScroll: true }); go(); } });
  press.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); go(); } });
  if (full) addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat && !e.target.closest('button, a, input')) { e.preventDefault(); go(); } });
  for (const b of all('[name=phrase]')) b.addEventListener('click', () => { s = start(b.value, b.value === 'after' ? 0 : s.kind === 'after' ? 33 : s.target, s.total); show(); paint(); });
  for (const b of all('[name=target]')) b.addEventListener('click', () => { s = start(s.kind, +b.value, s.total); show(); paint(); });
  $('[name=back]')?.addEventListener('click', () => { s = undo(s); show(); paint(); });
  $('[name=again]')?.addEventListener('click', () => { s = start(s.kind, s.target, s.total, s.rounds); show(); paint(); });
  $('[name=shake]')?.addEventListener('click', () => { shake = !shake; show(); if (shake) navigator.vibrate?.(30); });
  if ($('[name=shake]') && !navigator.vibrate) $('[name=shake]').hidden = true;

  show(); paint(); new ResizeObserver(() => paint()).observe(ring); addEventListener('night', () => paint());
}
