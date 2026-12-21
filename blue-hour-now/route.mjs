// Where blue hour is. The app's own sun (lib/core/sun.dart, NOAA's short
// formulas) and the app's own blue hour: the sun 4 to 6 degrees under the horizon.

const RAD = Math.PI / 180, MIN = 60000, DAY = 864e5;
const HIGH = -4, LOW = -6;

// What browsers still call some zones, and what the list calls them.
const OLD = {
  'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon',
  'Europe/Kiev': 'Europe/Kyiv', 'America/Buenos_Aires': 'America/Argentina/Buenos_Aires', 'America/Cordoba': 'America/Argentina/Cordoba',
  'America/Catamarca': 'America/Argentina/Catamarca', 'America/Jujuy': 'America/Argentina/Jujuy', 'America/Mendoza': 'America/Argentina/Mendoza',
  'America/Indianapolis': 'America/Indiana/Indianapolis', 'America/Louisville': 'America/Kentucky/Louisville', 'America/Godthab': 'America/Nuuk',
  'America/Coral_Harbour': 'America/Atikokan', 'Atlantic/Faeroe': 'Atlantic/Faroe', 'Africa/Asmera': 'Africa/Asmara',
  'Pacific/Truk': 'Pacific/Chuuk', 'Pacific/Ponape': 'Pacific/Pohnpei', 'Pacific/Enderbury': 'Pacific/Kanton',
};

export function load({ zones, roads, cities }) {
  return cities.map(([name, cc, lat, lon, z, r, pop], i) => ({ i, name, cc, lat, lon, zone: zones[z], road: roads[r], pop }));
}

function sun(t) {
  const n = t / DAY + 2440587.5 - 2451545;
  const g = (357.528 + 0.9856003 * n) * RAD;
  const lambda = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  return {
    dec: Math.asin(Math.sin(eps) * Math.sin(lambda)),
    ra: Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)),
    sid: (18.697374558 + 24.06570982441908 * n) * 15,
  };
}

function over(s, lat, lon) {
  const h = ((s.sid + lon) % 360) * RAD - s.ra, a = lat * RAD;
  const up = Math.sin(a) * Math.sin(s.dec) + Math.cos(a) * Math.cos(s.dec) * Math.cos(h);
  return { deg: Math.asin(Math.max(-1, Math.min(1, up))) / RAD, falling: Math.sin(h) > 0 };
}

/** The sun's height in degrees at a place, and whether it is past its noon. */
export const height = (t, lat, lon) => over(sun(t), lat, lon);

const within = (p, kind) => p.deg <= HIGH && p.deg > LOW && p.falling === (kind === 'dusk');

/** The blue hour a place is in at [t], or its next one within a day: 'dusk' or 'dawn'. Null when the sun never gets there. */
export function passages(place, t, kind) {
  const inside = x => within(height(x, place.lat, place.lon), kind);
  const edge = (from, to, state) => { // the second where it stops being [state]
    while (to - from > 1000) { const m = (from + to) / 2; inside(m) === state ? from = m : to = m; }
    return to;
  };
  let start;
  if (inside(t)) {
    let x = t;
    while (inside(x)) x -= 2 * MIN;
    start = edge(x, x + 2 * MIN, false);
  } else {
    let x = t;
    while (!inside(x)) { x += 2 * MIN; if (x > t + DAY + 20 * MIN) return null; }
    start = edge(x - 2 * MIN, x, false);
  }
  let end = start + 1000;
  while (inside(end)) end += 2 * MIN;
  return { start, end: edge(end - 2 * MIN, end, true) };
}

const STAY = 14 * MIN; // long northern dusks: the road moves on before they end

function pick(places, t, past) {
  const s = sun(t), few = past.slice(-5).map(c => c.cc), been = new Set(past.map(c => c.i));
  // An evening before a morning; a country again only after three others, or at least after one.
  for (const [kind, least, gap] of [['dusk', 4, 3], ['dusk', 4, 1], ['dusk', 2, 1], ['dawn', 4, 3], ['dawn', 2, 1]]) {
    let best = null, top = -1;
    for (const c of places) {
      if (few.slice(-gap).includes(c.cc) || been.has(c.i) || !within(over(s, c.lat, c.lon), kind)) continue;
      const p = passages(c, t, kind), left = (p.end - t) / MIN;
      if (left < least) continue;
      // A name people know, some time to look at it, and not the same country again.
      const score = Math.log10(c.pop + 1) + 0.08 * Math.min(left, 9) - (few.includes(c.cc) ? 1.2 : 0);
      if (score > top) { top = score; best = { city: c, kind, from: t, to: Math.min(p.end, t + STAY), start: p.start, until: p.end }; }
    }
    if (best) return best;
  }
  return null;
}

/** Blue hour is over open water: the road waits by the sea until it comes to land. */
function sea(places, t, past) {
  for (let x = t + MIN; x < t + 3 * 60 * MIN; x += MIN) {
    if (pick(places, x, past)) return { city: null, kind: 'sea', from: t, to: x, start: t, until: x };
  }
  return null;
}

let kept = { day: null, places: null, legs: [] };

/** The stop at [t] and the [n] - 1 after it. Rolled from midnight UTC, so everyone looking at one moment sees one city. */
export function route(places, t, n) {
  const day = Math.floor(t / DAY) * DAY;
  if (kept.day !== day || kept.places !== places) kept = { day, places, legs: [] };
  const legs = kept.legs;
  let i = legs.findIndex(l => l.to > t);
  while (i < 0 || legs.length < i + n) {
    const from = legs.at(-1)?.to ?? day, past = legs.slice(-40).map(l => l.city).filter(Boolean);
    const next = pick(places, from, past) ?? sea(places, from, past);
    if (!next) break;
    if (next.kind === 'sea' && next.to - next.from < 4 * MIN && legs.length) legs.at(-1).to = next.to;
    else legs.push(next);
    if (i < 0 && legs.at(-1).to > t) i = legs.length - 1;
  }
  return i < 0 ? [] : legs.slice(i, i + n);
}

/** When evening blue hour reaches a place: { start, end, now }, or null if not within a day. */
export function blueHourFor(place, t) {
  const p = passages(place, t, 'dusk');
  return p && { ...p, now: p.start <= t };
}

/** The biggest listed city of a time zone. */
export function cityForZone(places, zone) {
  const z = OLD[zone] ?? zone;
  return places.filter(c => c.zone === z).sort((a, b) => b.pop - a.pop)[0] ?? null;
}

/** Where the sun is along its day's arc: 0 at sunrise, 1 at sunset, as the scene asks for it. */
export function track(t, lat, lon) {
  const s = sun(t), a = lat * RAD;
  const half = Math.acos(Math.max(-1, Math.min(1, -Math.tan(a) * Math.tan(s.dec))));
  const h = ((s.sid + lon) * RAD - s.ra) % (2 * Math.PI);
  const from = h > Math.PI ? h - 2 * Math.PI : h < -Math.PI ? h + 2 * Math.PI : h; // from noon
  return half ? Math.max(0, Math.min(1, 0.5 + from / (2 * half))) : from > 0 ? 1 : 0;
}
