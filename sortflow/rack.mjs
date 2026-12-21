// The bench: test tubes in a brass rack, as the game draws them (lib/features/game/presentation/widgets/test_tube_painter.dart).
import { HIDDEN, finished } from './solve.mjs';

export const PIGMENTS = ['#F0B417', '#B8234B', '#3EA3D8', '#2A8A73', '#8A3484', '#C26A2E', '#E7799A', '#3550C4', '#A95FB3', '#7FA05A', '#5A86E0', '#C8902E'];
const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const FIRE = 'M0-9L8.8 6.2H-8.8Z', WATER = 'M0 9L8.8-6.2H-8.8Z';
/** The alchemists' signs, one a pigment, in the game's order (fire, sun, water, earth, moon, iron, copper, air, mercury, the quartered circle, salt, lead). */
export const SIGNS = [FIRE, c(0, 0, 7.8) + c(0, 0, 0.7), WATER, WATER + 'M-5.8-2.2H5.8', 'M3.6 7.3A8.2 8.2 0 1 1 3.6-7.3A6.4 6.4 0 1 0 3.6 7.3Z', c(-1.8, 1.8, 5) + 'M1.8-1.8L7.8-7.8M3.6-7.8H7.8V-3.6',
  c(0, -3, 4.8) + 'M0 1.8V9.5M-3.6 5.8H3.6', FIRE + 'M-5.8 2.2H5.8', 'M-3.4-8.2A3.4 3.4 0 0 0 3.4-8.2' + c(0, -1, 3.6) + 'M0 2.6V9.5M-3 6.2H3', c(0, 0, 7.8) + 'M-7.8 0H7.8M0-7.8V7.8', c(0, 0, 7.8) + 'M-7.8 0H7.8', 'M-2-9.5V3M-6.2-5.5H2.2M-2-.5Q6.5-2 4.2 5Q3 8.5 6.2 9.2'];

