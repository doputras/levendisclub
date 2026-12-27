// One drop on the dark stage: the clock, the dots, and the moment they turn into photos.
import { PRINT, rupiah, when } from './drop.js';
import { flat, toBlob } from './flat.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = (n) => String(Math.floor(n)).padStart(2, '0');
/* every dot is one piece; an empty dot is held or sold */
export const dots = (x) => (x.made <= 60 ? `<div class="dots" aria-hidden="true">${'<i class="on"></i>'.repeat(x.left ?? x.made)}${'<i></i>'.repeat(x.made - (x.left ?? x.made))}</div>` : '');
export const leftText = (x) => (x.left ? `${x.left} left` : x.held ? 'All held at checkout' : 'Sold out');
export const print = (src, at) => `<div class="print" data-ht="hold" data-ht-lo="0" data-ht-hi="1" data-ht-gamma="1.1" data-ht-pace="2.6" data-ht-from="${at}" data-ht-rest="${at}"><img src="${esc(src)}" alt=""><canvas aria-hidden="true"></canvas></div>`;
export const GONE = .14;

export function caption(x, d, link) {
  if (!d.opened) return `<b>${esc(x.name)}</b><span>${x.made} made</span>${dots(x)}`;
  const name = link ? `<a href="${link(x)}">${esc(x.name)}</a>` : esc(x.name);
  return `<b>${name}</b><span>${x.left || x.held ? rupiah(x.price) : `${x.made} made`}</span><span>${d.state === 'gone' && x.left ? 'Closed' : leftText(x)}</span>${dots(x)}`;
}
const at = (x, d) => (d.opened ? (x.left || x.held) && d.state !== 'gone' ? 1 : GONE : PRINT[d.stage]);
export function stage(d, { link, foot = '', small, peek = (x) => x.peek } = {}) {
  const line = d.state === 'soon' ? `Opens ${when(d.opens_at)}` : d.state === 'paused' ? 'Paused. We will be back shortly' : d.opened ? `${d.made} pieces made` : '';
  return `<section class="drop on-dark${small ? ' later' : ''}" id="drop-${d.number}" data-drop="${d.id}" data-tone="dark" aria-labelledby="drop-${d.number}-h">
    <div class="drop-head"><h2 id="drop-${d.number}-h">${esc(d.name)}</h2><p data-line>${line}</p></div>
    <p class="clock big" data-clock role="timer"></p>
    <div class="drop-tiles" style="--n: ${Math.min(d.designs.length, 6)}; --m: ${d.designs.length === 1 ? 1 : d.designs.length % 3 === 0 ? 3 : 2}">${d.designs.map((x) => `<figure data-design="${x.id}">${print(peek(x), at(x, d))}<figcaption>${caption(x, d, link)}</figcaption></figure>`).join('')}</div>
    <div class="drop-foot">${foot}</div></section>`;
}
/* Dots about a sixth of the picture wide, whatever the screen. Call before the press starts. */
export const sizeDots = (root) => root.querySelectorAll('.print[data-ht="hold"]').forEach((p) => p.setAttribute('data-ht-cell', Math.max(12, Math.round(p.clientWidth / 6))));

export function clock(el, d, now) {
  const left = d.opened ? 0 : Math.max(0, Math.ceil((d.opens_at - now) / 1000)), c = el.querySelector('[data-clock]');
  const word = d.state === 'gone' ? (d.left ? 'Closed' : 'Sold out') : d.state === 'paused' ? 'Paused' : left ? '' : d.opened ? 'Open now' : 'Opening';
  if (word) { if (c.dataset.word !== word) c.dataset.word = c.textContent = word; return; }
  delete c.dataset.word;
  const parts = [[left / 86400, 'days'], [left / 3600 % 24, 'hours'], [left / 60 % 60, 'minutes'], [left % 60, 'seconds']];
  if (c.childElementCount !== 4) c.innerHTML = parts.map(([, t]) => `<span><b></b><i>${t}</i></span>`).join('');
  parts.forEach(([n], i) => { const b = c.children[i].firstChild, v = pad(n); if (b.textContent !== v) b.textContent = v; });
}
const swap = (print, src, then) => new Promise((ok) => { if (print.querySelector('img').getAttribute('src') === src) { then?.(); return ok(); } const done = () => { clearTimeout(t); then?.(); ok(); }, t = setTimeout(done, 4000); print.addEventListener('printed', done, { once: true }); print.querySelector('img').src = src; });

/** The next split: a sharper sneak peek arrives, and the dots divide. */
export const split = (el, d, motion, peek = (x) => x.peek) => Promise.all(d.designs.map((x) => { const p = el.querySelector(`[data-design="${x.id}"] .print`); return swap(p, peek(x), () => motion.set(p, PRINT[d.stage])); }));
/** Opening: the real photos go on the press at the same dot size, then the dots give way. */
export async function reveal(el, d, motion, link, src = (p) => p.src) {
  el.querySelector('[data-line]').textContent = `${d.left} of ${d.made} left`;
  await Promise.all(d.designs.map(async (x) => {
    const f = el.querySelector(`[data-design="${x.id}"]`), p = f.querySelector('.print'), front = x.photos.find((q) => q.kind === 'front');
    f.querySelector('figcaption').innerHTML = caption(x, d, link);
    try {
      const c = await flat(await (await fetch(src(front))).blob(), { night: x.night, cutout: front.cutout });
      await swap(p, URL.createObjectURL(await toBlob(c, 'image/jpeg', .9)), () => motion.set(p, x.left || x.held ? 1 : GONE));
    } catch { p.querySelector('img').src = src(front); motion.set(p, 1); }
    p.querySelector('img').alt = `${x.name}, front`;
  }));
}
