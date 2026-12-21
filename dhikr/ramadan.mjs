// The countdown to Ramadan: the days left on the calendar, the time left to the first Fajr in a city, and a moon for every night
// still to come, each as it will be that evening. In Ramadan it turns to iftar and suhoor. With ?at=2027-02-07T18:00:00Z it shows
// that moment. The dates are the printed Umm al-Qura ones (build.py); a country that starts a day later can be chosen.
import { chooser, cities } from './city.mjs';
import { count, months, nights, plus, state } from './days.mjs';
import { phase } from './moon.mjs';
import { times } from './times.mjs';

const box = document.querySelector('#ramadan'), T = JSON.parse(box.querySelector('script').textContent), $ = s => box.querySelector(s), lang = document.documentElement.lang, tongue = { ar: 'ar-u-nu-latn', en: 'en-GB' }[lang] ?? lang;
const asked = new URLSearchParams(location.search).get('at'), opened = Date.now(), now = () => (asked ? Date.parse(asked) + Date.now() - opened : Date.now()), fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
const place = await cities(T.cities); let here = place.start, late = null, shown = '';

const dateIn = (zone, t) => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t), clock = (t, zone) => new Intl.DateTimeFormat(navigator.language, { hour: 'numeric', minute: '2-digit', timeZone: zone }).format(t);
const long = d => new Intl.DateTimeFormat(tongue, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)), short = d => new Intl.DateTimeFormat(tongue, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(d));
const unit = (n, u) => new Intl.NumberFormat(tongue, { style: 'unit', unit: u, unitDisplay: 'long' }), both = list => new Intl.ListFormat(tongue, { type: 'unit', style: 'short' }).format(list), say = (n, u) => unit(n, u).format(n);
/** A number and its word apart: "51", "days". Arabic has one word for two, and then there is no number. */
function apart(n, u) { const p = unit(n, u).formatToParts(n), w = p.filter(x => x.type === 'unit').map(x => x.value).join(''); return p.some(x => x.type === 'integer') ? [String(n), w] : ['', w]; }
const prayers = (day, c, ramadan = true) => { const [y, m, d] = day.split('-').map(Number); return times({ y, m, d }, c.lat, c.lon, c.cc, { ramadan }); };

/** The moon of an evening: its lit part, as seen from the north or the south of the world. */
function moon(day, c, r = 13) {
  const e = phase(Date.parse(day) + (18 - c.lon / 15) * 36e5), young = e < 180, a = young ? e : 360 - e, x = Math.abs(r * Math.cos((a * Math.PI) / 180)).toFixed(2), right = young === c.lat >= 0;
  return { lit: `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${x} ${r} 0 0 ${a < 90 ? 0 : 1} 0 ${-r}Z`, flip: right ? 1 : -1, share: (1 - Math.cos((a * Math.PI) / 180)) / 2 };
}
const STAR = 'M' + Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 10.3 : 13.5, a = (i * Math.PI) / 8; return `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`; }).join('L') + 'Z';

function sky(s, today) {
  const sheet = $('.nights'), end = s.kind === 'before' ? s.first : s.eid, list = nights(today, end); sheet.hidden = list.length > 63; if (sheet.hidden) return;
  const begin = { en: 0, ar: 6 }[lang] ?? 1, lead = (new Date(today).getUTCDay() - begin + 7) % 7, week = i => new Intl.DateTimeFormat(tongue, { weekday: lang === 'ar' ? 'long' : 'short', timeZone: 'UTC' }).format(Date.UTC(2027, 1, 7 + begin + i)).replace(/^ال/, ''), num = d => +d.slice(8);
  const month = d => new Intl.DateTimeFormat(tongue, { month: 'short', timeZone: 'UTC' }).format(new Date(d)), cell = (d, art, cls, i) => `<li class="${cls}"${i === 0 && lead ? ` style="grid-column-start:${lead + 1}"` : ''}><svg viewBox="-15 -15 30 30">${art}</svg><span>${num(d)}${i === 0 || num(d) === 1 ? ` <i>${month(d)}</i>` : ''}</span></li>`;
  const art = d => { const m = moon(d, here); return `<circle r="13"/>${m.share > 0.004 ? `<path d="${m.lit}" transform="scale(${m.flip} 1)"/>` : ''}`; };
  $('.moons').innerHTML = [...Array(7).keys()].map(i => `<li class="wd${(begin + i) % 7 === 5 ? ' fri' : ''}">${week(i)}</li>`).join('') + list.map((n, i) => cell(n.day, art(n.day), (i ? '' : 'tonight ') + (n.friday ? 'fri' : ''), i)).join('') + cell(end, `<path d="${STAR}"/>`, 'first', -1);
  $('.moonline').textContent = s.kind === 'before' ? (today >= s.shaban ? T.m8 : T.m7) : ''; sheet.setAttribute('aria-label', `${T.moons}: ${list.length}`);
}

function choices(s) {
  const row = $('.starts'); row.hidden = s.kind !== 'before' || s.year !== 0; if (row.hidden) return;
  const plain = plus(s.first, -(late ?? T.late[here.cc] ?? 0)); row.querySelectorAll('button').forEach((b, i) => { b.textContent = short(plus(plain, i)); b.setAttribute('aria-pressed', String(i === (late ?? T.late[here.cc] ?? 0))); });
}

