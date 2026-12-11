// =====================================================================
//  PENCAHAYAAN
//  Adegan gelap: isi array `lights` dengan sumber cahaya, lalu panggil lightPass().
//  Cahaya dibuat bertingkat + dithering supaya tetap terasa pixel art.
// =====================================================================
import type { Light } from '../types.ts';
import { AMB, H, LGT, P, W } from './canvas.ts';
import { bay } from './math.ts';

export const lights: Light[] = [];
// ambMix: 0 = gelap penuh (malam), 1 = siang (cahaya tidak berpengaruh)
// Tiap sumber cahaya hanya menyentuh kotak di sekitarnya (lebih cepat).
export const LR = new Float32Array(W * H), LG = new Float32Array(W * H), LB = new Float32Array(W * H);
export function lightPass(ambMix = 0): void {
  LR.fill(0); LG.fill(0); LB.fill(0);
  for (const L of lights) {
    const rr = L.r * 3, r2 = L.r * L.r;
    const x0 = Math.max(0, Math.floor(L.x - rr)), x1 = Math.min(W - 1, Math.ceil(L.x + rr));
    const y0 = Math.max(0, Math.floor(L.y - rr)), y1 = Math.min(H - 1, Math.ceil(L.y + rr));
    const cr = L.i * L.c[0], cg = L.i * L.c[1], cb = L.i * L.c[2];
    for (let y = y0; y <= y1; y++) {
      const dy2 = (y - L.y) * (y - L.y);
      for (let x = x0; x <= x1; x++) {
        const d2 = (x - L.x) * (x - L.x) + dy2;
        if (d2 > r2 * 9) continue;
        const f = 1 / (1 + d2 / r2), k = y * W + x;
        LR[k] += f * cr; LG[k] += f * cg; LB[k] += f * cb;
      }
    }
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = y * W + x, i = k << 2;
      const lr = LR[k], lg = LG[k], lb = LB[k];
      const amb = AMB[k] + (1 - AMB[k]) * ambMix;
      const lum = (lr + lg + lb) / 765;
      const q = lum > 0 ? Math.min(1.6, Math.floor(lum * 6 + bay(x, y)) / 6) * LGT[k] * (1 - ambMix * 0.7) : 0;
      if (q <= 0) { P[i] *= amb; P[i + 1] *= amb; P[i + 2] *= amb; continue; }
      const s = 1 / (lum * 255);
      const kr = lr * s, kg = lg * s, kb = lb * s;
      P[i]     = P[i]     * (amb + q * kr * 1.7) + q * kr * 26;
      P[i + 1] = P[i + 1] * (amb + q * kg * 1.7) + q * kg * 26;
      P[i + 2] = P[i + 2] * (amb + q * kb * 1.7) + q * kb * 26;
    }
}
