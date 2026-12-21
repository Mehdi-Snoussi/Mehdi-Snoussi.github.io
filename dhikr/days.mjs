// The days the countdown counts. Days are written "2027-02-08": a date on a calendar, the same one in every time zone.
const DAY = 864e5;

export const count = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
export const plus = (day, n) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);

/** Where [day] stands. [years]: [first fast, Eid, 1 Sha'ban] of each Ramadan to come, the printed Umm al-Qura dates; [late] and
 * [long] are for the first of them only: a country that begins a day later, and one that keeps thirty days. */
export function state(day, years, late = 0, long = 0) {
  for (const [i, [start, end, shaban]] of years.entries()) {
    const first = plus(start, i ? 0 : late), eid = plus(end, i ? 0 : late + long); if (day >= eid) continue;
    return day < first ? { kind: 'before', n: count(day, first), first, eid, shaban, year: i } : { kind: 'during', n: count(first, day) + 1, first, eid, shaban, year: i };
  }
  return null;
}

/** Every night from [day] to the eve of [until], and whether the day is a Friday. */
export const nights = (day, until) => Array.from({ length: count(day, until) }, (_, i) => { const d = plus(day, i); return { day: d, friday: new Date(d).getUTCDay() === 5 }; });

/** Whole months of the calendar from [day] to [until], and the days over. */
export function months(day, until) {
  const [y, m, d] = day.split('-').map(Number), step = n => { const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10); };
  let n = 0; while (step(n + 1) <= until) n++; return { months: n, days: count(step(n), until) };
}
