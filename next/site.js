import { designsOf, ask, getShop, now, change, clean, count, loadBag, saveBag, store } from './shop.js';
import { rupiah, when, nextSplit } from './drop.js';
import { mount } from './motion.js';
import { esc, stage, sizeDots, clock, split, reveal, dots, leftText, print, GONE } from './stage.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = $('.lc'), page = document.body.dataset.page, onHome = page === 'home', home = onHome ? '' : 'index.html';
const INSTAGRAM = 'https://www.instagram.com/levendisclub/';
const url = (x) => `product.html?item=${x.id}`;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* The opening should not wait for a slow connection, so the page goes on without the shop after four seconds. */
let trouble = '', shop = { drops: [] };
if (page !== 'order') try { shop = await Promise.race([getShop(), new Promise((_, no) => setTimeout(no, 4000, new Error('The shop is slow to answer. Reload the page to try again.')))]); } catch (e) { trouble = e.message; }
let designs = designsOf(shop);
const find = (id) => designs.find((x) => x.id === +id);
const photo = (x, kind) => x.photos.find((p) => p.kind === kind);

/* ---------- parts every page shares ---------- */
const panel = (id, title, body, look = 'on-paper') => `<dialog class="panel ${look}" id="${id}" aria-labelledby="${id}-h">
  <div class="panel-head"><h2 id="${id}-h">${title}</h2><button type="button" data-close><span>Close</span></button></div>${body}</dialog>`;
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const guide = `<table class="guide-table"><thead><tr>${['Size', 'Chest', 'Length', 'Shoulder', 'Sleeve'].map((h) => `<th scope="col" style="width: 20%">${h}</th>`).join('')}</tr></thead>
  <tbody>${SIZES.map((s) => `<tr><th scope="row">${s}</th>${'<td>00</td>'.repeat(4)}</tr>`).join('')}</tbody></table>`;
const pause = '<button type="button" class="link moves" data-pause><span>Pause motion</span></button>';
const dropLinks = shop.drops.map((d) => `<a href="${home}#drop-${d.number}" data-close>${esc(d.name)}</a>`);

$('.bar').innerHTML = `
  <button type="button" data-panel="menu" aria-haspopup="dialog">Menu</button>
  <a class="bar-logo" href="${home}#top" aria-label="Levendis Club, home"><img src="img/monogram.webp" width="150" height="195" alt=""></a>
  <button type="button" data-stay data-panel="bag" aria-haspopup="dialog"></button>`;

$('.foot').innerHTML = `
  <div class="foot-links">
    <div><h2>Drops</h2>${dropLinks.slice(0, 6).join('') || `<a href="${home}#shop">The shop</a>`}</div>
    <div><h2>Help</h2><a href="#guide" data-panel="guide">Size guide</a><a href="#shipping" data-panel="shipping">Shipping and returns</a><a href="${INSTAGRAM}">Contact</a></div>
    <div><h2>Club</h2><a href="${INSTAGRAM}">Instagram @levendisclub</a><a href="${home}#join">New releases</a></div>
  </div>
  <p class="foot-name"><img src="img/wordmark.webp" width="2007" height="623" alt="Levendis Club" loading="lazy"></p>
  <div class="foot-end"><span class="quiet">© Levendis Club. Preview site: products, prices and wording are not final.</span>${onHome ? pause : ''}<a class="link" href="#top"><span>Back to top</span></a></div>`;

root.insertAdjacentHTML('beforeend',
  panel('menu', 'Menu', `
    <ul class="big">${(dropLinks.length ? dropLinks : [`<a href="${home}#shop" data-close>The shop</a>`]).slice(0, 5).map((a) => `<li>${a}</li>`).join('')}</ul>
    <div class="menu-more"><a href="${home}#join" data-close>New releases</a><a href="#guide" data-panel="guide">Size guide</a><a href="#shipping" data-panel="shipping">Shipping and returns</a><a href="${INSTAGRAM}">Contact</a></div>`, 'menu on-dark')
  + panel('bag', 'Bag', '<div class="bag-in"></div>')
  + panel('guide', 'Size guide', `<p class="quiet">Measured flat, in centimetres. Real measurements will be added before launch.</p>${guide}`, 'guide on-paper')
  + panel('shipping', 'Shipping and returns', `<p>You choose the courier at checkout and see its price before you pay. We ship within Indonesia.</p><p>Returns will be confirmed before launch. Have a question now? <a href="${INSTAGRAM}" style="text-decoration: underline">Message us on Instagram</a>.</p>`, 'guide on-paper'));

