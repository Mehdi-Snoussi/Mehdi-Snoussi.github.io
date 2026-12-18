// The day's times on a mosque board, for the large city of the visitor's own time zone, by the method the app would pick
// there; and the night pages, from Isha to Fajr, as in the app. With ?at=2027-06-21T22:30:00Z it shows that moment.
import { times, nightOf, methodOf, METHODS } from './times.mjs';

const { load, cityForZone } = await import('/blue-hour-now/route.mjs');
const root = document.documentElement, $ = s => document.querySelector(s), lang = root.lang;
const asked = new URLSearchParams(location.search).get('at'), now = () => (asked ? new Date(asked) : new Date());
const json = async f => (await fetch('/blue-hour-now/' + f)).json(), [list, names] = await Promise.all([json('places.json'), lang === 'en' ? [] : json(`names/${lang}.json`)]);
const places = load(list).map((c, i) => ({ ...c, name: names[i] || c.name, en: c.name })).sort((a, b) => b.pop - a.pop);
const country = new Intl.DisplayNames([lang], { type: 'region' }), named = new Map();
for (const c of places) { const n = `${c.name}${lang === 'ar' ? '،' : ','} ${country.of(c.cc)}`; if (!named.has(n)) named.set(n, c); }

/** The date it is now in [zone], as { y, m, d }. */
const dateIn = (zone, t) => { const [y, m, d] = new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(t).split('-').map(Number); return { y, m, d }; };
const clock = (t, zone) => new Intl.DateTimeFormat(navigator.language, { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(t);
const ramadan = t => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).format(t).startsWith('9'); } catch { return false; } };

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, mine = cityForZone(places, zone) ?? places.find(c => c.en === 'London');
let name = [...named].find(([, c]) => c === mine)[0];

function pages() { // night pages: the visitor's own Isha to their own Fajr
  const t = now(), day = times(dateIn(zone, t), mine.lat, mine.lon, mine.cc, { ramadan: ramadan(t) });
  const night = day ? t < day.fajr || t >= day.isha : t.getHours() >= 21 || t.getHours() < 5, was = root.classList.contains('night');
  root.classList.toggle('night', night); if (was !== night) dispatchEvent(new Event('night'));
}
pages(); setInterval(pages, 60000);

const board = $('#board');
if (board) {
  const box = $('#city'), rows = [...board.querySelectorAll('[data-prayer]')], ORDER = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  $('#cities').append(...[...named.keys()].map(value => Object.assign(document.createElement('option'), { value })));
  const show = () => {
    const c = named.get(name), t = now(), how = { ramadan: ramadan(t) }, day = times(dateIn(c.zone, t), c.lat, c.lon, c.cc, how);
    const next = day && ORDER.find(p => day[p] > t);
    for (const r of rows) { const p = r.dataset.prayer; r.querySelector('dd').textContent = day ? clock(day[p], c.zone) : '–'; r.toggleAttribute('data-next', p === next); }
    $('#method').textContent = day ? board.dataset.method.replace('{}', METHODS[methodOf(c.cc)].name) : board.dataset.none;
    const third = $('#third');
    if (third) { const back = day && t < day.fajr, d = dateIn(c.zone, back ? new Date(t - 864e5) : t), n = nightOf(d, c.lat, c.lon, c.cc, how); if (n) third.textContent = board.dataset.third.replace('{a}', clock(n.third, c.zone)).replace('{b}', clock(n.fajr, c.zone)).replace('{m}', clock(n.maghrib, c.zone)); else third.textContent = ''; }
  };
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  const take = () => { const asked = box.value.trim(), q = plain(asked), hit = q && ([...named.keys()].find(n => plain(n).startsWith(q)) ?? [...named].find(([, c]) => plain(c.en).startsWith(q))?.[0]); if (hit) name = hit; box.value = name; show(); if (q && !hit) $('#method').textContent = board.dataset.miss.replace('{}', asked); };
  box.value = name; show(); board.hidden = false; setInterval(show, 30000);
  box.addEventListener('focus', () => { box.value = ''; }); box.addEventListener('blur', take);
  box.addEventListener('input', () => { if (named.has(box.value)) box.blur(); }); box.addEventListener('keydown', e => { if (e.key === 'Enter') box.blur(); });
}
