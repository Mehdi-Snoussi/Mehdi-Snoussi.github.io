// The app's own prayer times, in a browser: adhan_dart's sums (Meeus, Astronomical Algorithms) with the choices
// Dhikr makes (prayer_repository_impl.dart, regional_defaults.dart). page/test/times.test.mjs holds it to the app.

const R = Math.PI / 180, MIN = 6e4, DAY = 864e5;
const turn = a => a - 360 * Math.floor(a / 360), one = a => a - Math.floor(a), half = a => (a >= -180 && a <= 180 ? a : a - 360 * Math.round(a / 360));

export function sunOf(jd) {
  const T = (jd - 2451545) / 36525, l0 = turn(280.4664567 + 36000.76983 * T + 0.0003032 * T * T), lp = turn(218.3165 + 481267.8813 * T);
  const node = turn(125.04452 - 1934.136261 * T + 0.0020708 * T * T + T ** 3 / 450000), M = turn(357.52911 + 35999.05029 * T - 0.0001537 * T * T) * R;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const O = (125.04 - 1934.136 * T) * R, lambda = turn(l0 + C - 0.00569 - 0.00478 * Math.sin(O)) * R;
  const e0 = 23.439291 - 0.013004167 * T - 1.639e-7 * T * T + 5.036e-7 * T ** 3, eps = (e0 + 0.00256 * Math.cos(O)) * R;
  const theta = turn(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - T ** 3 / 38710000);
  const psi = (-17.2 * Math.sin(node * R) - 1.32 * Math.sin(2 * l0 * R) - 0.23 * Math.sin(2 * lp * R) + 0.21 * Math.sin(2 * node * R)) / 3600;
  const de = (9.2 * Math.cos(node * R) + 0.57 * Math.cos(2 * l0 * R) + 0.1 * Math.cos(2 * lp * R) - 0.09 * Math.cos(2 * node * R)) / 3600;
  return { dec: Math.asin(Math.sin(eps) * Math.sin(lambda)) / R, ra: turn(Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) / R), sid: theta + psi * Math.cos((e0 + de) * R) };
}
const between = (y2, y1, y3, n, wrap = x => x) => { const a = wrap(y2 - y1), b = wrap(y3 - y2); return y2 + (n / 2) * (a + b + n * (b - a)); };

/** One day's sun at a place: transit and the hour it stands at an angle, in hours of UTC from that day's midnight. */
function solar(day, lat, lon) {
  const jd = day / DAY + 2440587.5, s = sunOf(jd), p = sunOf(jd - 1), n = sunOf(jd + 1), m0 = one((s.ra - lon - s.sid) / 360);
  const ra = m => turn(between(s.ra, p.ra, n.ra, m, turn)), dec = m => between(s.dec, p.dec, n.dec, m);
  const at = (angle, after) => {
    const c = (Math.sin(angle * R) - Math.sin(lat * R) * Math.sin(s.dec * R)) / (Math.cos(lat * R) * Math.cos(s.dec * R));
    const h0 = Math.abs(c) > 1 ? NaN : Math.acos(c) / R, m = after ? m0 + h0 / 360 : m0 - h0 / 360, d = dec(m), H = turn(s.sid + 360.985647 * m) + lon - ra(m);
    const alt = Math.asin(Math.sin(lat * R) * Math.sin(d * R) + Math.cos(lat * R) * Math.cos(d * R) * Math.cos(H * R)) / R;
    return (m + (alt - angle) / (360 * Math.cos(d * R) * Math.cos(lat * R) * Math.sin(H * R))) * 24;
  };
  const transit = (m0 + half(turn(s.sid + 360.985647 * m0) + lon - ra(m0)) / -360) * 24;
  return { transit, at, asr: f => at(Math.atan(1 / (f + Math.tan(Math.abs(lat - s.dec) * R))) / R, true) };
}