function open(id) { $$('dialog[open]').forEach((d) => d.close()); $('#' + id).showModal(); }

/* ---------- bag ---------- */
let bag = clean(loadBag(), designs);
function paint(message = '') {
  const n = count(bag), b = $('.bar [data-panel="bag"]');
  b.textContent = `Bag ${n}`; b.setAttribute('aria-label', `Bag ${n}, ${n === 1 ? 'piece' : 'pieces'}`);
  if (page === 'order') { b.hidden = true; return; }
  const row = (l) => {
    const x = find(l.id), who = esc(`${x.name}, ${l.size}`), more = change(bag, x, l.size) !== bag;
    return `<div class="bag-row"><img class="${x.night ? 'night' : ''}" src="${photo(x, 'front').src}" alt=""><div>
      <p style="font-weight: 500"><a href="${url(x)}">${esc(x.name)}</a></p><p>${x.sizes.length > 1 ? 'Size ' : ''}${esc(l.size)}</p><p>${rupiah(x.price)}</p>
      <div class="qty" data-id="${l.id}" data-line="${esc(l.size)}"><button type="button" data-q="-1" aria-label="Remove one ${who}">&minus;</button><output aria-label="Quantity of ${who}">${l.qty}</output><button type="button" data-q="1" aria-label="Add one ${who}" ${more ? '' : 'disabled'}>+</button></div></div></div>`;
  };
  $('.bag-in').innerHTML = `<p role="status" class="bag-note">${esc(message)}</p>` + (n ? `${bag.map(row).join('')}
    <div class="bag-total"><span>Total, before shipping</span><span>${rupiah(bag.reduce((t, l) => t + find(l.id).price * l.qty, 0))}</span></div>
    <p class="quiet" style="padding-top: 12px">Pieces are not held while they are in your bag. When you check out, we hold them for 10 minutes.</p>
    <div data-human></div><button type="button" class="btn" data-checkout>Check out</button><button type="button" class="link" data-close><span>Keep looking</span></button>` : `
    <p>Your bag is empty. Pieces you add will show up here.</p><a class="btn" href="${home}#shop" data-close>See the drops</a>`);
}
const keep = (next, message) => { bag = next; saveBag(bag); paint(message); };
addEventListener('storage', () => { bag = clean(loadBag(), designs); paint(); });
addEventListener('pageshow', (e) => { if (e.persisted) refresh(); });
paint();

