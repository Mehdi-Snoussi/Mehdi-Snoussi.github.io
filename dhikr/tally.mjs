// The counting of a 33-bead misbaha, as the app counts it. Plain values in, plain values out.

export const BEADS = 33;
export const lit = n => (n === 0 ? 0 : ((n - 1) % BEADS) + 1);
export const loops = n => (n === 0 ? 0 : Math.floor((n - 1) / BEADS));
export const marks = target => (target <= 0 ? 0 : Math.floor((target - 1) / BEADS));

/** After the prayer, as Sahih Muslim 596 has it. */
export const AFTER_PRAYER = [{ phrase: 'subhanallah', target: 33 }, { phrase: 'alhamdulillah', target: 33 }, { phrase: 'allahu_akbar', target: 34 }];

/** [kind]: a phrase's id, or 'after' for the three together. [target] 0: no end. */
export const start = (kind, target, total = 0, rounds = 0) => ({ kind, step: 0, phrase: kind === 'after' ? AFTER_PRAYER[0].phrase : kind, target: kind === 'after' ? AFTER_PRAYER[0].target : target, count: 0, done: false, rounds, total });

export function count(s) {
  let n = s;
  if (s.kind === 'after' && !s.done && s.count === s.target) n = { ...s, step: s.step + 1, count: 0, phrase: AFTER_PRAYER[s.step + 1].phrase, target: AFTER_PRAYER[s.step + 1].target };
  else if (s.done) n = start(s.kind, s.target, s.total, s.rounds);
  const c = n.count + 1, end = n.target > 0 && c === n.target && (n.kind !== 'after' || n.step === AFTER_PRAYER.length - 1);
  return { ...n, count: c, total: n.total + 1, done: end, rounds: n.rounds + (end ? 1 : 0) };
}

export function undo(s) {
  if (s.count === 0) return s;
  const n = { ...s, count: s.count - 1, total: Math.max(0, s.total - 1), done: false, rounds: s.done ? s.rounds - 1 : s.rounds };
  if (n.count === 0 && n.kind === 'after' && n.step > 0) { const p = AFTER_PRAYER[n.step - 1]; return { ...n, step: n.step - 1, phrase: p.phrase, target: p.target, count: p.target }; }
  return n;
}
