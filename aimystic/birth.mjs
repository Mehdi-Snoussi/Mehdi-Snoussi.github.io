// Birth cards by the three sums in use (blog/birth-card). Trump n is card n of the deck; 22 is the Fool, as Mary K. Greer has it.
export const TRUMPS = ['The Fool', 'The Magician', 'The High Priestess', 'The Empress', 'The Emperor', 'The Hierophant', 'The Lovers', 'The Chariot', 'Strength', 'The Hermit', 'Wheel of Fortune', 'Justice', 'The Hanged Man', 'Death', 'Temperance', 'The Devil', 'The Tower', 'The Star', 'The Moon', 'The Sun', 'Judgement', 'The World'];
const digits = n => [...String(n)].map(Number), sum = a => a.reduce((x, y) => x + y, 0), across = n => [digits(n), sum(digits(n))], id = n => n % 22;

/** From the date's own numbers to its cards. [top] is the highest card, [fold] how a larger total is made smaller. */
function reading(parts, top, fold) {
  const way = [[parts, sum(parts)]]; let n = sum(parts);
  while (n > top) { way.push(fold(n)); n = way.at(-1)[1]; }
  const cards = [n];
  while (n > 9) { way.push(across(n)); n = way.at(-1)[1]; cards.push(n); }
  return { way, cards };
}
/** Day + month + year, then across the total: Greer's. */
export const whole = (d, m, y) => reading([d, m, y], 22, across);
/** Day + month + the two halves of the year; 111 folds as 11 + 1. A single card gets the one nine above it for company: the Tarot School's. */
export function pairs(d, m, y) {
  const r = reading([d, m, Math.floor(y / 100), y % 100], 21, n => (n > 99 ? [[Math.floor(n / 10), n % 10], Math.floor(n / 10) + n % 10] : across(n)));
  return r.cards.length > 1 ? r : { ...r, cards: [r.cards[0], r.cards[0] + 9] };
}
/** Every digit of the date in one line. */
export const single = (d, m, y) => reading([d, m, y].flatMap(digits), 21, across);
/** The date is a real one, and somebody alive could have been born on it. */
export const born = (d, m, y, now = new Date()) => { const t = new Date(Date.UTC(y, m - 1, d)); return y >= 1900 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d && t <= now; };

if (typeof document !== 'undefined') {
  const form = document.querySelector('#born'), out = document.querySelector('#sum'), said = document.querySelector('#date');
  const small = n => { const t = TRUMPS[id(n)]; return t.startsWith('The ') ? 'the ' + t.slice(4) : t; };
  const link = n => `<a href="../../cards/#${TRUMPS[id(n)].toLowerCase().replaceAll(' ', '-')}">${small(n)}</a>`;
  const sums = r => r.way.map(([p, n]) => `${p.join(' + ')} = ${n}`).join(', ');
  const list = c => c.map(link).join(', then ');
  function show(force) {
    const [d, m, y] = ['day', 'month', 'year'].map(n => Number(form.elements[n].value));
    if (!born(d, m, y)) { if (force) said.textContent = 'That date isn’t in the calendar. Try it as 13, April, 1975.'; return; }
    const w = whole(d, m, y), p = pairs(d, m, y), s = single(d, m, y);
    said.textContent = `${d} ${form.elements.month.selectedOptions[0].text} ${y}`;
    out.innerHTML = `<div class="row">${w.cards.map(n => `<img class="card" src="../../cards/${id(n)}-s.webp" width="180" height="300" alt="${TRUMPS[id(n)]}">`).join('')}</div><p><b>The whole date:</b> ${sums(w)}. That’s ${list(w.cards)}.</p><p><b>In pairs:</b> ${sums(p)}. That’s ${p.cards.map(link).join(p.way.at(-1)[1] === p.cards.at(-1) ? ', then ' : ', and nine above it ')}.</p><p><b>Digit by digit:</b> ${sums(s)}. That’s ${list(s.cards)}.</p>`;
  }
  form.addEventListener('submit', e => { e.preventDefault(); show(true); });
  form.addEventListener('input', () => show(false));
}
