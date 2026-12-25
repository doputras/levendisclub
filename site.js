import { products, find, image, PRICE, change, count, load, save } from './shop.js';
import { mount } from './motion.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = $('.lc');
const onHome = document.body.dataset.page === 'home';
const home = onHome ? '' : './';
const INSTAGRAM = 'https://www.instagram.com/levendisclub/';
const url = (p) => `product.html?item=${p.id}`;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- parts both pages share ---------- */
const panel = (id, title, body, look = 'on-paper') => `<dialog class="panel ${look}" id="${id}" aria-labelledby="${id}-h">
  <div class="panel-head"><h2 id="${id}-h">${title}</h2><button type="button" data-close><span>Close</span></button></div>${body}</dialog>`;
const guide = (sizes) => `<table class="guide-table"><thead><tr>${['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'].map((h) => `<th scope="col" style="width: 20%">${h}</th>`).join('')}</tr></thead>
  <tbody>${sizes.map((s) => `<tr><th scope="row">${s}</th>${'<td>00</td>'.repeat(4)}</tr>`).join('')}</tbody></table>`;
const pause = '<button type="button" class="link moves" data-pause><span>Pause motion</span></button>';

$('.bar').innerHTML = `
  <button type="button" data-panel="menu" aria-haspopup="dialog">Menu</button>
  <a class="bar-logo" href="${home}#top" aria-label="Levendis Club, home"><img src="img/monogram.webp" width="150" height="195" alt=""></a>
  <button type="button" data-stay data-panel="bag" aria-haspopup="dialog"></button>`;

$('.foot').innerHTML = `
  <div class="foot-links">
    <div><h2>Shop</h2>${products.map((p) => `<a href="${url(p)}">${p.name}</a>`).join('')}</div>
    <div><h2>Help</h2><a href="#guide" data-panel="guide">Size guide</a><a href="#shipping" data-panel="shipping">Shipping and returns</a><a href="${INSTAGRAM}">Contact</a></div>
    <div><h2>Club</h2><a href="${INSTAGRAM}">Instagram @levendisclub</a><a href="${home}#join">New releases</a></div>
  </div>
  <p class="foot-name"><img src="img/wordmark.webp" width="2007" height="623" alt="Levendis Club" loading="lazy"></p>
  <div class="foot-end"><span class="quiet">© Levendis Club. Preview site: prices, sizes, stock and wording are not final.</span>${onHome ? pause : ''}<a class="link" href="#top"><span>Back to top</span></a></div>`;

root.insertAdjacentHTML('beforeend',
  panel('menu', 'Menu', `
    <ul class="big">${products.map((p) => `<li><a href="${url(p)}">${p.name}</a></li>`).join('')}</ul>
    <div class="menu-more"><a href="${home}#join" data-close>New releases</a><a href="#guide" data-panel="guide">Size guide</a><a href="#shipping" data-panel="shipping">Shipping and returns</a><a href="${INSTAGRAM}">Contact</a></div>`, 'menu on-dark')
  + panel('bag', 'Bag', '<div class="bag-in"></div>')
  + panel('guide', 'Size guide', `<p class="quiet">Measured flat, in centimetres. Real measurements will be added before launch.</p>${guide(products[0].sizes)}`, 'guide on-paper')
  + panel('shipping', 'Shipping and returns', `<p>Delivery times, costs and returns will be confirmed before launch.</p><p>Have a question now? <a href="${INSTAGRAM}" style="text-decoration: underline">Message us on Instagram</a>.</p>`, 'guide on-paper'));

function open(id) { $$('dialog[open]').forEach((d) => d.close()); $('#' + id).showModal(); }

