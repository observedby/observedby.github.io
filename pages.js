// Small helpers for the pages around the tool: copy buttons, the search in the lines and the menu on a phone.
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
async function copy(text, html, button) {
  try {
    if (html && window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]);
    else await navigator.clipboard.writeText(text);
  } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
  const old = button.dataset.old || button.textContent; button.dataset.old = old; button.textContent = 'Copied';
  clearTimeout(button.timer); button.timer = setTimeout(() => { button.textContent = old; }, 2500);
}
let from = '';
function search() {
  const words = $('#find').value.toLowerCase().split(/\s+/).filter(Boolean), items = $$('#all > li'); let n = 0;
  for (const li of items) { const on = (!from || li.dataset.draft === from) && words.every((w) => li.firstElementChild.textContent.toLowerCase().includes(w)); li.hidden = !on; if (on) n++; }
  $('#count').textContent = n ? `${n} of ${items.length} lines` : 'No line has this word. Try another one, or a shorter one.';
}
if ($('.find')) { $('.find').hidden = false; $('#find').addEventListener('input', search); }
// The example of its own: promises that could be broken unseen lose their words. A tap or the button brings them back.
const lost = $('#lost'), empty = lost ? $$('.d:not(.r-would, .r-trust)', lost) : [];
if (lost) {
  $('#see').hidden = false; empty.forEach((d, i) => { d.style.setProperty('--i', i); }); setTimeout(() => empty.forEach((d) => d.classList.add('gone', 'going')), 700);
  lost.addEventListener('click', (e) => { const d = e.target.closest('.d'); if (empty.includes(d)) d.classList.toggle('gone'); });
  $('[data-words]').addEventListener('click', (e) => { const on = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', String(on)); e.target.textContent = on ? 'Empty them again' : 'Show all words'; empty.forEach((d) => { d.classList.remove('going'); d.classList.toggle('gone', !on); }); });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-copyline],[data-copyall],[data-from]');
  if (!b) return;
  if (b.dataset.from !== undefined) { from = b.dataset.from; for (const x of $$('[data-from]')) x.setAttribute('aria-pressed', String(x === b)); search(); }
  else if (b.dataset.copyall !== undefined) copy($('#source').value, $('#rich').innerHTML, b);
  else copy($('.ob', b.closest('li')).textContent, '', b);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') for (const m of $$('.menu[open]')) { m.open = false; $('summary', m).focus(); } });
document.addEventListener('pointerdown', (e) => { for (const m of $$('.menu[open]')) if (!m.contains(e.target)) m.open = false; });
