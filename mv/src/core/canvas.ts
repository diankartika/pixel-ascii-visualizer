// =====================================================================
//  KANVAS PIXEL
//  Buffer 192x108 yang dipakai SEMUA adegan, jadi ukuran pixel selalu sama.
//  put() = gambar 1 pixel. dput() = pixel "transparan" ala pixel art (dithering).
//
//  File ini tidak menyentuh browser (tidak ada `document`), jadi bisa dipakai
//  juga oleh export/export-video.ts di Node. main.ts yang menampilkannya.
//
//  ✏️  Ganti resolusi: ubah W dan H (semua adegan dirancang untuk 192x108).
// =====================================================================
import type { RGB } from '../types.ts';
import { bay } from './math.ts';

export const W = 192, H = 108;
/** Pixel RGBA hasil render: [r, g, b, a, r, g, b, a, ...] */
export const P = new Uint8ClampedArray(W * H * 4);
/** Terang dasar tiap pixel di adegan gelap (dipakai lightPass) */
export const AMB = new Float32Array(W * H);
/** Kepekaan tiap pixel terhadap cahaya (dipakai lightPass) */
export const LGT = new Float32Array(W * H);

/** Waktu global (detik) untuk gerak ambient, dan lama 1 frame (detik) */
export let t = 0, dt = 1 / 60;
export function setClock(time: number, delta: number): void { t = time; dt = delta; }

export function put(x: number, y: number, c: RGB, amb = 0.75, lgt = 1): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const k = y * W + x, i = k << 2;
  P[i] = c[0]; P[i + 1] = c[1]; P[i + 2] = c[2]; P[i + 3] = 255;
  AMB[k] = amb; LGT[k] = lgt;
}
/** Transparansi ala pixel art: pixel digambar atau tidak sesuai pola Bayer */
export function dput(x: number, y: number, c: RGB, a: number, amb?: number, lgt?: number): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  if (a > bay(x, y)) put(x, y, c, amb, lgt);
}
/** Cahaya tambahan lembut, bertingkat kecil (untuk sinar, kabut, bokeh) */
export function addLight(x: number, y: number, c: RGB, a: number): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const q = Math.floor(a * 8 + bay(x, y)) / 8;
  if (q <= 0) return;
  const i = (y * W + x) << 2;
  P[i] += c[0] * q; P[i + 1] += c[1] * q; P[i + 2] += c[2] * q;
}