/* Cloudflare's bot check. It stays out of sight unless it needs an answer. */
let script;
function human(box) {
  if (!shop.siteKey) return Promise.resolve();
  script ??= new Promise((ok, no) => { const s = Object.assign(document.createElement('script'), { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', onload: ok, onerror: () => { script = undefined; no(new Error('The bot check did not load. Try again.')); } }); document.head.append(s); });
  return script.then(() => new Promise((ok, no) => { box.innerHTML = ''; const el = box.appendChild(document.createElement('div')); turnstile.render(el, { sitekey: shop.siteKey, appearance: 'interaction-only', callback: ok, 'error-callback': () => { no(new Error('The bot check did not work. Reload the page and try again.')); return true; } }); }));
}
async function checkout(b) {
  b.disabled = true; b.textContent = 'Holding your pieces';
  try {
    /* The browser picks the order's secret name first. If the answer gets lost, the next try gives those pieces back. */
    const previous = [].concat(store.get('levendis-order') ?? []).slice(0, 4), mine = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join(''), check = await human($('[data-human]'));
    store.set('levendis-order', [mine, ...previous]);
    const { token } = await ask('api/checkout', { items: bag, token: mine, previous, check });
    store.set('levendis-order', [token]); location.href = 'order?o=' + token;
  } catch (e) { await refresh(); keep(clean(bag, designs), e.message); $('.bag-note').scrollIntoView({ block: 'nearest' }); }
}

/* ---------- drops on the home page ---------- */
/* The main photo of some designs is their back, so the button never says which side comes next. */
const alt = (x, p) => p.alt || `${x.name}, ${p.kind}`;
const pic = (p, alt) => `<img class="${p.cutout ? '' : 'full'}" src="${p.src}" alt="${esc(alt)}" loading="lazy">`;
function tile(x) {
  const front = photo(x, 'front'), back = photo(x, 'back'), gone = !x.left && !x.held;
  return `<article class="tile${x.night ? ' night' : ''}${gone ? ' is-gone' : ''}" data-tile="${x.id}">${gone ? print(x.peek, GONE) : `<span class="tile-pic">${pic(front, alt(x, front))}${back ? pic(back, alt(x, back)) : ''}</span>`}
  ${back && !gone ? `<label class="flip"><input type="checkbox" aria-label="Show the other side of ${esc(x.name)}"><span>Other side</span></label>` : ''}
  <div class="tile-line"><a href="${url(x)}">${esc(x.name)}</a><span>${gone ? `${x.made} made` : rupiah(x.price)}</span><span class="quiet" data-left>${leftText(x)}</span><div data-dots>${dots(x)}</div></div></article>`;
}
const collection = (d) => `<section class="shop on-paper" id="drop-${d.number}" data-drop="${d.id}" data-tone="light" aria-labelledby="drop-${d.number}-h">
  <div class="shop-head"><h2 class="big" id="drop-${d.number}-h" data-rise>${esc(d.name)}</h2><p data-sum>${sum(d)}</p></div><div class="sheet" style="--n: ${Math.min(3, d.designs.length)}">${d.designs.map(tile).join('')}</div></section>`;
const sum = (d) => (d.state === 'paused' ? 'Paused. We will be back shortly' : d.opens_at ? `${d.left} of ${d.made} left` : `${d.left} left`);
const remind = (d) => (d.state !== 'soon' ? '' : `<p>${d.designs.length} ${d.designs.length === 1 ? 'design' : 'designs'}, ${d.made} numbered pieces. <span data-next></span></p>
  <form class="remind" data-remind="${d.id}" novalidate><label for="mail-${d.id}">One email, an hour before it opens</label><div><input id="mail-${d.id}" name="email" type="email" autocomplete="email" placeholder="name@example.com" required><button class="btn">Remind me</button></div><div data-human></div><p role="status"></p></form>
  <a class="link" href="api/drops/${d.id}.ics"><span>Add to calendar</span></a>`);
function nextText(d) { const t = nextSplit(d.opens_at, now()); return t < d.opens_at ? `The dots split again on ${when(t)}.` : 'Next, the dots turn into photos.'; }

if (onHome) {
  let soon = 0;
  $('#shop').innerHTML = shop.drops.map((d) => ((d.state === 'open' || d.state === 'paused') && d.opened ? collection(d) : stage(d, { link: url, foot: remind(d), small: d.state === 'gone' || soon++ > 0 }))).join('')
    || `<section class="missing on-paper" data-tone="light"><h2 class="big">${trouble ? 'One moment' : 'Nothing out yet'}</h2><p>${esc(trouble) || 'There is no drop right now. The next one is announced on Instagram.'}</p>${trouble ? '<button type="button" class="btn" data-reload>Reload</button>' : `<a class="btn" href="${INSTAGRAM}">Follow @levendisclub</a>`}</section>`;
}

/* ---------- product page ---------- */
const item = page === 'product' ? find(new URLSearchParams(location.search).get('item')) : null;
let size = item?.sizes.length === 1 ? item.sizes[0].size : '', note = '';
const stock = (s) => find(item.id).sizes.find((x) => x.size === s) ?? { left: 0, held: 0 };

function productPage(x) {
  const one = x.sizes.length === 1, close = photo(x, 'close'), shots = x.photos.filter((p) => p.kind !== 'close'), night = x.night ? ' night' : '', others = designs.filter((o) => o.id !== x.id && o.drop.state !== 'gone').slice(0, 4);
  const picker = one ? '' : `<div class="sizes" role="group" aria-label="Size">${x.sizes.map((s) => `<button type="button" data-size="${esc(s.size)}">${esc(s.size)}</button>`).join('')}</div>`;
  const buttons = `<p class="size-note" role="status"></p><button type="button" class="btn" data-add>Add to bag</button>`;
  const place = (i) => (i === 0 ? 'lead' : i === shots.length - 1 && i % 2 ? 'wide' : 'half');
  document.title = `${x.name} | Levendis Club`;
  $('#main').innerHTML = `
  <section class="a-pdp on-paper" data-tone="light" aria-label="${esc(x.name)}"><div class="a-pdp-grid">
    <div><h1 class="big a-name" data-fit data-rise>${esc(x.name)}</h1>
      <div class="shots a-shots${night}" tabindex="0" role="group" aria-label="Photos of ${esc(x.name)}">${shots.map((p, i) => `<figure class="shot ${place(i)} ${p.cutout ? 'whole' : 'near-shot'}"><img src="${p.src}" alt="${esc(alt(x, p))}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></figure>`).join('')}</div>
      <div class="thumbs a-thumbs${night}" ${shots.length < 2 ? 'hidden' : ''}>${shots.map((p, i) => `<button type="button" class="${p.cutout ? 'whole' : ''}" data-go="${i}" aria-label="Show photo ${i + 1}: ${esc(alt(x, p))}" aria-current="${i === 0}"><img src="${p.src}" alt=""></button>`).join('')}</div></div>
    <div class="buy" id="buy">
      <div class="buy-lead"><p class="price">${rupiah(x.price)}</p><a class="link" href="index.html#drop-${x.drop.number}"><span>${esc(x.drop.name)}</span></a></div>
      <p class="buy-text">${esc(x.text)}</p>
      <div class="run"><p data-run></p><div data-dots></div></div>
      <div class="size-head"><span>${one ? esc(size) : 'Size'}</span>${one ? '' : '<button type="button" class="link" data-panel="guide"><span>Size guide</span></button>'}</div>
      ${picker}<div data-buy>${buttons}</div>
      <div class="more">
        <details open><summary>Material and details</summary><div class="more-in"><ul>${x.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul></div></details>
        <details><summary>Shipping and returns</summary><div class="more-in"><p>You choose the courier at checkout and see its price before you pay. We ship within Indonesia.</p></div></details>
      </div>
    </div>
  </div></section>
  ${close ? `<section class="word-scene on-dark" data-tone="dark" aria-label="Close-up" style="margin-top: 72px">
    <div class="print" data-ht="enter" data-ht-focus=".5 .42" data-ht-cell="${innerWidth < 900 ? 28 : 40}" data-ht-lo="${close.lo}" data-ht-hi="${close.hi}" data-ht-gamma=".95" data-ht-rest=".48"><img src="${close.src}" alt="${esc(alt(x, close))}"><canvas aria-hidden="true"></canvas></div>
    <div class="word-line"><p>${esc(close.alt)}</p><button type="button" class="link" data-swap><span class="see-photo">Show photo</span><span class="see-print">Show print</span></button></div>
  </section>` : ''}
  ${others.length ? `<section class="rail on-paper" data-tone="light" aria-labelledby="rail-h"><h2 class="big" id="rail-h" data-rise>More pieces</h2><div class="sheet">${others.map(tile).join('')}</div></section>` : '<div style="height: 72px"></div>'}`;
  root.insertAdjacentHTML('beforeend', `<div class="dock on-paper" data-dock>${one ? '' : '<button type="button" class="pick" data-panel="sizes" aria-haspopup="dialog">Size</button>'}<button type="button" class="btn" data-add>Add to bag</button></div>` + panel('sizes', 'Choose a size', picker + buttons));
  const strip = $('.a-shots');
  strip.addEventListener('scroll', () => { const at = Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)); $$('.thumbs button').forEach((b, i) => b.setAttribute('aria-current', i === at)); }, { passive: true });
  choose();
}
function choose() {
  const x = find(item.id), s = size && stock(size), open = x.drop.state === 'open';
  $$('[data-size]').forEach((b) => { const v = stock(b.dataset.size); b.setAttribute('aria-pressed', b.dataset.size === size); b.classList.toggle('gone', !v.left); b.setAttribute('aria-label', `${b.dataset.size}, ${leftText(v).toLowerCase()}`); });
  const stockNote = !s ? '' : s.left ? (s.left <= 3 ? `Only ${s.left} left${x.sizes.length > 1 ? ` in ${size}` : ''}.` : `${s.left} left${x.sizes.length > 1 ? ` in ${size}` : ''}.`) : s.held ? 'Someone is checking out with the last one. It may come back in a few minutes.' : `${x.sizes.length > 1 ? size + ' is s' : 'S'}old out.`;
  $$('.size-note').forEach((n) => { n.textContent = note || stockNote; });
  $$('[data-add]').forEach((b) => { b.disabled = !open || !!(s && !s.left) || (!x.left); b.textContent = !open ? (x.drop.state === 'paused' ? 'Paused for a moment' : 'Closed') : !x.left && !x.held ? 'Sold out' : 'Add to bag'; });
  $('[data-run]').textContent = `${x.made} made, each with its own number. ${leftText(x)}.`; $('.run [data-dots]').innerHTML = dots(x);
  const pick = $('.dock .pick'); if (pick && size) pick.textContent = `Size ${size}`;
}
if (item) productPage(item);
else if (page === 'product') {
  document.title = 'Not here | Levendis Club';
  $('#main').innerHTML = `<section class="missing on-paper" data-tone="light"><h1 class="big">${trouble ? 'One moment' : 'Not here'}</h1><p>${esc(trouble) || 'This piece is not out, or the link is mistyped. If it belongs to a coming drop, it shows up here when that opens.'}</p>${trouble ? '<button type="button" class="btn" data-reload>Reload</button>' : '<a class="btn" href="index.html#shop">See the drops</a>'}</section>`;
}
/* long names shrink until they fit on one line */
function fit() { $$('[data-fit]').forEach((h) => { h.style.fontSize = ''; const room = h.clientWidth - parseFloat(getComputedStyle(h).paddingLeft) * 2, need = Object.assign(document.createRange(), {}); need.selectNodeContents(h); const w = need.getBoundingClientRect().width; if (w > room) h.style.fontSize = parseFloat(getComputedStyle(h).fontSize) * room / w * .99 + 'px'; }); }
if (item) { fit(); document.fonts?.ready.then(fit); addEventListener('resize', fit); }

/* ---------- motion ---------- */
sizeDots(root);
const motion = mount(root);
/* the sections were just made, so jump again when the address points at one */
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });

/* ---------- the clock, and keeping up with the server ---------- */
const stages = shop.drops.filter((d) => d.state === 'soon' && onHome).map((d) => ({ d, el: $(`[data-drop="${d.id}"]`), busy: false }));
shop.drops.filter((d) => onHome && $(`[data-drop="${d.id}"] [data-clock]`)).forEach((d) => clock($(`[data-drop="${d.id}"]`), d, now()));
async function second() {
  for (const s of stages) {
    if (s.d.opened) continue;
    clock(s.el, s.d, now());
    const next = $('[data-next]', s.el); if (next) { const t = nextText(s.d); if (next.textContent !== t) next.textContent = t; }
    if (s.busy || now() < (s.at ??= nextSplit(s.d.opens_at, now()))) continue;
    s.busy = true; // the next split, or the opening
    await new Promise((ok) => setTimeout(ok, Math.random() * 700)); // so that every visitor does not ask in the same instant
    await refresh(); const d = shop.drops.find((x) => x.id === s.d.id);
    if (d) {
      const was = s.d; s.d = d;
      if (d.opened) { $('.drop-foot', s.el).innerHTML = '<p>It is open. Choose a piece to see its sizes.</p>'; clock(s.el, d, now()); reveal(s.el, d, motion, url); } else if (d.stage !== was.stage) { d.designs.forEach((x) => { $(`[data-design="${x.id}"] figcaption b`, s.el).textContent = x.name ?? ''; }); await split(s.el, d, motion); }
    }
    s.at = undefined; s.busy = false;
  }
}
let asked = Date.now();
async function refresh() {
  asked = Date.now();
  try { shop = await getShop(); } catch { return; }
  designs = designsOf(shop); trouble = '';
  if (page === 'product' && item && find(item.id)) choose();
  for (const d of shop.drops.filter((x) => x.opened)) {
    const el = $(`[data-drop="${d.id}"]`); if (!el) continue;
    const s = $('[data-sum]', el), l = $('[data-line]', el); if (s) s.textContent = sum(d); if (l && d.state === 'open') l.textContent = `${d.left} of ${d.made} left`;
    for (const x of d.designs) {
      const t = $(`[data-tile="${x.id}"]`, el), f = $(`[data-design="${x.id}"]`, el);
      if (t) { $('[data-left]', t).textContent = leftText(x); $('[data-dots]', t).innerHTML = dots(x); }
      if (f && l && stages.some((q) => q.d.id === d.id && q.d.opened)) { const c = f.querySelector('.dots'); if (c) c.outerHTML = dots(x); const rows = f.querySelectorAll('figcaption > span'); if (rows[1]) rows[1].textContent = leftText(x); if (!x.left && !x.held) motion.set($('.print', f), GONE); }
    }
  }
}
if (page !== 'order') {
  second(); setInterval(() => { second(); if (!document.hidden && Date.now() - asked > (shop.drops.some((d) => d.state === 'open') ? 10e3 : 60e3)) refresh(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > 5000) refresh(); });
}

/* ---------- clicks ---------- */
let paused = false;
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-remind]'); if (!f) return;
  e.preventDefault(); const say = $('[role="status"]', f), b = $('button', f); b.disabled = true;
  try { await ask('api/remind', { drop: +f.dataset.remind, email: f.email.value, check: await human($('[data-human]', f)) }); say.textContent = 'Done. We will send one email, an hour before it opens.'; f.email.value = ''; } catch (err) { say.textContent = err.message; f.email.focus(); }
  b.disabled = false;
});
document.addEventListener('click', (e) => {
  const on = (s) => e.target.closest(s);
  let b;
  if ((b = on('[data-panel]'))) { e.preventDefault(); open(b.dataset.panel); }
  else if (on('[data-reload]')) location.reload();
  else if (on('[data-close]')) on('dialog')?.close();
  else if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); }
  else if ((b = on('[data-checkout]'))) checkout(b);
  else if ((b = on('[data-q]'))) {
    const { id, line } = b.parentElement.dataset, q = b.dataset.q;
    keep(change(clean(loadBag(), designs), find(id), line, +q));
    const row = $$('.qty').find((x) => x.dataset.id === id && x.dataset.line === line); // the list was redrawn, so put focus back
    ((row && $(`[data-q="${q}"]:not(:disabled)`, row)) || $('#bag [data-close]')).focus();
  } else if ((b = on('[data-size]'))) { size = b.dataset.size; note = ''; choose(); }
  else if ((b = on('[data-add]'))) {
    const x = find(item.id);
    if (!size) { note = 'Choose a size first.'; if (b.closest('.dock')) open('sizes'); } else {
      const next = change(clean(loadBag(), designs), x, size);
      if (next === bag || count(next) === count(bag)) { keep(next, `${x.drop.limit} per person in this drop, and it is already in your bag.`); } else { note = ''; keep(next, `Added to your bag: ${x.name}.`); }
      open('bag');
    }
    choose();
  } else if ((b = on('[data-go]'))) { const s = $('.a-shots'); s.scrollTo({ left: s.clientWidth * b.dataset.go, behavior: still() ? 'instant' : 'smooth' }); }
  else if ((b = on('[data-swap]'))) motion.toggle($('.print', b.closest('section')));
  else if (on('[data-pause]')) { paused = !paused; motion.setPaused(paused); $$('[data-pause] span').forEach((s) => { s.textContent = paused ? 'Play motion' : 'Pause motion'; }); }
});
