// The qibla page: the app's compass (lib/features/prayer_times/presentation/pages/qibla_page.dart), for a city or for where the
// visitor is. On a phone it follows the phone's own compass; without one, the sun's mark on the ring does the work.
// With ?at=2027-06-21T12:30:00Z it shows that moment.
import { declination, distance, headingOf, overKaaba, sunAt, sunToday, turnTo, yearOf } from './compass.mjs';
import { qibla } from './times.mjs';

const { load, cityForZone } = await import('/blue-hour-now/route.mjs'), lang = document.documentElement.lang, box = document.querySelector('#qibla'), T = JSON.parse(box.querySelector('script').textContent), $ = s => box.querySelector(s);
const asked = new URLSearchParams(location.search).get('at'), now = () => (asked ? Date.parse(asked) : Date.now()), json = async f => (await fetch('/blue-hour-now/' + f)).json(), [list, names] = await Promise.all([json('places.json'), lang === 'en' ? [] : json(`names/${lang}.json`)]);
const known = new Set(T.cities.map(c => c[0])), places = [...T.cities.map(([name, lat, lon, zone, cc]) => ({ name, en: name, lat, lon, zone, cc, pop: 1e9 })), ...load(list).map((c, i) => ({ ...c, name: names[i] || c.name, en: c.name })).filter(c => !known.has(c.name)).sort((a, b) => b.pop - a.pop)];
const country = new Intl.DisplayNames([lang], { type: 'region' }), named = new Map(); for (const c of places) { const n = `${c.name}${lang === 'ar' ? '،' : ','} ${country.of(c.cc)}`; if (!named.has(n)) named.set(n, c); }
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, num = (x, d = 0) => new Intl.NumberFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { maximumFractionDigits: d, minimumFractionDigits: d }).format(x), fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const clock = (t, z) => new Intl.DateTimeFormat(navigator.language, { hour: 'numeric', minute: '2-digit', timeZone: z }).format(Math.round(t / 6e4) * 6e4), day = (t, z) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: z }).format(t);

const first = cityForZone(load(list), zone), start = named.get([...named].find(([, c]) => c.zone === zone && (!first || c.en === first.name || T.cities.some(k => k[0] === c.name && k[3] === zone)))?.[0]) ?? places.find(c => c.en === first?.name) ?? places[0];
let here = { ...start, label: [...named].find(([, c]) => c === start)[0] }, heading = null, live = false, felt = 0, was = false;

/** Midnight of the day it is in [z], as a moment. */
function midnight(t, z) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(t).map(x => [x.type, +x.value])); return t - ((p.hour * 60 + p.minute) * 60 + p.second) * 1000 - (t % 1000); }

function show() {
  const t = now(), q = qibla(here.lat, here.lon), d = declination(here.lat, here.lon, yearOf(t)), s = sunAt(t, here.lat, here.lon), up = s.alt > 3, turn = live && heading !== null ? turnTo(q, heading) : null, facing = turn !== null && Math.abs(turn) <= T.near;
  $('.rose').style.transform = `rotate(${live && heading !== null ? -heading : 0}deg)`; $('.line').setAttribute('transform', `rotate(${q} 150 150)`); $('.sun').setAttribute('transform', `rotate(${s.az} 150 150)`); $('.sun').style.opacity = up ? 1 : 0; box.classList.toggle('facing', facing);
  $('.deg').textContent = `${num(q, 1)}°`; $('.far').textContent = fill(T.far, { km: num(distance(here.lat, here.lon)) }); $('.magnetic').textContent = fill(T.magnetic, { d: num((((q - d) % 360) + 360) % 360) });
  const r = Math.round(Math.abs(turn ?? 0)); $('.turn').textContent = facing ? T.facing : turn !== null ? fill(turn > 0 ? T.right : T.left, { d: num(r) }) : up ? sunLine(turnTo(q, s.az)) : T.night;
  if (facing && !was) navigator.vibrate?.(40); was = facing; if (Math.abs(t - felt) < 2e4 && here.said) return; felt = t; here.said = true;
  const from = midnight(t, here.zone), x = sunToday(from, from + 864e5, here.lat, here.lon, q), over = overKaaba(t); $('.toward').textContent = x.toward ? fill(T.toward, { a: clock(x.toward, here.zone) }) : T.notoward; $('.away').textContent = x.away ? fill(T.away, { a: clock(x.away, here.zone) }) : '';
  $('.over').textContent = fill(sunAt(over, here.lat, here.lon).alt > 1 ? T.over : T.overnight, { a: day(over, here.zone), b: clock(over, here.zone) });
}
const sunLine = a => (Math.abs(a) <= T.near ? T.sunnow : fill(a > 0 ? T.sunright : T.sunleft, { d: num(Math.abs(a)) }));

const input = $('#place'), plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim(), say = s => { $('.note').textContent = s; };
$('#places').append(...[...named.keys()].map(value => Object.assign(document.createElement('option'), { value })));
function take() { const typed = input.value.trim(), q = plain(typed), hit = q && ([...named.keys()].find(n => plain(n).startsWith(q)) ?? [...named].find(([, c]) => plain(c.en).startsWith(q))?.[0]); if (hit) { here = { ...named.get(hit), label: hit }; say(''); } else if (q && q !== plain(here.label)) say(T.miss.replace('{}', typed)); input.value = here.label; show(); }
input.addEventListener('focus', () => { input.value = ''; }); input.addEventListener('blur', take); input.addEventListener('input', () => { if (named.has(input.value)) input.blur(); }); input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });

/** Where the visitor is, from the browser and only in the browser. */
const locate = () => new Promise(ok => { if (!navigator.geolocation) { say(T.noplace); ok(); return; } say(T.looking); navigator.geolocation.getCurrentPosition(p => { here = { lat: p.coords.latitude, lon: p.coords.longitude, zone, label: T.here }; input.value = T.here; say(''); show(); ok(); }, () => { say(T.noplace); ok(); }, { maximumAge: 6e5, timeout: 15000 }); });
$('[name=locate]').addEventListener('click', locate);

function feel(e) {
  const h = headingOf(e, screen.orientation?.angle ?? window.orientation ?? 0); if (!h) return; const t = h.deg + declination(here.lat, here.lon, yearOf(now())); heading = heading === null ? t : (heading + turnTo(t, heading) * 0.25 + 360) % 360;
  if (!live) { live = true; $('[name=live]').hidden = true; const d = $('.dial').getBoundingClientRect(); if (d.top < 0 || d.bottom + 60 > innerHeight) $('.dial').scrollIntoView({ block: 'center' }); } say(h.flat ? T.wander : T.flat); show();
}
$('[name=live]').addEventListener('click', async () => {
  let may = true; try { if (typeof DeviceOrientationEvent.requestPermission === 'function') may = (await DeviceOrientationEvent.requestPermission()) === 'granted'; } catch { may = false; } // iPhones ask, and Chrome since 2026
  if (may) addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', feel);
  await locate(); setTimeout(() => { if (!live) say(T.nocompass); }, may ? 2500 : 0);
});
$('[name=live]').hidden = !('DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches);
input.value = here.label; show(); box.removeAttribute('data-late'); setInterval(show, 10000);
