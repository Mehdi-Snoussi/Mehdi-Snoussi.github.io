// "Tonight in": the evening of a city, in that city's own time. And the chart, read under the finger.
import { evening, match } from './dusk.mjs';
import { load, cityForZone } from '../../blue-hour-now/route.mjs';

const $ = id => document.getElementById(id);
const places = load(await (await fetch('../../../blue-hour-now/places.json')).json()).sort((a, b) => b.pop - a.pop);
const country = new Intl.DisplayNames(['en'], { type: 'region' });
const named = new Map();
for (const c of places) { const n = `${c.name}, ${country.of(c.cc)}`; if (!named.has(n)) named.set(n, c); }
$('cities').append(...[...named.keys()].map(n => Object.assign(document.createElement('option'), { value: n })));

const mins = (a, b) => Math.round((b - a) / 6e4);

function show(name) {
  const c = named.get(name), e = evening(c, Date.now());
  const at = t => t ? new Intl.DateTimeFormat(navigator.language, { hour: 'numeric', minute: '2-digit', timeZone: c.zone }).format(t) : '–';
  $('set').textContent = at(e.sunset); $('blue').textContent = at(e.blue); $('dark').textContent = at(e.dark);
  $('say').textContent = !e.up ? 'The sun doesn’t come up there today.' : !e.sunset ? 'The sun doesn’t set there today.' : !e.dark ? 'The sun sets, but it won’t get dark tonight.'
    : `Blue hour lasts ${mins(e.blue, e.dark)} minutes, and it’s dark ${mins(e.sunset, e.dark)} minutes after sunset. Times are local to the city.`;
}

const box = $('city');
const mine = cityForZone(places, Intl.DateTimeFormat().resolvedOptions().timeZone);
let now = [...named].find(([, c]) => c === mine)?.[0] ?? 'London, United Kingdom';
box.value = now; show(now); $('tonight').hidden = false;
const all = [...named.keys()];
const take = () => {
  const typed = box.value.trim(), found = match(all, typed);
  if (found) now = found;
  box.value = now; show(now);
  if (typed && !found) $('say').textContent = `We don’t have ${typed}. Try the nearest large city.`;
};
box.addEventListener('focus', () => { box.value = ''; });
box.addEventListener('input', () => { if (named.has(box.value)) box.blur(); });
box.addEventListener('keydown', e => { if (e.key === 'Enter') box.blur(); });
box.addEventListener('blur', take);

const told = $('told'), lines = JSON.parse($('minutes').textContent), NAMES = ['equator', '30°', '45°', '55°', '60°'];
for (const svg of document.querySelectorAll('.dusks')) {
  const [left, top, right, foot] = svg.dataset.box.split(' ').map(Number), cross = svg.querySelector('.cross');
  svg.addEventListener('pointermove', e => {
    const at = svg.getBoundingClientRect(), x = (e.clientX - at.left) / at.width * svg.viewBox.baseVal.width;
    const d = Math.max(0, Math.min(364, Math.round((x - left) / (right - left) * 364)));
    cross.setAttribute('d', `M${left + d / 364 * (right - left)} ${top}V${foot}`); cross.removeAttribute('hidden');
    const day = new Date(Date.UTC(2027, 0, d + 1)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    told.textContent = `${day}: ` + lines.map((l, i) => `${NAMES[i]} ${Math.round(l[d])}`).join(', ');
  });
}
