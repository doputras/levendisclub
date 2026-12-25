// Products and bag. Prices, sizes, stock and wording are placeholders until the client confirms them.
export const PRICE = 'Rp 000.000';
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

/* shots: [image, what it shows, place in the desktop layout (lead, half, wide, band, phone only), crop position]
   near:  the halftone scene. from/to are the darkest and brightest tones that count, focus is where the dots start to split. */
export const products = [
  { id: 'bomber', name: 'Bomber jacket', the: 'the bomber jacket', sizes: SIZES, soldOut: ['XL'], other: 'back',
    text: 'A black bomber with the monogram on the chest and the full wordmark across the back, both sewn in grey thread.',
    details: ['Ribbed collar, cuffs and hem with two grey stripes', 'Silver-tone front zip', 'Two snap pockets, and a zip pocket on the left sleeve'],
    shots: [['front', 'Bomber jacket, front', 'lead'], ['back', 'Bomber jacket, back', 'half'], ['monogram', 'Monogram on the chest', 'wide', '66% 50%'], ['collar', 'Ribbed collar with two grey stripes', 'band'], ['sleeve', 'Sleeve pocket with woven zip pull', 'half', '50% 20%'], ['hem', 'Striped hem and front zip', 'phone', '88% 50%']],
    near: { line: 'Wordmark across the back,<br>sewn in grey thread', alt: 'The Levendis Club wordmark sewn across the back of the bomber jacket', focus: '.5 .42', cell: 30, from: .1, to: .72, gamma: .9, rest: .46 } },
  { id: 'polo', name: 'Polo shirt', the: 'the polo shirt', sizes: SIZES, soldOut: [], other: 'back',
    text: 'A black polo with the monogram on the chest, the wordmark across the back, and one grey stripe at the collar and sleeves.',
    details: ['Three-button placket', 'One grey stripe on the collar and sleeves', 'Monogram on the chest, wordmark across the back'],
    shots: [['front', 'Polo shirt, front', 'lead'], ['back', 'Polo shirt, back', 'half'], ['monogram', 'Monogram on the chest', 'half'], ['collar', 'Collar with one grey stripe', 'wide']],
    near: { line: 'Wordmark across the back,<br>between two stars', alt: 'The Levendis Club wordmark across the back of the polo shirt', focus: '.5 .3', cell: 30, from: .05, to: .72, gamma: .9, rest: .46 } },
  { id: 'tee-anchor', name: 'Anchor tee', the: 'the anchor tee', sizes: SIZES, soldOut: [], other: 'back', night: true,
    text: 'A white tee with the anchor on the chest and the wordmark across the back, both in black.',
    details: ['Wide cut with dropped shoulders', 'Ribbed crew neck', 'Anchor on the chest, wordmark across the back'],
    shots: [['front', 'Anchor tee, front', 'lead'], ['back', 'Anchor tee, back', 'half'], ['chest', 'Anchor on the chest', 'half'], ['collar', 'Ribbed crew neck', 'wide']],
    near: { line: 'Wordmark across the back,<br>black on white', alt: 'The Levendis Club wordmark across the back of the anchor tee', focus: '.5 .3', cell: 26, from: .1, to: 1, gamma: 2.2, rest: .5 } },
  { id: 'shorts', name: 'Shorts', the: 'the shorts', sizes: SIZES, soldOut: [], other: 'back',
    text: 'Black shorts with a drawstring waist and the monogram sewn at the hem in grey thread.',
    details: ['Gathered waistband with metal eyelets', 'Braided drawstring with metal tips', 'Side pockets and one back pocket'],
    shots: [['front', 'Shorts, front', 'lead'], ['back', 'Shorts, back', 'half'], ['drawstring', 'Braided drawstring with metal tips', 'half'], ['pocket', 'Back pocket with woven side tab', 'wide', '60% 50%']],
    near: { line: 'Monogram at the hem,<br>sewn in grey thread', alt: 'Close-up of the monogram sewn in grey thread on the shorts', focus: '.5 .5', cell: 40, from: .06, to: .7, gamma: .85, rest: .5 } },
  { id: 'cap', name: 'Cap', the: 'the cap', sizes: ['One size'], soldOut: [], other: 'side',
    text: 'A black cap with the monogram sewn to one side in grey thread.',
    details: ['Curved brim with rows of stitching', 'Strap with a metal buckle at the back', 'Monogram sewn off-centre'],
    shots: [['front', 'Cap, front', 'lead'], ['side', 'Cap, side', 'half'], ['strap', 'Strap with a metal buckle', 'half'], ['back', 'Cap, back', 'wide']],
    near: { line: 'Monogram on the cap,<br>sewn in grey thread', alt: 'Close-up of the monogram sewn in grey thread on black twill', focus: '.52 .5', cell: 44, from: .06, to: .8, gamma: .85, rest: .5 } },
  { id: 'tee-grey', name: 'Grey tee', the: 'the grey tee', sizes: SIZES, soldOut: [], other: 'back',
    text: 'A dark grey tee with the monogram on the chest and the wordmark across the back, both in black.',
    details: ['Wide cut with dropped shoulders', 'Ribbed crew neck', 'Monogram on the chest, wordmark across the back'],
    shots: [['front', 'Grey tee, front', 'lead'], ['back', 'Grey tee, back', 'half'], ['chest', 'Monogram on the chest', 'half'], ['collar', 'Ribbed crew neck', 'wide']],
    near: { line: 'Wordmark across the back,<br>black on grey', alt: 'The Levendis Club wordmark across the back of the grey tee', focus: '.5 .3', cell: 20, from: .08, to: .42, gamma: 1.2, rest: .5 } },
];

export const find = (id) => products.find((p) => p.id === id);
export const image = (id, view) => `img/${id}-${view}.webp`;

const MAX = 9;
const KEY = 'levendis-bag';

/** Returns a new bag; unknown products, sizes and sold-out sizes leave it unchanged. qty is added (may be negative). */
export function change(bag, id, size, qty = 1) {
  const p = find(id);
  if (!p || !p.sizes.includes(size) || (qty > 0 && p.soldOut.includes(size))) return bag;
  const have = bag.find((l) => l.id === id && l.size === size)?.qty ?? 0;
  const next = Math.min(MAX, Math.max(0, have + qty));
  if (!have && next) return [...bag, { id, size, qty: next }];
  return bag.map((l) => (l.id === id && l.size === size ? { ...l, qty: next } : l)).filter((l) => l.qty);
}
export const count = (bag) => bag.reduce((n, l) => n + l.qty, 0);

/** Stored data can be old or hand-edited, so rebuild it through change(). */
export function clean(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.reduce((b, l) => (Number.isInteger(l?.qty) && l.qty > 0 ? change(b, l.id, l.size, l.qty) : b), []);
}
export function load() { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch { return []; } }
export function save(bag) { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* private mode: bag lasts for this page */ } }
