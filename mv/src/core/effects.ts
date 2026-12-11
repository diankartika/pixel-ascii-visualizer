// =====================================================================
//  EFEK LAYAR PENUH & TRANSISI
//  darken/whiten = fade ke hitam/putih. snapshot + dissolveFrom = transisi dissolve.
// =====================================================================
import type { RGB } from '../types.ts';
import { H, P, W } from './canvas.ts';
import { bay } from './math.ts';

export function darken(f: number): void {
  if (f <= 0) return;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = Math.min(1, Math.floor(f * 6 + bay(x, y)) / 6), i = (y * W + x) << 2;
    P[i] *= 1 - q; P[i + 1] *= 1 - q; P[i + 2] *= 1 - q;
  }
}
export function whiten(f: number, c: RGB = [255, 252, 235]): void {
  if (f <= 0) return;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = Math.min(1, Math.floor(f * 6 + bay(x, y)) / 6), i = (y * W + x) << 2;
    P[i] += (c[0] - P[i]) * q; P[i + 1] += (c[1] - P[i + 1]) * q; P[i + 2] += (c[2] - P[i + 2]) * q;
  }
}
export const BUF = new Uint8ClampedArray(W * H * 4);
export function snapshot(): void { BUF.set(P); }
// Transisi "dissolve" bergaya pixel: piksel berganti mengikuti pola Bayer
/** k: 0 = masih gambar lama (snapshot), 1 = sudah gambar baru */
export function dissolveFrom(k: number): void {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (bay(x, y) >= k) {
      const i = (y * W + x) << 2;
      P[i] = BUF[i]; P[i + 1] = BUF[i + 1]; P[i + 2] = BUF[i + 2];
    }
  }
}
