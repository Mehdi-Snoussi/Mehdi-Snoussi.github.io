// The guide: pick a thing and only its label stays. Without this script all of them are on the page.
const pick = document.querySelector('#pick'), labels = [...document.querySelectorAll('.label')];
function show(id) { const one = labels.find(l => l.id === id); for (const l of labels) l.hidden = !!one && l !== one; for (const a of pick.querySelectorAll('a')) a.setAttribute('aria-current', a.hash === '#' + (one?.id ?? 'all')); }
addEventListener('hashchange', () => { show(location.hash.slice(1)); document.querySelector('#labels').scrollIntoView({ block: 'start' }); }); show(location.hash.slice(1));
document.fonts.ready.then(() => pick.removeAttribute('data-late')); // its height was kept for it until the real letters came
