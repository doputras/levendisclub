// Only in the preview made by export.mjs: plays the part of the server, and lets you move through time.
import { publicShop, dropName } from './drop.js';

const real = window.fetch.bind(window), HOUR = 36e5, KEY = 'levendis-preview';
let set = {}; try { set = JSON.parse(sessionStorage.getItem(KEY)) ?? {}; } catch { /* starts at today */ }
const clock = () => Date.now() + (set.delta ?? 0);
const ready = real('rows.json').then((r) => r.json()).then((rows) => {
  const timed = rows.drops.filter((d) => d.opens_at), first = Math.min(...timed.map((d) => d.opens_at)), late = Math.max(0, Math.ceil((Date.now() + 36 * HOUR - first) / (168 * HOUR))) * 168 * HOUR;
  timed.forEach((d) => { d.opens_at += late; }); // the example dates never run out
  const zero = rows.drops.find((d) => d.number === 0); if (zero && set.zero) zero.opens_at = set.zero;
  return rows;
});
window.fetch = async (path, init) => {
  if (path === 'api/shop') {
    const r = await ready, now = clock();
    return Response.json(publicShop({ ...r, drops: r.drops.filter((d) => !d.closed_book || d.opens_at > now) }, now)); // the public copy has nothing to show of a secret drop once it is open
  }
  if (String(path).startsWith('api/')) return Response.json({ error: path === 'api/checkout' ? 'This is a preview, so checkout stops here.' : 'This is a preview, so no email is sent.' }, { status: 503 });
  return real(path, init);
};

const rows = await ready, sorted = [...rows.drops].sort((a, b) => a.number - b.number), options = [['', 'Today']];
for (const d of sorted) {
  if (d.closed_book) { options.push([`${d.id}:72`, `${dropName(d)}, 3 days before`], [`${d.id}:1`, `${dropName(d)}, 1 hour before`]); continue; }
  if (d.number === 0) { options.push([`${d.id}:.0045`, `Watch ${dropName(d)} open`]); continue; }
  options.push([`${d.id}:240`, `${dropName(d)}, 10 days before`], [`${d.id}:72`, `${dropName(d)}, 3 days before`], [`${d.id}:1`, `${dropName(d)}, 1 hour before`], [`${d.id}:.0045`, `Watch ${dropName(d)} open`], [`${d.id}:-1`, `${dropName(d)}, open`]);
}
const strip = document.createElement('div');
strip.innerHTML = `<style>.preview{position:fixed;z-index:14;inset:auto 0 0 0;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:8px 16px;background:var(--c-paper);color:var(--c-paper-ink);font:15px/1.3 "Special Gothic",Arial,sans-serif;border-top:1px solid var(--c-paper-ink)}.preview label{flex:none}.preview select{min-height:44px;max-width:62%;padding:0 10px;border:1px solid var(--c-paper-ink);border-radius:0;background:transparent;font:inherit;font-size:16px;color:inherit}.preview span{display:none}@media(min-width:900px){.preview span{display:inline;margin-right:auto}}a[href$=".ics"]{display:none!important}</style>
<div class="preview"><span>Prices, dates and stock are examples.</span><label for="preview-time">Preview. Show</label><select id="preview-time"></select></div>`;
document.body.append(strip);
const pick = strip.querySelector('select');
pick.append(...options.map(([value, text]) => new Option(text, value, false, value === (set.pick ?? ''))));
pick.addEventListener('change', () => {
  history.scrollRestoration = 'manual'; // otherwise the browser goes back to where the page was before
  const [id, hours] = pick.value.split(':'), d = rows.drops.find((x) => x.id === +id); let next = {};
  if (d?.number === 0) next = { pick: pick.value, zero: Date.now() + hours * HOUR };
  else if (d) next = { pick: pick.value, delta: d.opens_at - hours * HOUR - Date.now() };
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch { /* this browser keeps nothing, so the preview stays at today */ }
  if (d && document.body.dataset.page === 'home') location.hash = `drop-${d.number}`;
  document.body.dataset.page === 'product' ? location.assign('index.html' + (d ? `#drop-${d.number}` : '')) : location.reload();
});
