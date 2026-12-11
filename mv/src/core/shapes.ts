// =====================================================================
//  BENTUK DASAR
//  Gradasi langit, elips, daun, helai rumput, bunga kecil.
// =====================================================================
import type { RGB, Ramp } from '../types.ts';
export type EllipseColorFn = (x: number, y: number, dx: number, dy: number, d: number) => RGB | null;
import { H, W, put } from './canvas.ts';
import { bay, clamp } from './math.ts';

export function vgrad(y0: number, y1: number, stops: RGB[], amb = 0.8, lgt = 1): void {
  const n = stops.length - 1;
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    const f = Math.min(n - 1e-6, (y - y0) / Math.max(1, y1 - y0 - 1) * n), i = f | 0, fr = f - i;
    for (let x = 0; x < W; x++) put(x, y, fr > bay(x, y) ? stops[i + 1] : stops[i], amb, lgt);
  }
}
/** colorFn mengembalikan warna, atau null untuk melewati pixel itu */
export function fillEllipse(cx: number, cy: number, rx: number, ry: number, colorFn: EllipseColorFn, amb?: number, lgt?: number): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
      if (d <= 1) { const c = colorFn(x, y, dx, dy, d); if (c) put(x, y, c, amb, lgt); }
    }
}
// Ramp 3 warna (terang, dasar, gelap) dipilih dengan dithering dari nilai 0..1
export function ramp3(r: Ramp, v: number, x: number, y: number): RGB {
  const lvl = clamp(Math.floor(v * 3 + bay(x, y) - 0.5), 0, 2);
  return r[2 - lvl];
}
// Daun "perahu": tulang daun terang, sisi kiri dan kanan beda gelap
export function leaf(x0: number, y0: number, len: number, a: number, w: number, ramp: Ramp, amb = 0.65, lgt = 1): void {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let s = 0; s <= len; s += 0.5) {
    const hw = w * Math.sin(Math.PI * Math.min(1, s / len * 0.9 + 0.1));
    for (let o = -hw; o <= hw; o += 0.5) {
      const x = x0 + ca * s - sa * o, y = y0 + sa * s + ca * o;
      const c = Math.abs(o) < 0.5 && s < len * 0.85 ? ramp[0] : (o < 0 ? ramp[1] : ramp[2]);
      put(x, y, c, amb, lgt);
    }
  }
}
export function blade(x: number, yBase: number, h: number, sway: number, cBase: RGB, cTip: RGB, amb = 0.6): void {
  for (let k = 0; k < h; k++) put(x + sway * (k / h) * (k / h), yBase - k, k >= h - 1 ? cTip : cBase, amb);
}
export function smallFlower(x: number, y: number, petal: RGB, center: RGB, amb = 0.7): void {
  put(x, y, center, amb); put(x - 1, y, petal, amb); put(x + 1, y, petal, amb); put(x, y - 1, petal, amb); put(x, y + 1, petal, amb);
}