/* ---------- bag ---------- */
let bag = load();
function paint(added) {
  const n = count(bag), b = $('.bar [data-panel="bag"]');
  b.textContent = `Bag ${n}`;
  b.setAttribute('aria-label', `Bag ${n}, ${n === 1 ? 'piece' : 'pieces'}`);
  const row = (l) => {
    const p = find(l.id), who = `${p.name}, ${l.size}`;
    return `<div class="bag-row"><img ${p.night ? 'class="night"' : ''} src="${image(p.id, 'front')}" alt=""><div>
      <p style="font-weight: 500"><a href="${url(p)}">${p.name}</a></p><p>${p.sizes.length > 1 ? 'Size ' : ''}${l.size}</p><p>${PRICE}</p>
      <div class="qty" data-id="${l.id}" data-line="${l.size}"><button type="button" data-q="-1" aria-label="Remove one ${who}">&minus;</button><output aria-label="Quantity of ${who}">${l.qty}</output><button type="button" data-q="1" aria-label="Add one ${who}" ${l.qty >= 9 ? 'disabled' : ''}>+</button></div></div></div>`;
  };
  $('.bag-in').innerHTML = n ? `${added ? `<p role="status">Added to your bag: ${added.name}.</p>` : ''}${bag.map(row).join('')}
    <div class="bag-total"><span>Total</span><span>${PRICE}</span></div>
    <p style="padding-top: 16px">Checkout opens at launch. Until then, message us on Instagram.</p>
    <a class="btn" href="${INSTAGRAM}">Message us</a><button type="button" class="link" data-close><span>Keep looking</span></button>` : `
    <p>Your bag is empty. Pieces you add will show up here.</p><a class="btn" href="${home}#shop" data-close>See the collection</a>`;
}
function add(id, size, qty, added) { bag = change(load(), id, size, qty); save(bag); paint(added); }
addEventListener('storage', () => { bag = load(); paint(); });
addEventListener('pageshow', (e) => { if (e.persisted) { bag = load(); paint(); } });
paint();

/* ---------- collection tiles ---------- */
const tile = (p) => `<article class="tile${p.night ? ' night' : ''}"><span class="tile-pic"><img src="${image(p.id, 'front')}" alt="${p.name}, front" loading="lazy"><img src="${image(p.id, p.other)}" alt="${p.name}, ${p.other}" loading="lazy"></span>
  <label class="flip"><input type="checkbox" aria-label="Show the ${p.other} of ${p.the}"><span>${p.other === 'side' ? 'Side' : 'Back'}</span><span>Front</span></label>
  <p class="tile-line"><a href="${url(p)}">${p.name}</a><span>${PRICE}</span></p></article>`;

/* ---------- product page ---------- */
const item = onHome ? null : find(new URLSearchParams(location.search).get('item'));
let size = item?.sizes.length === 1 ? item.sizes[0] : '', note = '';

