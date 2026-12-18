// A look and its rules, as in the app's builder. No page here, so it can be tested.
export const COLOR_OF = { body: 'skin', hair: 'hairColor', head: 'headColor', top: 'topColor', bottom: 'bottomColor', full: 'fullColor', shoes: 'shoeColor' };
export const TABS = { body: ['build'], hair: ['hair'], face: ['eyes', 'brows', 'mouth', 'lips', 'beard'], head: ['head'], top: ['top'], bottom: ['bottom'], full: ['full'], shoes: ['shoes'], extra: ['extra'] };
export const SWITCHES = ['lashes', 'blush', 'freckles'], COUNT = { skin: 8, hairColor: 10 }, OUTFIT = ['head', 'headColor', 'top', 'topColor', 'bottom', 'bottomColor', 'full', 'fullColor', 'shoes', 'shoeColor', 'extra'];

/** Puts one thing on. New hair takes a hijab off, a new top takes off a dress: otherwise you'd choose and see nothing. */
export function wear(look, key, id) {
  const more = key === 'hair' && look.head === 'hijab' ? { head: 'none' } : key === 'top' ? { full: look.full === 'overalls' ? 'overalls' : 'none' } : key === 'bottom' ? { full: look.full === 'suit' ? 'suit' : 'none' } : {}; return { ...look, ...more, [key]: id };
}
/** A ready outfit changes the clothes and leaves the face and the hair. */
export function dress(look, outfit) { const bare = { ...look, head: 'none', full: 'none', extra: 'none', ...outfit }; return { ...look, ...Object.fromEntries(OUTFIT.map(k => [k, bare[k]])) }; }

export function shuffle(look, who, options, rnd = Math.random) {
  const n = k => Math.floor(rnd() * k), pick = key => { const all = options[key].filter(o => o[2] === 'n' || o[2] === who); return all[n(all.length)][0]; }, out = { ...look, skin: n(8), hairColor: n(8) };
  for (const k of ['hair', 'eyes', 'mouth', 'head', 'top', 'bottom', 'shoes', 'extra']) out[k] = pick(k); for (const k of ['headColor', 'topColor', 'bottomColor', 'fullColor', 'shoeColor']) out[k] = n(14);
  out.full = rnd() < 0.65 ? 'none' : pick('full'); out.beard = who === 'f' || rnd() < 0.6 ? 'none' : pick('beard'); out.lips = who === 'f' ? pick('lips') : 'none'; return out;
}
/** The look as the end of an address, only what differs from the mini's first look. */
export const pack = (who, look, base) => new URLSearchParams([['who', who], ...Object.entries(look).filter(([k, v]) => v !== base[who][k])]).toString();
export function unpack(text, base, options) {
  const q = new URLSearchParams(text), who = q.get('who'); if (!base[who]) return null; const look = { ...base[who] };
  for (const [k, v] of q) { if (!(k in look)) continue; const was = look[k]; if (typeof was === 'boolean') look[k] = v === 'true'; else if (typeof was === 'number') { const n = Number(v); if (Number.isInteger(n) && n >= 0 && n < (COUNT[k] ?? 14)) look[k] = n; } else if (options[k]?.some(o => o[0] === v)) look[k] = v; } return { who, look };
}