/** What the clock runs to: the first Fajr, or in Ramadan the next iftar or the next Fajr. */
function target(s, today, t) {
  if (s.kind === 'before') { const p = prayers(s.first, here); return p && [p.fajr, T.clock]; }
  const p = prayers(today, here); if (!p) return null; if (t < p.fajr) return [p.fajr, T.suhoor]; if (t < p.maghrib) return [p.maghrib, T.iftar];
  const next = plus(today, 1), q = next < s.eid && prayers(next, here); return q && [q.fajr, T.suhoor];
}

function tick() {
  const t = now(), today = dateIn(here.zone, t), s = state(today, T.years, late ?? T.late[here.cc] ?? 0, T.eids[here.cc] ?? 0); if (!s) { box.hidden = true; return; }
  const key = [today, here.label, late].join('|');
  if (key !== shown) {
    shown = key; const before = s.kind === 'before', [n, word] = apart(s.n, 'day');
    $('.pre').textContent = before ? T.pre : T.dpre; $('.big').textContent = before ? n || word : fill(T.dbig, { n: s.n }); $('.post').textContent = before ? (n ? fill(T.post, { u: word }) : '') : T.dpost;
    $('.when').textContent = before ? fill(T.when, { first: long(s.first) }) : ''; const w = Math.floor(s.n / 7), d = s.n % 7, m = months(today, s.first), row = (k, v) => { const e = $(`.${k}`); e.hidden = !v; e.querySelector('dd').textContent = v || ''; };
    row('weeks', before && w ? both([say(w, 'week'), ...(d ? [say(d, 'day')] : [])]) : ''); row('months', before && m.months ? both([say(m.months, 'month'), ...(m.days ? [say(m.days, 'day')] : [])]) : ''); row('fridays', before ? String(nights(today, s.first).filter(x => x.friday).length) : '');
    row('eid', s.year === 0 && !(here.cc in T.eids) ? fill(T.or, { a: short(s.eid), b: short(plus(s.eid, 1)) }) : short(s.eid)); sky(s, today); choices(s);
  }
  const to = target(s, today, t), cells = [...$('.clock').children]; $('.to').hidden = $('.clock').hidden = !to; if (!to) return;
  $('.to').textContent = fill(to[1], { a: clock(to[0], here.zone), city: here.name }); let left = Math.max(0, Math.floor((to[0] - t) / 1000)); const v = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
  ['day', 'hour', 'minute', 'second'].forEach((u, i) => { const b = cells[i].querySelector('b'), l = cells[i].querySelector('span'); b.textContent = i ? String(v[i]).padStart(2, '0') : v[i]; l.textContent = apart(v[i], u)[1]; }); cells[0].hidden = !v[0];
}

/** Today's count as a picture to send: a leaf of the page with tonight's moon. */
async function picture() {
  const W = 1080, H = 1350, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d'), today = dateIn(here.zone, now()), s = state(today, T.years, late ?? T.late[here.cc] ?? 0, T.eids[here.cc] ?? 0);
  const head = lang === 'ar' ? 'Tajawal' : 'Amiri', read = lang === 'ar' ? 'Tajawal' : 'Alegreya Sans'; await Promise.all([`700 60px ${head}`, `700 60px "${read}"`, `400 60px "${read}"`, '700 60px "Alegreya Sans"', '700 60px Amiri'].map(f => document.fonts.load(f, 'ذكر Dhikr 0')));
  g.fillStyle = '#17213F'; g.fillRect(0, 0, W, H); g.strokeStyle = '#C9A75A'; g.lineWidth = 2; g.strokeRect(34, 34, W - 68, H - 68); g.lineWidth = 6; g.strokeRect(48, 48, W - 96, H - 96);
  for (const [x, y] of [[92, 92], [W - 92, 92], [92, H - 92], [W - 92, H - 92]]) { g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 19, 0, 7); g.stroke(); g.fillStyle = '#C9A75A'; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); }
  const m = moon(today, here, 13); g.save(); g.translate(W / 2, 330); g.scale(11, 11); g.fillStyle = '#22305A'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.lineWidth = 0.12; g.stroke(); g.scale(m.flip, 1); g.fillStyle = '#F0E3BF'; if (m.share > 0.004) g.fill(new Path2D(m.lit)); g.restore();
  g.textAlign = 'center'; g.direction = document.documentElement.dir || 'ltr'; const line = (text, y, font, size, ink) => { g.fillStyle = ink; do g.font = `${font.replace('#', size--)}`; while (g.measureText(text).width > W - 190 && size > 20); g.fillText(text, W / 2, y); }, txt = k => $(k).textContent;
  if (txt('.pre')) line(txt('.pre'), 610, `700 #px ${head}`, 66, '#D6B566'); line(txt('.big'), 890, '700 #px "Alegreya Sans"', /^\d/.test(txt('.big')) ? 320 : 170, '#F0E3BF'); if (txt('.post')) line(txt('.post'), 1000, `700 #px ${head}`, 66, '#D6B566');
  line(long(s.kind === 'before' ? s.first : today), 1106, `400 #px "${read}"`, 44, '#E9DFC4'); line(T.sign, 1222, '700 #px "Alegreya Sans"', 36, '#C9A75A');
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png')), file = new File([blob], `ramadan-${today}.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}

chooser($('#place'), $('#places'), place, c => { here = c; late = null; $('.note').textContent = ''; tick(); }, typed => { $('.note').textContent = T.miss.replace('{}', typed); });
$('.starts').addEventListener('click', e => { const i = [...$('.starts').querySelectorAll('button')].indexOf(e.target); if (i >= 0) { late = i; tick(); } });
$('[name=picture]').addEventListener('click', picture);
tick(); box.removeAttribute('data-late'); setInterval(tick, 1000);
