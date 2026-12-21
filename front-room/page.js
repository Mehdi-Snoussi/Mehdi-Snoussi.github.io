// The door shows the visitor's own time, takes the paint they pick, and opens as they scroll.
(() => {
  const root = document.documentElement, $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const keep = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const lang = root.lang, twelve = new Intl.DateTimeFormat(navigator.language, { hour: 'numeric' }).resolvedOptions().hour12;
  const tell = () => {
    const d = new Date(), h = twelve ? d.getHours() % 12 || 12 : d.getHours(), t = `${h}:${String(d.getMinutes()).padStart(2, '0')}`;
    for (const e of all('.time')) { e.textContent = t; e.classList.toggle('long', t.length > 4); }
    for (const e of all('.date')) e.textContent = d.toLocaleDateString(lang === 'ar' ? 'ar-TN' : lang === 'en' && navigator.language.startsWith('en') ? navigator.language : lang, { weekday: 'long', day: 'numeric', month: 'long' });
    setTimeout(tell, 60050 - d % 60000);
  };
  tell();

  const paint = door => {
    root.dataset.door = door;
    for (const b of all('.paints button')) b.setAttribute('aria-pressed', b.value === door);
    for (const i of all('.room')) i.src = i.src.replace(/_(yellow|blue|green|red|white|iron)\./, `_${door}.`);
  };
  for (const b of all('.paints button')) b.addEventListener('click', () => { paint(b.value); keep('door', b.value); });
  const mine = keep('door'); if (mine && $(`.paints button[value="${mine}"]`)) paint(mine);

  const porch = $('.porch'), door = $('.door'), stage = $('.stage');
  if (!porch || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('opens');
  const inside = [...door.children], soft = x => x * x * (3 - 2 * x), part = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));
  let due = false;
  const draw = () => {
    due = false;
    const p = part(-porch.getBoundingClientRect().top, 0, porch.offsetHeight - innerHeight), w = stage.clientWidth, h = stage.clientHeight, up = h > w;
    if (p <= 0) { door.style.mask = door.style.webkitMask = 'none'; door.style.opacity = 1; door.style.visibility = 'visible'; door.style.removeProperty('--nail'); inside.forEach(e => e.style.opacity = 1); return; }
    // Where the wheels are in the app's own picture: a quarter of its width, or two fifths held upright.
    const end = up ? w * .3997 : w * .2457, cy = up ? h / 2 + w * 1.6 * (.7037 - .5) : h / 2, far = Math.hypot(w / 2, Math.max(cy, h - cy)); // where the two wheels just cover the door
    const r = far + (end - far) * soft(part(p, 0, .72)), disc = x => `radial-gradient(circle at ${x} ${cy}px, #000 ${r}px, #0000 ${r + 1}px)`;
    door.style.webkitMask = door.style.mask = `${disc('0%')}, ${disc('100%')}`;
    inside.forEach(e => e.style.opacity = 1 - part(p, .02, .24));
    door.style.setProperty('--nail', `color-mix(in srgb, var(--paint) ${Math.round(part(p, .2, .6) * 100)}%, var(--stud))`);
    door.style.opacity = 1 - part(p, .74, .92); door.style.visibility = p > .93 ? 'hidden' : 'visible';
  };
  const ask = () => { if (!due) { due = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); draw();
})();
