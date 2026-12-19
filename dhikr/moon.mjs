// The moon for the Ramadan countdown: Meeus, Astronomical Algorithms, chapter 47, its largest terms (within a hundredth of a
// degree). page/test/moon.test.mjs holds it to Meeus' own example and to the heights Indonesia's observatory printed in 2026.
import { sunOf } from './times.mjs';

const R = Math.PI / 180, turn = a => a - 360 * Math.floor(a / 360), AHEAD = 69 / 86400; // dynamical time runs 69 s ahead of the clock
// D, M, M', F, then the longitude (millionths of a degree) and the distance (metres)
const L = [[0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158],
  [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743], [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0],
  [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675],
  [2, -1, 1, 0, 4036, -12831], [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650], [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003], [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056], [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884],
  [0, 1, 2, 0, -2120, 5751], [0, 2, 0, 0, -2069, 0], [2, -2, -1, 0, 2048, -4950], [2, 0, 1, -2, -1773, 4130], [2, 0, 0, 2, -1595, 0], [4, -1, -1, 0, 1215, -3958], [0, 0, 2, 2, -1110, 0]];
const B = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216],
  [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870], [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794], [0, 0, 0, 3, -1749], [0, 1, -1, 1, -1565]];

/** Where the moon is at [t]: its longitude and latitude along the sun's road, in degrees, and how far away, in km. */
export function moonAt(t) {
  const T = (t / 864e5 + 2440587.5 + AHEAD - 2451545) / 36525, E = 1 - 0.002516 * T, l = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T, M = 357.5291092 + 35999.0502909 * T, N = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T, F = 93.272095 + 483202.0175233 * T - 0.0036539 * T * T;
  const at = ([d, m, n, f]) => (d * D + m * M + n * N + f * F) * R, worth = r => E ** Math.abs(r[1]), A1 = (119.75 + 131.849 * T) * R, A2 = (53.09 + 479264.29 * T) * R, A3 = (313.45 + 481266.484 * T) * R;
  let lon = 3958 * Math.sin(A1) + 1962 * Math.sin((l - F) * R) + 318 * Math.sin(A2), lat = -2235 * Math.sin(l * R) + 382 * Math.sin(A3) + 175 * (Math.sin(A1 - F * R) + Math.sin(A1 + F * R)) + 127 * Math.sin((l - N) * R) - 115 * Math.sin((l + N) * R), far = 0;
  for (const r of L) { lon += r[4] * worth(r) * Math.sin(at(r)); far += r[5] * worth(r) * Math.cos(at(r)); }
  for (const r of B) lat += r[4] * worth(r) * Math.sin(at(r));
  return { lon: turn(l + lon / 1e6), lat: lat / 1e6, km: 385000.56 + far / 1000 };
}

/** The sun's longitude, from the same sun as the prayer times. */
function sunLon(t) { const s = sunOf(t / 864e5 + 2440587.5), e = 23.4393 * R; return turn(Math.atan2(Math.sin(s.ra * R) * Math.cos(e) + Math.tan(s.dec * R) * Math.sin(e), Math.cos(s.ra * R)) / R); }

/** How far the moon has come round from the sun: 0 new, 90 first quarter, 180 full, 270 last quarter. */
export const phase = t => turn(moonAt(t).lon - sunLon(t));
/** The angle between moon and sun in the sky, in degrees, as from the centre of the earth. */
export const elongation = t => { const m = moonAt(t); return Math.acos(Math.cos(m.lat * R) * Math.cos((m.lon - sunLon(t)) * R)) / R; };

/** How high the moon stands, from the ground and through the air. */
function height(t, lat, lon) {
  const m = moonAt(t), e = 23.4393 * R, l = m.lon * R, b = m.lat * R, sid = sunOf(t / 864e5 + 2440587.5).sid, ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const h = (sid + lon) * R - ra, a = Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(h)), low = a / R - Math.asin(Math.cos(a) * 6378.14 / m.km) / R;
  return low + (low > -1 ? 1.02 / Math.tan((low + 10.3 / (low + 5.11)) * R) / 60 : 0);
}
const sunHeight = (t, lat, lon) => { const s = sunOf(t / 864e5 + 2440587.5), h = (s.sid + lon - s.ra) * R; return Math.asin(Math.sin(lat * R) * Math.sin(s.dec * R) + Math.cos(lat * R) * Math.cos(s.dec * R) * Math.cos(h)) / R; };

/** The moon at sunset of [day] ("2027-02-07") at a place: when that is, how high it stands and how far from the sun. */
export function crescent(day, lat, lon) {
  let a = Date.parse(day) + (12 - lon / 15) * 36e5, b = a + 12 * 36e5; while (b - a > 500) { const m = (a + b) / 2; if (sunHeight(m, lat, lon) > -50 / 60) a = m; else b = m; }
  return { at: a, alt: height(a, lat, lon), elongation: elongation(a) };
}
