// The page: what stands on the sign, when the road moves on, and the talk with
// the scene (now/scene, Flutter), which draws the road behind it.
import { blueHourFor, cityForZone, height, load, route, track } from './route.mjs';
import { speak } from './text.mjs';

const $ = id => document.getElementById(id);
const body = document.body, face = $('face'), pass = $('pass');
const ask = new URLSearchParams(location.search);
const me = speak(ask.has('lang') ? [ask.get('lang')] : navigator.languages ?? ['en']);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ?at=2026-12-18T16:25:00Z sets the page's clock, to look at another moment.
const shift = ask.has('at') ? Date.parse(ask.get('at')) - Date.now() : 0;
const now = () => Date.now() + shift;

const json = async path => (await fetch(path)).json();
const [list, names] = await Promise.all([json('places.json'), me.lang === 'en' ? [] : json(`names/${me.lang}.json`)]);
const places = load(list);
const nameOf = c => names[c.i] || c.name;

let mine = places.find(c => c.name === recall()) ?? cityForZone(places, Intl.DateTimeFormat().resolvedOptions().timeZone);
let leg = route(places, now(), 1)[0];
let home = false; // the visitor is looking at their own city
let scene = null, driving = false, stopped = calm.matches, finding = false;

function recall() { try { return localStorage.getItem('city'); } catch { return null; } }
function remember(c) { try { localStorage.setItem('city', c.name); } catch { /* a private window */ } }

// ---- The scene's side: what the road looks like in a city ----

const left = new Set('GB IE JP AU NZ IN PK BD LK NP ZA KE UG TZ ZM ZW MW MZ BW NA SZ LS MY SG TH ID HK MO BN CY MT JM TT BS BB GY SR MU FJ PG'.split(' '));
const skies = new Map(); // city number -> { sky, wind, until }

