// node shop.test.mjs
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { products, image, change, clean, count } from './shop.js';
let b = change([], 'polo', 'M');
b = change(b, 'polo', 'M', 2); b = change(b, 'polo', 'L');
assert.deepEqual(b, [{ id: 'polo', size: 'M', qty: 3 }, { id: 'polo', size: 'L', qty: 1 }]);
assert.equal(count(b), 4);
assert.equal(change(b, 'polo', 'M', 50)[0].qty, 9);
assert.deepEqual(change(b, 'polo', 'M', -3), [{ id: 'polo', size: 'L', qty: 1 }]);
assert.equal(change(b, 'bomber', 'XL'), b, 'sold out');
assert.equal(change(b, 'nope', 'M'), b);
assert.equal(change(b, 'cap', 'M'), b, 'cap has one size');
assert.deepEqual(clean([{ id: 'cap', size: 'One size', qty: 99 }, { id: 'x' }, null, { id: 'bomber', size: 'XL', qty: 1 }]), [{ id: 'cap', size: 'One size', qty: 9 }]);
assert.deepEqual(clean({}), []);
for (const p of products) for (const v of ['front', p.other, 'near-tall', 'near-wide', ...p.shots.map((s) => s[0])]) assert.ok(existsSync(new URL(image(p.id, v), import.meta.url)), image(p.id, v));
console.log('shop ok');
