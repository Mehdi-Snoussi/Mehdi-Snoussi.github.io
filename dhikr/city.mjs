// A city to count for: the site's list (blue-hour-now/places.json) with the page's own cities first, the large city of the
// visitor's time zone to begin with, and a box to type another one into. Nothing leaves the browser.
const { load, cityForZone } = await import('/blue-hour-now/route.mjs');
const json = async f => (await fetch('/blue-hour-now/' + f)).json(), plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export async function cities(own = []) {
  const lang = document.documentElement.lang, [list, names] = await Promise.all([json('places.json'), lang === 'en' ? [] : json(`names/${lang}.json`)]), all = load(list), known = new Set(own.map(c => c[0]));
  const places = [...own.map(([name, lat, lon, zone, cc]) => ({ name, en: name, lat, lon, zone, cc, pop: 1e9 })), ...all.map((c, i) => ({ ...c, name: names[i] || c.name, en: c.name })).filter(c => !known.has(c.name)).sort((a, b) => b.pop - a.pop)];
  const country = new Intl.DisplayNames([lang], { type: 'region' }), named = new Map(); for (const c of places) { const n = `${c.name}${lang === 'ar' ? '،' : ','} ${country.of(c.cc)}`; if (!named.has(n)) named.set(n, { ...c, label: n }); }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone, big = cityForZone(all, zone), list2 = [...named.values()];
  const start = list2.find(c => c.zone === zone && (!big || c.en === big.name || known.has(c.name))) ?? list2.find(c => c.en === big?.name) ?? list2.find(c => c.en === 'London') ?? list2[0];
  const find = q => list2.find(c => plain(c.label).startsWith(q)) ?? list2.find(c => plain(c.en).startsWith(q));
  return { named, start, find, plain };
}

/** [input] chooses one of them: [pick] is given the city, [miss] what was typed when there is none. */
export function chooser(input, options, { named, start, find, plain }, pick, miss) {
  let here = start; input.value = here.label; options.append(...[...named.keys()].map(value => Object.assign(document.createElement('option'), { value })));
  const take = () => { const typed = input.value.trim(), q = plain(typed), hit = q && find(q); if (hit) { here = hit; pick(here); } else if (q) miss(typed); input.value = here.label; };
  input.addEventListener('focus', () => { input.value = ''; }); input.addEventListener('blur', take); input.addEventListener('input', () => { if (named.has(input.value)) input.blur(); }); input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
}