// Fajr angle, Isha angle or minutes after Maghrib, the minutes each authority adds, and whether it rounds up (adhan_dart's presets).
export const METHODS = {
  muslim_world_league: { name: 'Muslim World League', fajr: 18, isha: 17, add: { dhuhr: 1 } },
  isna: { name: 'ISNA', fajr: 15, isha: 15, add: { dhuhr: 1 } },
  egyptian: { name: 'Egyptian Survey Authority', fajr: 19.5, isha: 17.5, add: { dhuhr: 1 } },
  umm_al_qura: { name: 'Umm al-Qura, Makkah', fajr: 18.5, after: 90, add: {} },
  karachi: { name: 'University of Karachi', fajr: 18, isha: 18, add: { dhuhr: 1 } },
  singapore: { name: 'Singapore', fajr: 20, isha: 18, up: true, add: { dhuhr: 1 } },
  indonesia: { name: 'Kemenag, Indonesia', fajr: 20, isha: 18, up: true, add: { fajr: 2, sunrise: -4, dhuhr: 3, asr: 2, maghrib: 3, isha: 2 } },
  malaysia: { name: 'JAKIM, Malaysia', fajr: 18, isha: 18, up: true, add: { fajr: 1, dhuhr: 2, asr: 1, maghrib: 1, isha: 1 } },
  turkiye: { name: 'Diyanet, Türkiye', fajr: 18, isha: 17, add: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 } },
  dubai: { name: 'Dubai', fajr: 18.2, isha: 18.2, add: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
  kuwait: { name: 'Kuwait', fajr: 18, isha: 17.5, add: {} },
  qatar: { name: 'Qatar', fajr: 18, after: 90, add: {} },
  morocco: { name: 'Morocco', fajr: 19, isha: 17, add: { sunrise: -3, dhuhr: 5, maghrib: 5 } },
  tunisia: { name: 'Tunisia', fajr: 18, isha: 18, add: {} },
  jordan: { name: 'Jordan', fajr: 18, isha: 18, add: { maghrib: 5 } },
  russia: { name: 'Muslims of Russia', fajr: 16, isha: 15, add: {} },
  tehran: { name: 'University of Tehran', fajr: 17.7, isha: 14, maghrib: 4.5, add: {} },
};
const OF = { SA: 'umm_al_qura', AE: 'dubai', KW: 'kuwait', QA: 'qatar', EG: 'egyptian', SD: 'egyptian', LY: 'egyptian', MA: 'morocco', TN: 'tunisia', JO: 'jordan', RU: 'russia', TR: 'turkiye',
  PK: 'karachi', IN: 'karachi', BD: 'karachi', AF: 'karachi', IR: 'tehran', SG: 'singapore', MY: 'malaysia', BN: 'singapore', ID: 'indonesia', US: 'isna', CA: 'isna' };
const HANAFI = new Set(['PK', 'IN', 'BD', 'AF', 'TR', 'UZ', 'KZ', 'KG', 'TJ', 'TM', 'BA', 'AL', 'XK', 'MK']);

/** What the app's Automatic picks in a country. */
export const methodOf = cc => OF[cc] ?? 'muslim_world_league';

/** The day's times at a place, as Date values. [day]: { y, m, d } there; [ramadan]: Umm al-Qura's Isha is then 120 minutes after Maghrib. */
export function times({ y, m, d }, lat, lon, cc, { method = methodOf(cc), ramadan = false } = {}) {
  const M = METHODS[method], day = Date.UTC(y, m - 1, d), s = solar(day, lat, lon), next = solar(day + DAY, lat, lon);
  const to = h => day + Math.floor(h * 3600) * 1000;
  const rise = to(s.at(-50 / 60, false)), set = to(s.at(-50 / 60, true)), tomorrow = day + DAY + next.at(-50 / 60, false) * 36e5, night = tomorrow - set;
  if (Number.isNaN(rise) || Number.isNaN(set)) return null; // the sun does not rise or set there that day
  const share = Math.abs(lat) > 48 ? 1 / 7 : 1 / 2; // the app's rule for short nights: never earlier, or later, than this part of the night
  const least = rise - share * night, most = set + share * night;
  let fajr = to(s.at(-M.fajr, false)); if (!(fajr > least)) fajr = least;
  let isha = M.after ? set + (ramadan && method === 'umm_al_qura' ? 120 : M.after) * MIN : to(s.at(-M.isha, true)); if (!M.after && !(isha < most)) isha = most;
  let maghrib = set; if (M.maghrib) { const a = to(s.at(-M.maghrib, true)); if (a > set && a < isha) maghrib = a; }
  const whole = { fajr, sunrise: rise, dhuhr: to(s.transit), asr: to(s.asr(HANAFI.has(cc) ? 2 : 1)), maghrib, isha };
  return Object.fromEntries(Object.entries(whole).map(([k, t]) => [k, new Date(Math[M.up ? 'ceil' : 'round']((t + (M.add[k] ?? 0) * MIN) / MIN) * MIN)]));
}

/** The night from this day's Maghrib to the next Fajr: where its last third begins, and its middle. */
export function nightOf(date, lat, lon, cc, how) {
  const a = times(date, lat, lon, cc, how), n = new Date(Date.UTC(date.y, date.m - 1, date.d + 1)), b = times({ y: n.getUTCFullYear(), m: n.getUTCMonth() + 1, d: n.getUTCDate() }, lat, lon, cc, how);
  if (!a || !b) return null;
  const from = a.maghrib.getTime(), to = b.fajr.getTime();
  return { maghrib: a.maghrib, fajr: b.fajr, middle: new Date((from + to) / 2), third: new Date(to - (to - from) / 3) };
}

/** Degrees from true north to the Kaaba, the short way over the globe. */
export function qibla(lat, lon) {
  const K = [21.4225241, 39.8261818], dl = (K[1] - lon) * R;
  return turn(Math.atan2(Math.sin(dl), Math.cos(lat * R) * Math.tan(K[0] * R) - Math.sin(lat * R) * Math.cos(dl)) / R);
}