// One tube in a box 60 x 208: the cork's room above, the glass from y 34 to 204, 34 units of liquid each 33 high.
const X = 4, R = 56, TOP = 36, END = 204, UNIT = 33, INNER = `M8 40V${END - 26 - 2}a22 22 0 0 0 44 0V40Z`;
let ids = 0;
const sign = (k, x, y, size, ink) => `<path d="${SIGNS[k]}" transform="translate(${x} ${y}) scale(${size / 20})" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
const dark = k => ['#F0B417', '#E7799A', '#7FA05A', '#C8902E', '#3EA3D8'].includes(PIGMENTS[k]);

/** The drawing of one tube. [signs]: the mark on every unit; [label] false leaves a finished tube without its cork. */
export function tube(units, { signs = false, label = true, cap = 4, colour = k => PIGMENTS[k] } = {}) {
  const id = `g${++ids}`, u = UNIT * 4 / cap, base = END - 4, y = n => base - n * u; let body = '', marks = '';
  for (let i = 0; i < units.length;) {
    let n = 1; while (i + n < units.length && units[i] !== HIDDEN && units[i + n] === units[i]) n++;
    const col = units[i] === HIDDEN ? '#7A8294' : colour(units[i]), last = i + n === units.length;
    body += `<g class="${last ? 'top' : ''}" style="transform-origin:30px ${y(i)}px"><rect x="4" y="${y(i + n)}" width="52" height="${n * u + (i ? 0 : 8)}" fill="${col}"/>${i ? `<path d="M6 ${y(i)}H54" stroke="#000" stroke-opacity=".26"/>` : ''}${last ? `<path d="M6 ${y(i + n) - 2.5}Q30 ${y(i + n) + 4} 54 ${y(i + n) - 2.5}V${y(i + n) + 4}H6Z" fill="${col}"/><path d="M8 ${y(i + n) - 1.6}Q30 ${y(i + n) + 4} 52 ${y(i + n) - 1.6}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.3"/>` : ''}</g>`;
    for (let k = i; k < i + n; k++) if (units[k] === HIDDEN) marks += `<text x="30" y="${y(k + 0.5) + 7}" text-anchor="middle" class="q">?</text>`; else if (signs) marks += sign(units[k], 30, y(k + 0.5), 18, dark(units[k]) ? '#1E1A14' : '#FBF6EC');
    i += n;
  }
  const done = label && finished(units, cap);
  return `<svg viewBox="-2 0 64 208" aria-hidden="true"><defs><clipPath id="${id}"><path d="${INNER}"/></clipPath></defs><path d="M${X} ${TOP}V${END - 26}a26 26 0 0 0 52 0V${TOP}Z" class="glass"/><g clip-path="url(#${id})">${body}<path d="M13 40V204H20V40Z" fill="#fff" fill-opacity=".16"/><path d="M48 40V204H56V40Z" fill="#000" fill-opacity=".09"/></g>${marks}`
    + Array.from({ length: cap }, (_, i) => `<path d="M8 ${y(i + 1)}h${i + 1 === cap ? 16 : 9}" class="line" stroke-opacity=".3"/>`).join('') + `<path d="M19 52V130" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><path d="M${X} ${TOP}V${END - 26}a26 26 0 0 0 52 0V${TOP}" class="line edge"/><path d="M-1 ${TOP}H61" class="line edge lip"/>`
    + (done ? `<g class="cork"><path d="M7 17H53L49 52H11Z" fill="#B98A57" stroke="#7A5634"/><g fill="#6B4A2A" fill-opacity=".55"><circle cx="20" cy="26" r="1.9"/><circle cx="37" cy="31" r="1.9"/><circle cx="28" cy="42" r="1.9"/><circle cx="44" cy="24" r="1.9"/></g><g transform="rotate(-2 30 74)"><rect x="9" y="58" width="42" height="33" rx="3" fill="#FBF6EC" stroke="#8C602D"/>${sign(units[0], 30, 74.5, 21, '#2B2620')}</g></g>` : '') + '</svg>';
}

const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, calm.matches ? 0 : ms));

/** A rack in [el]. [tap](i) is called for a tube; [name](units, i) words it for screen readers. */
export class Rack {
  constructor(el, { tap = null, name = () => '', ...look } = {}) { Object.assign(this, { el, tap, name, look, board: [], busy: null }); el.classList.add('rack'); if (tap) el.addEventListener('click', e => { const b = e.target.closest('[data-tube]'); if (b) tap(+b.dataset.tube); }); }
  tubes() { return [...this.el.querySelectorAll('[data-tube]')]; }

  show(board, { lifted = -1, from = -1, to = -1 } = {}) {
    const wide = Math.max(1, Math.min(7, Math.floor((this.el.clientWidth || 700) / 62))), rows = Math.ceil(board.length / wide), per = Math.ceil(board.length / rows), tag = this.tap ? 'button type="button"' : 'div', shape = `${board.length}/${per}`;
    if (this.shape !== shape) { this.shape = shape; this.drawn = []; this.el.innerHTML = Array.from({ length: rows }, (_, r) => `<div class="row">${board.slice(r * per, r * per + per).map((_, k) => `<${tag} class="tube" data-tube="${r * per + k}"></${tag.split(' ')[0]}>`).join('')}</div>`).join(''); }
    this.tubes().forEach((b, i) => {
      const k = JSON.stringify([board[i], this.look.signs]); if (this.drawn[i] !== k) { this.drawn[i] = k; b.innerHTML = tube(board[i], this.look) + (this.look.numbers ? `<i>${i + 1}</i>` : ''); }
      b.classList.toggle('up', i === lifted); b.classList.toggle('from', i === from); b.classList.toggle('to', i === to);
      const n = this.name(board[i], i); if (n) b.setAttribute('aria-label', n); if (this.tap) b.setAttribute('aria-pressed', i === lifted);
    });
    this.board = board;
  }

  /** The tube flies over, tilts and pours; then the board is [next]. */
  async pour(a, b, n, next) {
    const s = this.tubes()[a], d = this.tubes()[b]; if (calm.matches || !s?.animate || document.hidden) return this.show(next);
    const A = s.getBoundingClientRect(), B = d.getBoundingClientRect(), w = A.width, side = B.left >= A.left ? -1 : 1, tilt = side < 0 ? 66 : -66, units = this.board[a], col = (this.look.colour ?? (k => PIGMENTS[k]))(units.at(-1));
    const x = B.left - A.left + side * w * 0.14, y = B.top - A.top - w * 0.62, at = `translate(${x}px, ${y}px) rotate(${tilt}deg)`; s.classList.add('fly');
    const go = s.animate([{ transform: getComputedStyle(s).transform }, { transform: at }], { duration: 300, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'forwards' }); await go.finished;
    const depth = (this.board[b].length * UNIT + 8) / 208, stream = document.createElement('span'); stream.className = 'stream'; stream.style.cssText = `background:${col};left:${w / 2 - 2.5}px;top:${B.height * 0.16}px;height:${B.height * (0.82 - depth)}px`; d.append(stream);
    const top = s.querySelector('.top'); top?.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 150 + 70 * n, fill: 'forwards' });
    d.insertAdjacentHTML('beforeend', ''); const filled = next[b], ghost = document.createElement('div'); ghost.innerHTML = tube(filled, { ...this.look, label: false }); const kept = this.board[b].length, old = d.querySelector('svg'); old.replaceWith(ghost.firstChild);
    const grow = d.querySelector('.top'), run = filled.length - filled.findLastIndex((k, i) => k !== filled.at(-1)) - 1; grow?.animate([{ transform: `scaleY(${(run - n) / run})` }, { transform: 'scaleY(1)' }], { duration: 150 + 70 * n, easing: 'linear' });
    await wait(150 + 70 * n); stream.remove(); this.drawn[b] = null; this.drawn[a] = null; s.querySelector('svg').replaceWith((() => { const g = document.createElement('div'); g.innerHTML = tube(next[a], this.look); return g.firstChild; })());
    const back = s.animate([{ transform: at }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.3, 0, .3, 1)' }); go.cancel(); s.classList.remove('up'); await back.finished; s.classList.remove('fly'); this.show(next);
  }
}