function productPage(p) {
  const { near } = p, night = p.night ? ' night' : '';
  const one = p.sizes.length === 1; // nothing to choose
  const picker = one ? '' : `<div class="sizes" role="group" aria-label="Size">${p.sizes.map((s) => `<button type="button" data-size="${s}" ${p.soldOut.includes(s) ? `class="gone" aria-label="${s}, sold out"` : ''}>${s}</button>`).join('')}</div><p class="size-note" role="status"></p>`;
  const buttons = `<button type="button" class="btn" data-add>Add to bag</button><a class="btn" data-ask href="${INSTAGRAM}" hidden>Message us</a>`;
  const whole = (i, [view]) => i === 0 || view === p.other; // the piece on its own, not a close-up
  const shot = (s, i) => `<figure class="shot ${s[2]} ${whole(i, s) ? 'whole' : 'near-shot'}"><img src="${image(p.id, s[0])}" alt="${s[1]}" style="object-position: ${s[3] ?? '50% 50%'}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></figure>`;
  const thumb = (s, i) => `<button type="button" class="${whole(i, s) ? 'whole' : ''}" data-go="${i}" aria-label="Show photo ${i + 1}: ${s[1]}" aria-current="${i === 0}"><img src="${image(p.id, s[0])}" alt="" style="object-position: ${s[3] ?? '50% 50%'}"></button>`;
  document.title = `${p.name} | Levendis Club`;
  $('#main').innerHTML = `
  <section class="a-pdp on-paper" data-tone="light" aria-label="${p.name}"><div class="a-pdp-grid">
    <div><h1 class="big a-name" data-rise>${p.name}</h1>
      <div class="shots a-shots${night}" tabindex="0" role="group" aria-label="Photos of ${p.the}">${p.shots.map(shot).join('')}</div>
      <div class="thumbs a-thumbs${night}">${p.shots.map(thumb).join('')}</div></div>
    <div class="buy" id="buy">
      <div class="buy-lead"><p class="price">${PRICE}</p></div>
      <p class="buy-text">${p.text}</p>
      <div class="size-head"><span>${one ? size : 'Size'}</span>${one ? '' : '<button type="button" class="link" data-panel="guide"><span>Size guide</span></button>'}</div>
      ${picker}<div data-buy>${buttons}</div>
      <div class="more">
        <details open><summary>Material and details</summary><div class="more-in"><ul>${p.details.map((d) => `<li>${d}</li>`).join('')}</ul><dl class="spec"><dt>Fabric</dt><dd>To be confirmed</dd><dt>Care</dt><dd>To be confirmed</dd><dt>Made in</dt><dd>To be confirmed</dd></dl></div></details>
        <details><summary>Shipping and returns</summary><div class="more-in"><p>Delivery times, costs and returns will be confirmed before launch.</p></div></details>
      </div>
    </div>
  </div></section>
  <section class="word-scene on-dark" data-tone="dark" aria-label="Close-up" style="margin-top: 72px">
    <div class="print" data-ht="enter" data-ht-focus="${near.focus}" data-ht-cell="${near.cell}" data-ht-lo="${near.from}" data-ht-hi="${near.to}" data-ht-gamma="${near.gamma}" data-ht-rest="${near.rest}">
      <picture><source media="(min-width: 900px)" srcset="${image(p.id, 'near-wide')}"><img src="${image(p.id, 'near-tall')}" alt="${near.alt}"></picture><canvas aria-hidden="true"></canvas></div>
    <div class="word-line"><p>${near.line}</p><button type="button" class="link" data-swap><span class="see-photo">Show photo</span><span class="see-print">Show print</span></button></div>
  </section>
  <section class="rail on-paper" data-tone="light" aria-labelledby="rail-h"><h2 class="big" id="rail-h" data-rise>More pieces</h2>
    <div class="sheet">${products.filter((x) => x !== p).slice(0, 4).map(tile).join('')}</div></section>`;
  root.insertAdjacentHTML('beforeend', `<div class="dock on-paper" data-dock>${one ? '' : '<button type="button" class="pick" data-panel="sizes" aria-haspopup="dialog">Size</button>'}<button type="button" class="btn" data-add>Add to bag</button></div>`
    + panel('sizes', 'Choose a size', picker + buttons));

  const strip = $('.a-shots');
  strip.addEventListener('scroll', () => { const at = Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)); $$('.thumbs button').forEach((b, i) => b.setAttribute('aria-current', i === at)); }, { passive: true });
  choose();
}
function choose() {
  const gone = item.soldOut.includes(size);
  $$('[data-size]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.size === size));
  $$('.size-note').forEach((n) => { n.textContent = note; });
  $$('[data-buy] [data-add], #sizes [data-add]').forEach((b) => { b.hidden = gone; });
  $$('[data-ask]').forEach((b) => { b.hidden = !gone; });
  const pick = $('.dock .pick');
  if (pick && size) pick.textContent = `Size ${size}`;
}

if (onHome) $('#sheet').innerHTML = products.map(tile).join('');
else if (item) productPage(item);
else {
  document.title = 'Not found | Levendis Club';
  $('#main').innerHTML = `<section class="missing on-paper" data-tone="light"><h1 class="big">Not here</h1><p>We could not find that piece. The link may be old or mistyped.</p><a class="btn" href="./#shop">See the collection</a></section>`;
}

/* ---------- motion ---------- */
const motion = mount(root);
/* the pinned scenes got their height just now, so jump again when the address points at a section */
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });

/* ---------- clicks ---------- */
let paused = false;
document.addEventListener('click', (e) => {
  const on = (s) => e.target.closest(s);
  let b;
  if ((b = on('[data-panel]'))) { e.preventDefault(); open(b.dataset.panel); }
  else if (on('[data-close]')) on('dialog').close();
  else if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); }
  else if ((b = on('[data-q]'))) {
    const { id, line } = b.parentElement.dataset, q = b.dataset.q;
    add(id, line, +q);
    const row = $$('.qty').find((x) => x.dataset.id === id && x.dataset.line === line); // the list was redrawn, so put focus back
    ((row && $(`[data-q="${q}"]:not(:disabled)`, row)) || $('#bag [data-close]')).focus();
  } else if ((b = on('[data-size]'))) {
    size = b.dataset.size;
    note = item.soldOut.includes(size) ? `${size} is sold out. Message us on Instagram to ask if it is coming back.` : '';
    choose();
  } else if ((b = on('[data-add]'))) {
    const gone = item.soldOut.includes(size);
    if (!size) note = 'Choose a size first.';
    if (size && !gone) { note = ''; add(item.id, size, 1, item); open('bag'); } else if (b.closest('.dock')) open('sizes');
    choose();
  } else if ((b = on('[data-go]'))) { const s = $('.a-shots'); s.scrollTo({ left: s.clientWidth * b.dataset.go, behavior: still() ? 'instant' : 'smooth' }); }
  else if ((b = on('[data-swap]'))) motion.toggle($('.print', b.closest('section')));
  else if (on('[data-pause]')) { paused = !paused; motion.setPaused(paused); $$('[data-pause] span').forEach((s) => { s.textContent = paused ? 'Play motion' : 'Pause motion'; }); }
});
