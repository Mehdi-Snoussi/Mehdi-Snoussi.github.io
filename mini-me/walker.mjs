// Your mini on the page: it walks along the bottom edge, stops, looks around. Tap it for a snack, hold it to hide it, as in the app.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, ms));
export class Walker {
  constructor(el, mini, words) { Object.assign(this, { el, mini, words, x: 24, gone: false, pace: 46 }); this.body = el.querySelector('span'); this.bubble = el.querySelector('q'); el.setAttribute('aria-label', words.tap); this.hold(); }
  dress(who, look) { const s = (slot, c) => `<g class="${c}">${this.mini(slot, look, who)}</g>`; this.body.innerHTML = `<svg viewBox="0 0 200 244" aria-hidden="true">${s('bodyBack', 'b')}${s('hairBack', 'b')}${s('legL', 'l')}${s('legR', 'r')}${s('torso', 'b')}${s('armL', 'al')}${s('armR', 'ar')}<g class="b">${['head', 'eyesM', 'lashes', 'cheeks', 'mouth', 'acc'].map(n => this.mini(n, look, who)).join('')}</g></svg>`; }
  get room() { return Math.max(0, document.documentElement.clientWidth - this.el.offsetWidth - 16); }
  async start() {
    let off; try { off = sessionStorage.getItem('mini-hidden'); } catch { /* it simply comes back */ } if (off) return; this.el.hidden = false; if (calm.matches) { this.x = this.room - 8; this.place(0); return; } this.place(0); await wait(1600); this.says(this.words.tap, 5200);
    while (!this.gone) { if (document.hidden) { await wait(1500); continue; } const to = 8 + Math.random() * this.room, ms = (Math.abs(to - this.x) / this.pace) * 1000; if (ms > 900) { this.el.classList.add('walks'); this.el.classList.toggle('left', to < this.x); this.x = to; this.place(ms); await wait(ms); this.el.classList.remove('walks'); } await wait(2200 + Math.random() * 4200); }
  }
  place(ms) { this.el.style.transition = `transform ${ms}ms linear`; this.el.style.transform = `translateX(${this.x}px)`; }
  says(text, ms = 1600) { this.bubble.textContent = text; this.el.classList.add('says'); this.el.classList.toggle('near-end', this.x > this.room / 2); clearTimeout(this.quiet); this.quiet = setTimeout(() => this.el.classList.remove('says'), ms); }
  hold() {
    let down, held = false; this.el.addEventListener('pointerdown', () => { held = false; down = setTimeout(() => { held = true; this.hide(); }, 650); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) this.el.addEventListener(n, () => clearTimeout(down)); this.el.addEventListener('contextmenu', e => e.preventDefault()); this.el.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Delete') this.hide(); });
    this.el.addEventListener('click', () => { if (held) return; this.says(this.words.yay); this.el.classList.remove('hops'); void this.el.offsetWidth; this.el.classList.add('hops'); });
  }
  hide() { this.gone = true; this.el.classList.add('leaves'); try { sessionStorage.setItem('mini-hidden', '1'); } catch { /* gone for this page only */ } setTimeout(() => { this.el.hidden = true; }, 260); }
}
