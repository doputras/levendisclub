// The shop as the visitor's browser sees it: what the server says is on sale, and the bag.
let offset = 0; // how far this device's clock is from the server's
export const now = () => Date.now() + offset;

export async function ask(path, data) {
  let res, out;
  try { res = await fetch(path, data === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); out = await res.json(); } catch { throw Object.assign(new Error('No connection. Check your internet and try again.'), { offline: true }); }
  if (!res.ok) throw Object.assign(new Error(out.error ?? 'Something went wrong. Please try again.'), out);
  if (out.now) offset = out.now - Date.now(); // phones with a wrong clock still count down right
  return out;
}
export async function getShop() {
  const from = Date.now(), shop = await ask('api/shop');
  offset = shop.now - (from + Date.now()) / 2;
  return shop;
}
/** Every design a visitor may open, each with its drop. */
export const designsOf = (shop) => shop.drops.filter((d) => d.opened).flatMap((d) => d.designs.map((x) => ({ ...x, drop: d })));

/* ---------- bag: [{ id, size, qty }] ---------- */
const KEY = 'levendis-bag-2';
export const count = (bag) => bag.reduce((n, l) => n + l.qty, 0);

/** Returns a new bag. A design that is not on sale, a size that is gone, or more than the limit per person leaves it unchanged. */
export function change(bag, design, size, qty = 1) {
  const line = bag.find((l) => l.id === design?.id && l.size === size), have = line?.qty ?? 0;
  if (qty > 0) {
    const left = design?.drop.state === 'open' ? design.sizes.find((s) => s.size === size)?.left ?? 0 : 0, mine = count(bag.filter((l) => l.id === design?.id));
    if (have + qty > left || mine + qty > design.drop.limit) return bag;
  }
  if (!line) return qty > 0 ? [...bag, { id: design.id, size, qty }] : bag;
  return bag.map((l) => (l === line ? { ...l, qty: have + qty } : l)).filter((l) => l.qty > 0);
}
/** Stored bags can be old or hand-edited, so rebuild them against what is on sale now. */
export function clean(raw, designs) {
  if (!Array.isArray(raw)) return [];
  return raw.reduce((bag, l) => { for (let i = Math.min(l?.qty, 9); i > 0; i--) bag = change(bag, designs.find((d) => d.id === l.id), l.size, 1); return bag; }, []);
}
export const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, v) { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode: lasts for this page */ } },
};
export const loadBag = () => store.get(KEY);
export const saveBag = (bag) => store.set(KEY, bag);
