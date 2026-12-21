// The page's two decisions, apart from it so that they can be tested.

/** The first of the phone's languages the page speaks. */
export function language(wanted, have) {
  for (const tag of wanted) {
    const [first, ...rest] = tag.split('-');
    const l = { iw: 'he', in: 'id' }[first] ?? first;
    if (l === 'zh') return rest.some(x => ['Hant', 'TW', 'HK', 'MO'].includes(x)) ? 'zh-Hant' : 'zh-Hans';
    if (have.includes(l)) return l;
  }
  return 'en';
}

/** The email, written out: `show` is yn (yes, with the name), y or no. */
export function letter({ to, w, en, lang, show, name, have = false }) {
  const answer = t => t[show] + (show === 'yn' && name.trim() ? ': ' + name.trim() : '');
  const forUs = [lang === 'en' ? '' : answer(en), have ? 'has Full already' : ''].filter(Boolean).join('. ');
  const body = [w.clip, '', `${w.may} ${answer(w)}`, ...(forUs ? [`(${forUs})`] : []), '', w.car + ' ', ''].join('\r\n');
  return `mailto:${to}?subject=${encodeURIComponent(w.subj)}&body=${encodeURIComponent(body)}`;
}
