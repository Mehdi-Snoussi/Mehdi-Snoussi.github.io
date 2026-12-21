// The sums behind the qibla page: the sun's place in the sky, magnetic north, and what a phone's compass says. No page here, so it can be tested.
import { qibla, sunOf } from './times.mjs';
import { C, EPOCH } from './wmm.mjs';

const R = Math.PI / 180, round = a => ((a % 360) + 360) % 360;
export const KAABA = [21.4225241, 39.8261818];

/** How far to turn from [heading] to face [to], -180 to 180, right is positive. */
export const turnTo = (to, heading) => { const d = round(to - heading); return d > 180 ? d - 360 : d; };

/** Where the sun stands, in degrees: az from true north, alt above the horizon. */
export function sunAt(t, lat, lon) {
  const s = sunOf(t / 864e5 + 2440587.5), h = (s.sid + lon - s.ra) * R, a = lat * R, d = s.dec * R;
  return { az: round(Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(a) - Math.tan(d) * Math.cos(a)) / R + 180), alt: Math.asin(Math.sin(a) * Math.sin(d) + Math.cos(a) * Math.cos(d) * Math.cos(h)) / R };
}

/** The moments from [from] to [to] when the sun stands toward [q], and when it stands opposite, at least 3 degrees up. Null when it doesn't. */
export function sunToday(from, to, lat, lon, q) {
  const find = aim => {
    const side = t => turnTo(sunAt(t, lat, lon).az, aim), STEP = 24e4; let was = side(from);
    for (let t = from + STEP; t <= to; t += STEP) { const is = side(t); if (was * is <= 0 && Math.abs(was) < 90 && Math.abs(is) < 90) { let a = t - STEP, b = t; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (side(m) * was > 0) a = m; else b = m; } if (sunAt(b, lat, lon).alt > 3) return b; } was = is; } return null;
  }; return { toward: find(q), away: find(round(q + 180)) };
}

/** The next moment after [t] when the sun stands straight above the Kaaba: near 28 May and 16 July. */
export function overKaaba(t) {
  const high = x => sunAt(x, ...KAABA).alt; let day = Math.floor(t / 864e5) * 864e5;
  const noon = d => { let a = d + 8 * 36e5, b = d + 11 * 36e5; for (let i = 0; i < 40; i++) { const x = a + (b - a) / 3, y = b - (b - a) / 3; if (high(x) < high(y)) a = x; else b = y; } return (a + b) / 2; };
  for (let i = 0; i < 400; i++, day += 864e5) { const n = noon(day); if (n > t && high(n) > 89 && high(n) >= high(noon(day - 864e5)) && high(n) >= high(noon(day + 864e5))) return n; } return null;
}

/** Kilometres to the Kaaba, over the globe. */
export function distance(lat, lon) { const a = Math.sin(((KAABA[0] - lat) * R) / 2) ** 2 + Math.cos(lat * R) * Math.cos(KAABA[0] * R) * Math.sin(((KAABA[1] - lon) * R) / 2) ** 2; return 2 * 6371.0088 * Math.asin(Math.sqrt(a)); }

export const yearOf = t => { const y = new Date(t).getUTCFullYear(), a = Date.UTC(y, 0, 1); return y + (t - a) / (Date.UTC(y + 1, 0, 1) - a); };

/** Degrees from true north to magnetic north, east positive, [km] above the ellipsoid: the World Magnetic Model's own steps (WMM Technical Report, 2025). */
export function declination(lat, lon, year, km = 0) {
  const f = lat * R, l = lon * R, A = 6378.137, e2 = 0.0066943799901414, N = A / Math.sqrt(1 - e2 * Math.sin(f) ** 2), p = (N + km) * Math.cos(f), z = (N * (1 - e2) + km) * Math.sin(f), r = Math.hypot(p, z), g = Math.asin(z / r), s = Math.sin(g), c = Math.max(1e-10, Math.cos(g)), dt = year - EPOCH;
  const P = [[1]], D = [[0]]; let X = 0, Y = 0, Z = 0, k = 0; // Schmidt's half-normalized Legendre functions of sin(g), and their slopes in g
  for (let n = 1; n <= 12; n++) {
    P[n] = []; D[n] = [];
    for (let m = 0; m <= n; m++) {
      if (m === n) { const q = n === 1 ? 1 : Math.sqrt(1 - 1 / (2 * n)); P[n][n] = q * c * P[n - 1][n - 1]; D[n][n] = q * (c * D[n - 1][n - 1] - s * P[n - 1][n - 1]); }
      else { const q = Math.sqrt(n * n - m * m), b = n > 1 && m <= n - 2 ? Math.sqrt((n - 1) ** 2 - m * m) : 0; P[n][m] = ((2 * n - 1) * s * P[n - 1][m] - b * (P[n - 2]?.[m] ?? 0)) / q; D[n][m] = ((2 * n - 1) * (s * D[n - 1][m] + c * P[n - 1][m]) - b * (D[n - 2]?.[m] ?? 0)) / q; }
      const [g0, h0, g1, h1] = C[k++], G = g0 + dt * g1, H = h0 + dt * h1, w = (6371.2 / r) ** (n + 2), along = G * Math.cos(m * l) + H * Math.sin(m * l);
      X -= w * along * D[n][m]; Y += (w * m * (G * Math.sin(m * l) - H * Math.cos(m * l)) * P[n][m]) / c; Z -= (n + 1) * w * along * P[n][m];
    }
  }
  const tilt = g - f; return Math.atan2(Y, X * Math.cos(tilt) - Z * Math.sin(tilt)) / R;
}

/** What a compass event says: { deg } from magnetic north for the top of the screen, { flat } when the phone lies flat enough. Null when it says nothing. */
export function headingOf(e, screen = 0) {
  const flat = Math.abs(e.beta ?? 0) < 55 && Math.abs(e.gamma ?? 0) < 55;
  if (typeof e.webkitCompassHeading === 'number') return e.webkitCompassHeading >= 0 && !(e.webkitCompassAccuracy < 0) ? { deg: round(e.webkitCompassHeading + screen), flat } : null;
  return e.absolute && typeof e.alpha === 'number' ? { deg: round(360 - e.alpha + screen), flat } : null;
}

/** A city for the table: the qibla on a map, and on a hand compass there. */
export const row = (lat, lon, t) => { const q = qibla(lat, lon); return { map: q, compass: round(q - declination(lat, lon, yearOf(t))) }; };