async function weather(c) {
  if (!c || skies.get(c.i)?.until > now()) return;
  skies.set(c.i, { ...skies.get(c.i), until: now() + 30 * 60000 });
  try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${c.lat}&lon=${c.lon}`);
    if (!r.ok) return;
    const hours = (await r.json()).properties.timeseries;
    const h = hours.reduce((a, b) => Math.abs(Date.parse(b.time) - now()) < Math.abs(Date.parse(a.time) - now()) ? b : a);
    const d = h.data.instant.details, s = h.data.next_1_hours ?? h.data.next_6_hours;
    // The road runs west in the evening: the wind from the south or north crosses it.
    skies.set(c.i, { sky: s?.summary.symbol_code, wind: d.wind_speed * Math.sin((d.wind_from_direction + 180 - 270) * Math.PI / 180), until: now() + 30 * 60000 });
    if (scene && !driving && c === shown().city) scene.show(stop());
  } catch { /* no weather: a clear sky */ }
}

/** The city the road is in: a stop of the route, or the visitor's own. */
const shown = () => home ? { city: mine, kind: 'home' } : leg;

function stop({ city: c, kind } = shown()) {
  const t = now();
  if (!c) return { cc: '', road: 'coast', deg: -5, track: 1, sky: 'fair_night', wind: 2, plate: '' };
  const s = skies.get(c.i);
  return {
    cc: c.cc, road: c.road, deg: height(t, c.lat, c.lon).deg, track: kind === 'home' ? track(t, c.lat, c.lon) : 1,
    sky: s?.sky, wind: s?.wind ?? 0, plate: c.name.length <= 12 ? c.name.toUpperCase() : c.name.split(/[\s-]/)[0].slice(0, 12).toUpperCase(),
  };
}

// The same sky in two colours, for before the scene is there (lib/core/sun.dart's table).
const SKY = [[-18, [3, 5, 11], [7, 11, 24]], [-10, [5, 8, 23], [13, 21, 48]], [-6, [11, 18, 54], [36, 53, 122]], [-4, [21, 33, 92], [85, 104, 181]],
  [-1, [37, 48, 106], [224, 122, 85]], [2, [46, 74, 140], [243, 161, 96]], [6, [60, 106, 174], [242, 197, 142]], [15, [58, 120, 194], [188, 214, 236]], [90, [47, 108, 184], [169, 203, 232]]];
function paintSky(deg) {
  const e = Math.max(-18, Math.min(90, deg)), i = Math.max(0, SKY.findIndex(k => k[0] >= e) - 1), a = SKY[i], b = SKY[i + 1], f = (e - a[0]) / (b[0] - a[0]);
  const mix = n => `rgb(${a[n].map((v, j) => Math.round(v + (b[n][j] - v) * f))})`;
  $('road').style.setProperty('--zenith', mix(1)); $('road').style.setProperty('--horizon', mix(2));
}

// ---- The sign ----

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const row = (cls, a, b) => el('div', `row ${cls}`, el('span', '', ...[a].flat()), b instanceof Node ? b : el('span', '', b ?? ''));
const button = (cls, act, ...kids) => { const b = el('button', cls, ...kids); b.type = 'button'; b.addEventListener('click', act); return b; };
const soon = new Intl.RelativeTimeFormat(me.locale, { numeric: 'auto' });
const day = (t, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(t);

/** The panel with the visitor's own city: a clock time, or that it is now. */
function yours() {
  const t = now(), b = blueHourFor(mine, t);
  const when = !b ? '' : b.now ? soon.format(0, 'second')
    : (day(b.start, mine.zone) === day(t, mine.zone) ? '' : soon.format(1, 'day') + ' ') + me.time(b.start, mine.zone);
  return button('you', () => go(true), el('span', '', me.say('you', { city: nameOf(mine) })), el('span', '', when));
}

function road() {
  const t = now(), stops = route(places, t, 4).slice(1);
  const head = leg.city ? row('city', nameOf(leg.city), me.time(t, leg.city.zone)) : row('city', me.say('sea'));
  const line = leg.city ? me.say(leg.kind === 'dawn' ? 'dawn' : 'now', { t: me.span(leg.until - t) }) : me.say('land', { t: me.span(leg.to - t) });
  return [head, el('p', 'now', line),
    ...stops.map(l => row('next', l.city ? [nameOf(l.city), ' ', el('i', '', me.country(l.city.cc))] : me.say('sea'), me.span(l.from - t))),
    ...(mine ? [yours()] : [find()])];
}

function own() {
  const t = now(), b = blueHourFor(mine, t);
  const line = !b ? me.say('none') : b.now ? me.say('now', { t: me.span(b.end - t) }) : me.say('yours', { time: me.time(b.start, mine.zone), t: me.span(b.start - t) });
  return [row('city', nameOf(mine), me.time(t, mine.zone)), el('p', 'now', line),
    finding ? find() : row('next', me.say('wrong'), button('', () => { finding = true; sign(); face.querySelector('input').focus(); }, me.say('change'))),
    button('you', () => go(false), el('span', '', me.say('back')), el('span', '', leg.city ? nameOf(leg.city) : me.say('sea')))];
}

const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
const index = places.map(c => [c, plain(c.name), plain(nameOf(c))]);

function find() {
  const box = el('div', 'find'), input = el('input'), out = el('div');
  let at = -1, hits = [];
  const take = c => { mine = c; remember(c); finding = false; home ? arrive() : go(true); };
  input.placeholder = me.say('type'); input.setAttribute('aria-label', me.say('type')); input.autocomplete = 'off'; input.spellcheck = false;
  const show = () => {
    const q = plain(input.value.trim());
    hits = q ? [...index.filter(x => x[1].startsWith(q) || x[2].startsWith(q)), ...index.filter(x => !x[1].startsWith(q) && !x[2].startsWith(q) && (x[1].includes(' ' + q) || x[2].includes(' ' + q)))].slice(0, 4).map(x => x[0]) : [];
    at = hits.length ? 0 : -1; mark();
    if (q && !hits.length) out.replaceChildren(el('p', '', me.say('missing')));
  };
  const mark = () => out.replaceChildren(...hits.map((c, i) => { const b = button('', () => take(c), el('span', '', nameOf(c)), el('i', '', me.country(c.cc))); b.setAttribute('aria-selected', i === at); return b; }));
  input.addEventListener('input', show);
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { at = (at + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; mark(); } }
    if (e.key === 'Enter' && hits[at]) take(hits[at]);
    if (e.key === 'Escape') { finding = false; sign(); }
  });
  box.append(input, out);
  return box;
}

/** Long words get smaller until they fit. */
function fit(e, from, least, watch = e) {
  for (let k = from; k >= least; k -= 0.1) { e.style.fontSize = `calc(var(--u) * ${k.toFixed(1)})`; if (watch.scrollWidth <= watch.clientWidth) break; }
}

function sign() {
  face.replaceChildren(...(home ? own() : road()));
  fit(face.querySelector('.city'), 4.5, 2.4);
  const cut = e => e.scrollWidth > e.clientWidth + 1;
  for (const r of face.querySelectorAll('.next')) if (cut(r.firstChild)) r.querySelector('i')?.remove(); // the city matters, its country less
  for (const r of face.querySelectorAll('.next, .you')) if (cut(r.firstChild)) fit(r, 2.05, 1.4, r.firstChild);
  const c = shown().city;
  body.classList.toggle('right', !!c && left.has(c.cc)); body.classList.toggle('left', !c || !left.has(c.cc));
}

// ---- Moving on ----

/** The road is in the shown city now: no drive, the picture simply changes. */
function arrive() {
  sign(); paintSky(stop().deg); scene?.show(stop()); weather(shown().city);
}

/** Drives to what is shown next; [change] makes it so when the tunnel hides it. */
function drive(to, change) {
  if (!scene || calm.matches || document.hidden) { change(); arrive(); return; }
  driving = true; body.classList.add('driving');
  const place = k => { pass.style.transform = `scale(${k})`; };
  scene.driveTo(stop(to), {
    onSign(k) { place(k); pass.style.opacity = Math.max(0, Math.min(1, (4.2 - k) / 1.6)); },
    onSwap() { change(); sign(); place(0); pass.style.opacity = 1; },
    onNext: place,
    onEnd() {
      pass.style.transform = pass.style.opacity = ''; driving = false; body.classList.remove('driving');
      if (stopped) scene.pause(true);
      paintSky(stop().deg); scene.show(stop()); weather(shown().city); tick();
    },
  });
}

function go(toMine) {
  if (driving) return;
  finding = false;
  const c = toMine ? mine : leg.city;
  weather(c);
  drive({ city: c, kind: toMine ? 'home' : leg.kind }, () => { home = toMine; });
}

let lastMinute = '';
function tick() {
  if (driving) return;
  const t = now();
  if (t >= leg.to) {
    const next = route(places, t, 1)[0];
    if (home) { leg = next; sign(); } else drive(next, () => { leg = next; });
    return;
  }
  const minute = Math.floor(t / 10000);
  if (minute !== lastMinute && !face.contains(document.activeElement?.closest?.('.find') ?? null)) {
    lastMinute = minute; sign(); scene?.show(stop());
    weather(shown().city); if (leg.to - t < 3 * 60000) weather(route(places, t, 2)[1]?.city); // the next city's, before the road gets there
  }
}

// ---- The foot, and the start ----

if (me.lang !== 'en') document.title = me.say('line'); // in English the page's own title stands, the one a search shows
if (['ar', 'es', 'fr', 'id', 'pt', 'ru'].includes(me.lang)) $('brand').href = `../blue-hour/${me.lang}/`;
document.documentElement.lang = me.lang; document.documentElement.dir = me.rtl ? 'rtl' : 'ltr';
$('line').textContent = me.say('line'); $('what').textContent = me.say('what'); $('credits').textContent = me.say('credits');
const play = $('play');
play.textContent = me.say('play');
play.href = `https://play.google.com/store/apps/details?id=com.carthage.bluehour&hl=${me.locale}&referrer=${encodeURIComponent('utm_source=bluehournow&utm_medium=web&utm_campaign=blue_hour_now')}`;

const send = $('send'), roll = $('roll');
send.textContent = me.say('send');
send.addEventListener('click', async () => {
  const c = leg.city, url = location.origin + location.pathname, text = c ? me.say('share', { city: nameOf(c) }) : me.say('line');
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ text, url }); return; }
    await navigator.clipboard.writeText(`${text} ${url}`);
    send.textContent = me.say('copied'); setTimeout(() => { send.textContent = me.say('send'); }, 2500);
  } catch { /* they closed the share sheet */ }
});

const rollWord = () => { roll.textContent = me.say(stopped ? 'go' : 'stop'); };
roll.hidden = calm.matches; rollWord(); size();
roll.addEventListener('click', () => { stopped = !stopped; scene?.pause(stopped); rollWord(); });

arrive(); tick(); setInterval(tick, 1000);
function size() {
  if (!driving && !finding) sign();
  const act = document.querySelector('.act');
  act.style.zoom = ''; // the two buttons share the words' width
  if (act.scrollWidth > act.clientWidth) act.style.zoom = act.clientWidth / act.scrollWidth;
}
addEventListener('resize', size);
document.fonts.ready.then(size);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });

window.blueHourPage = {
  host: $('road'), first: stop(),
  ready(s) { scene = s; scene.show(stop()); if (stopped) scene.pause(true); body.classList.add('drawn'); },
};
const s = document.createElement('script'); s.src = 'scene/flutter_bootstrap.js'; s.async = true; document.body.append(s);
