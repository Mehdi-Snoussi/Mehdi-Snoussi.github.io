// Finding a card by its name or one of its words.
const input = document.querySelector('#find'), all = [...document.querySelectorAll('[data-find]')], none = document.querySelector('#none');
input.addEventListener('input', () => {
  const q = input.value.trim().toLowerCase(); let n = 0;
  for (const c of all) { const hit = q.split(/\s+/).every(w => c.dataset.find.includes(w)); c.hidden = !hit; n += hit; }
  for (const s of document.querySelectorAll('.suit')) s.hidden = ![...s.querySelectorAll('[data-find]')].some(c => !c.hidden);
  none.hidden = n > 0;
});
