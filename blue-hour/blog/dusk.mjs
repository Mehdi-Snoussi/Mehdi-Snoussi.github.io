// One evening at a place: when the sun sets, when blue hour begins, when it is dark.
// The sun is the app's own (blue-hour-now/route.mjs has it from lib/core/sun.dart).
const SUN = typeof document === 'undefined' ? '../../now/site/route.mjs' : '../../../blue-hour-now/route.mjs';
const { height } = await import(SUN);

const MIN = 6e4, DAY = 864e5;

export function evening({ lat, lon }, t) {
  const high = (Math.floor(t / DAY + lon / 360) + 0.5 - lon / 360) * DAY; // that day's noon by the sun
  const deg = x => height(x, lat, lon).deg;
  const under = (from, limit) => {
    if (from === null) return null;
    let x = from;
    while (deg(x) > limit) { x += MIN; if (x > high + DAY / 2) return null; }
    let a = x - MIN, b = x;
    while (b - a > 500) { const m = (a + b) / 2; deg(m) > limit ? a = m : b = m; }
    return b;
  };
  if (deg(high) < -0.833) return { up: false, sunset: null, blue: null, dark: null };
  const sunset = under(high, -0.833), blue = under(sunset, -4);
  return { up: true, sunset, blue, dark: under(blue, -6) };
}

const ALONE = { ø: 'o', ł: 'l', đ: 'd', ı: 'i', ß: 'ss', æ: 'ae', œ: 'oe', ð: 'd', þ: 'th' }; // letters that are not a letter and an accent
const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[øłđıßæœðþ]/g, c => ALONE[c]).trim();

/** The first of [names] that begins as [typed] does, accents or not. */
export function match(names, typed) {
  const want = plain(typed);
  return want ? names.find(n => plain(n).startsWith(want)) : undefined;
}
