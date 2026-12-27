// The rules of a drop. The shop, the back office and the server all use this file, so they can never disagree.
const HOUR = 3600e3;

/* Hours before opening when the dots split, and how far they have split at each stage (0 is the coarsest dot, 1 is the photo). */
export const SPLITS = [168, 72, 24, 1];
export const PRINT = [.05, .25, .33, .39, .44];
/* Width in squares of the tiny grey picture that each stage may see. Nothing sharper leaves the server before opening. */
export const PEEKS = [6, 12, 24, 48];
export const peekFor = (stage) => PEEKS[Math.min(stage, 3)];
export const stageAt = (opensAt, now) => SPLITS.filter((h) => opensAt - now <= h * HOUR).length;
export const nextSplit = (opensAt, now) => SPLITS.map((h) => opensAt - h * HOUR).find((t) => t > now) ?? opensAt;

const ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', 'XXXL', '3XL'];
export const bySize = (a, b) => { const x = ORDER.indexOf(a), y = ORDER.indexOf(b); return x >= 0 && y >= 0 ? x - y : x >= 0 ? -1 : y >= 0 ? 1 : a.localeCompare(b, 'en', { numeric: true }); };

export const rupiah = (n) => 'Rp ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const wib = (o) => { const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', ...o }); return (t) => f.format(t); };
const day = wib({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), short = wib({ day: 'numeric', month: 'short' }), clock = wib({ hour: '2-digit', minute: '2-digit', hour12: false });
export const when = (t) => `${day(t).replace(',', '')}, ${clock(t).replace(':', '.')} WIB`;
export const brief = (t) => `${short(t)}, ${clock(t).replace(':', '.')}`;
export const dropName = (d) => d.name || `Drop ${String(d.number).padStart(2, '0')}`;

/** What visitors may see. rows come straight from the database; before opening, names, prices and photos are left out here. */
export function publicShop(rows, now) {
  const drops = rows.drops.filter((d) => d.announced_at && d.announced_at <= now).map((d) => {
    const opened = !d.opens_at || d.opens_at <= now, stage = opened ? 4 : stageAt(d.opens_at, now);
    const designs = rows.designs.filter((x) => x.drop_id === d.id).map((x) => {
      const mine = rows.counts.filter((c) => c.design_id === x.id), photos = rows.photos.filter((p) => p.design_id === x.id), front = photos.find((p) => p.kind === 'front');
      const add = (list, ...states) => list.filter((c) => !states.length || states.includes(c.state)).reduce((n, c) => n + c.n, 0);
      const seen = { id: x.id, made: add(mine), night: !!x.night, peek: front && `peek/${x.id}/${peekFor(stage)}.png?v=${front.id}` };
      if (!opened) return d.names_early && stage >= 3 ? { ...seen, name: x.name } : seen;
      const sizes = [...new Set(mine.map((c) => c.size))].sort(bySize).map((size) => { const c = mine.filter((m) => m.size === size); return { size, left: add(c, 'on_sale'), held: add(c, 'held') }; });
      return { ...seen, name: x.name, price: x.price, text: x.text, details: x.details.split('\n').map((s) => s.trim()).filter(Boolean), sizes, left: add(mine, 'on_sale'), held: add(mine, 'held'),
        photos: photos.map((p) => ({ src: `photo/${p.id}.${p.ext}`, kind: p.kind, alt: p.alt, cutout: !!p.cutout, lo: p.lo, hi: p.hi })) };
    });
    const sum = (k) => designs.reduce((n, x) => n + (x[k] || 0), 0);
    const over = (d.closes_at && d.closes_at <= now) || (d.opens_at && opened && !sum('left') && !sum('held'));
    return { id: d.id, number: d.number, name: dropName(d), opens_at: d.opens_at, closes_at: d.closes_at, limit: d.person_limit, opened, stage, made: sum('made'), left: sum('left'), held: sum('held'), designs,
      state: over ? 'gone' : d.paused ? 'paused' : opened ? 'open' : 'soon' };
  });
  /* on sale first, then the next to open, then the archive with the latest on top */
  const rank = { open: 0, paused: 1, soon: 2, gone: 3 };
  const place = (d) => (d.state === 'open' ? (d.opens_at ? -d.opens_at : 0) : d.state === 'gone' ? -d.number : d.opens_at || 0);
  drops.sort((a, b) => rank[a.state] - rank[b.state] || place(a) - place(b));
  return { now, drops };
}

/** What is still missing before a drop can be announced. */
export function missing(drop, designs, photos, counts, now) {
  const out = [], mine = designs.filter((x) => x.drop_id === drop.id);
  if (!mine.length) out.push('Add at least one design');
  if (drop.opens_at && drop.opens_at <= now) out.push('Set an opening time in the future');
  if (drop.closes_at && drop.closes_at <= (drop.opens_at || now)) out.push('Closing time must be after opening');
  for (const x of mine) {
    const need = [!photos.some((p) => p.design_id === x.id && p.kind === 'front') && 'a front photo', !x.price && 'a price', !x.weight && 'a weight', !counts.some((c) => c.design_id === x.id && c.state === 'on_sale') && 'pieces on sale'].filter(Boolean);
    if (need.length) out.push(`${x.name} needs ${need.join(', ').replace(/, ([^,]*)$/, ' and $1')}`);
  }
  return out;
}
