// Drawing and answering as the app does when it reads without the AI (lib/core/services/offline_oracle.dart, reading_engine.dart).
export const DECK = 78, REVERSED = 0.3;
/** The six cards that say "not yet" whichever way they land. */
export const MAYBE = new Set(['The Moon', 'The Hanged Man', 'Wheel of Fortune', 'Two of Swords', 'Seven of Cups', 'Two of Pentacles']);

/** A whole number from 0 to [n] - 1, every one as likely as the next. [roll] gives 32 random bits. */
export function pick(n, roll = () => crypto.getRandomValues(new Uint32Array(1))[0]) { const top = Math.floor(2 ** 32 / n) * n; let x; do x = roll(); while (x >= top); return x % n; }
/** The deck in a new order, each card with the way it lands. */
export function shuffled(roll) { const d = Array.from({ length: DECK }, (_, i) => i); for (let i = DECK - 1; i > 0; i--) { const j = pick(i + 1, roll); [d[i], d[j]] = [d[j], d[i]]; } return d.map(id => ({ id, reversed: pick(1000, roll) < REVERSED * 1000 })); }
export const answer = (name, reversed) => (MAYBE.has(name) ? 'Maybe' : reversed ? 'No' : 'Yes');
