// The table: 78 cards face down in a fan. The visitor takes one; it is turned, and it answers.
import { shuffled, answer } from './draw.mjs';

const box = document.querySelector('#table'), deck = JSON.parse(box.querySelector('script').textContent), fan = document.querySelector('#fan'), out = document.querySelector('#answer'), question = document.querySelector('#question');
const $ = s => out.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)'); let order = [], at = 39;

function lay() {
  order = shuffled(); at = 39; out.hidden = true; fan.hidden = false;
  fan.innerHTML = order.map((_, i) => `<button type="button" data-i="${i}" tabindex="${i === at ? 0 : -1}" aria-label="Card ${i + 1} of 78, face down" style="--k:${((i - 38.5) / 38.5).toFixed(4)}"></button>`).join('');
}
async function take(b) {
  const c = order[+b.dataset.i], d = deck[c.id], img = $('#face'), verdict = answer(d.n, c.reversed); img.src = `cards/${c.id}.webp`; img.alt = c.reversed ? `${d.n}, reversed` : d.n; img.classList.toggle('down', c.reversed);
  try { await Promise.race([img.decode(), new Promise(r => setTimeout(r, 1500))]); } catch { /* the words come all the same */ }
  $('.asked').textContent = question.value.trim() ? `“${question.value.trim()}”` : ''; $('.verdict').textContent = verdict; $('h2').textContent = d.n + (c.reversed ? ', reversed' : ''); $('.keys').textContent = d.k.join(', '); $('.means').textContent = c.reversed ? d.d : d.u;
  $('#more').href = 'cards/#' + d.n.toLowerCase().replaceAll(' ', '-');
  fan.hidden = true; out.hidden = false; const f = $('.flip'); if (!calm.matches) { f.classList.remove('turn'); void f.offsetWidth; f.classList.add('turn'); } out.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
}
fan.addEventListener('click', e => { const b = e.target.closest('button'); if (b) take(b); });
fan.addEventListener('keydown', e => { const go = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key]; if (!go) return; e.preventDefault(); const all = fan.children; all[at].tabIndex = -1; at = Math.max(0, Math.min(77, at + go)); all[at].tabIndex = 0; all[at].focus(); });
question.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); question.blur(); fan.children[at]?.focus(); } });
document.querySelector('#again').addEventListener('click', () => { lay(); fan.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); fan.children[at].focus({ preventScroll: true }); });
lay();
