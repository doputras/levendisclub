// Lays a photo on the shop's studio background at 4:5, and makes the tiny grey copies for the sneak peek.
// Used live at opening time and in the back office when a photo is added.
import { PEEKS } from './drop.js';

const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export async function flat(blob, { night, cutout }, width = 640) {
  const pic = await createImageBitmap(blob), w = width, h = width * 1.25, c = sheet(w, h), g = c.getContext('2d');
  const light = g.createRadialGradient(w / 2, h * .43, 0, w / 2, h * .43, h * .68);
  for (let i = 0; i <= 8; i++) { const t = i / 8, v = Math.round(night ? 44 - 36 * t * t : 246 - 70 * t * t); light.addColorStop(t, `rgb(${v} ${v} ${v})`); }
  g.fillStyle = light; g.fillRect(0, 0, w, h);
  const s = cutout ? Math.min(w * .92 / pic.width, h * .8 / pic.height) : Math.max(w / pic.width, h / pic.height);
  g.imageSmoothingQuality = 'high'; g.drawImage(pic, (w - pic.width * s) / 2, (h - pic.height * s) / 2, pic.width * s, pic.height * s);
  pic.close();
  return c;
}
export const toBlob = (c, type = 'image/png', q) => new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('This photo could not be read.'))), type, q));

const grey = (c) => { const g = c.getContext('2d', { willReadFrequently: true }), d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i + 1] = d.data[i + 2] = d.data[i] * .3 + d.data[i + 1] * .59 + d.data[i + 2] * .11; g.putImageData(d, 0, 0); return d.data; };
/** Four pictures of 6, 12, 24 and 48 squares wide. Halving step by step gives a true average, so no detail slips through. */
export async function peeks(c) {
  const out = {};
  for (const w of PEEKS) {
    let now = c;
    while (now.width > w) { const next = sheet(Math.max(w, Math.ceil(now.width / 2)), Math.max(Math.round(w * 1.25), Math.ceil(now.height / 2))), g = next.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(now, 0, 0, next.width, next.height); now = next; }
    grey(now); out[w] = await toBlob(now);
  }
  return out;
}
/** Darkest and brightest tone that matter in a close-up, so its dots use their whole range. */
export function tones(c) {
  const small = sheet(80, 100); small.getContext('2d').drawImage(c, 0, 0, 80, 100);
  const v = [], d = grey(small); for (let i = 0; i < d.length; i += 4) v.push(d[i]);
  v.sort((a, b) => a - b);
  const lo = v[Math.floor(v.length * .02)] / 255, hi = v[Math.floor(v.length * .98)] / 255;
  return { lo: +lo.toFixed(3), hi: +Math.max(hi, lo + .2, .05).toFixed(3) };
}
export const seeThrough = (pic) => { const c = sheet(40, 40), g = c.getContext('2d'); g.drawImage(pic, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data; return [3, 159, 6243, 6399].filter((i) => d[i] < 40).length >= 3; }; // see-through corners
