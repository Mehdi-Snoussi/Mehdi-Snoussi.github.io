// The door as a clock in a browser: full screen, the screen kept on, amber at night, its buttons gone when nobody touches it.
import { face, night, drift } from './rules.mjs';

const root = document.documentElement, $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const set = { door: keep('door') ?? 'yellow', night: keep('clock-night') ?? 'auto', twelve: (keep('clock-12') ?? String(!!new Intl.DateTimeFormat(navigator.language, { hour: 'numeric' }).resolvedOptions().hour12)) === 'true' };
const door = $('.door'), move = $('.moves');

function draw() {
  const d = new Date(), t = face(d, set.twelve), dark = night(d, set.night), [x, y] = drift(d);
  $('.time').textContent = t; $('.time').classList.toggle('long', t.length > 4);
  $('.date').textContent = d.toLocaleDateString(root.lang === 'en' ? navigator.language : root.lang === 'ar' ? 'ar-u-nu-latn' : root.lang, { weekday: 'long', day: 'numeric', month: 'long' });
  root.dataset.door = set.door; root.classList.toggle('dark', dark); move.style.translate = `${x}px ${y}px`;
  for (const b of all('.paints button')) b.setAttribute('aria-pressed', b.value === set.door);
  for (const b of all('[name=night]')) b.setAttribute('aria-pressed', b.value === set.night);
  for (const b of all('[name=hours]')) b.setAttribute('aria-pressed', (b.value === '12') === set.twelve);
}
function tick() { draw(); setTimeout(tick, 60050 - Date.now() % 60000); }
tick();

for (const b of all('.paints button')) b.addEventListener('click', () => { set.door = b.value; keep('door', b.value); draw(); });
for (const b of all('[name=night]')) b.addEventListener('click', () => { set.night = b.value; keep('clock-night', b.value); draw(); });
for (const b of all('[name=hours]')) b.addEventListener('click', () => { set.twelve = b.value === '12'; keep('clock-12', String(set.twelve)); draw(); });

// The screen stays on while this page is in front. The browser lets go of it when the page is left, so ask again.
let lock = null;
const stay = $('#stay');
async function hold() {
  if (!('wakeLock' in navigator)) { stay.textContent = stay.dataset.cant; return; }
  try {
    lock = await navigator.wakeLock.request('screen');
    stay.textContent = stay.dataset.stays;
    lock.addEventListener('release', () => { lock = null; });
  } catch { stay.textContent = stay.dataset.touch; }
}
hold();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { draw(); if (!lock) hold(); } });

const full = $('#full'), enter = full.textContent, can = document.fullscreenEnabled || document.webkitFullscreenEnabled;
if (!can) full.hidden = true;
const isFull = () => document.fullscreenElement ?? document.webkitFullscreenElement;
full.addEventListener('click', () => isFull() ? (document.exitFullscreen ?? document.webkitExitFullscreen).call(document) : (door.requestFullscreen ?? door.webkitRequestFullscreen).call(door));
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { full.textContent = isFull() ? full.dataset.leave : enter; });

// Nobody near: only the door.
let idle;
const wake = () => { door.classList.remove('alone'); clearTimeout(idle); idle = setTimeout(() => { if (!door.contains(document.activeElement) || !document.activeElement.matches(':focus-visible')) door.classList.add('alone'); }, 6000); };
for (const e of ['pointermove', 'pointerdown', 'keydown']) door.addEventListener(e, () => { wake(); if (!lock && e === 'pointerdown') hold(); });
wake();
