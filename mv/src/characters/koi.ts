// =====================================================================
//  IKAN KOI
//  Dilihat dari atas: rantai lingkaran yang mengikuti lintasan melingkar.
//  Pola warna per ruas: o = oranye, w = putih, r = merah.
//
// =====================================================================
import type { RGB } from '../types.ts';
import { put } from '../core/canvas.ts';
import { hex } from '../core/math.ts';

export const KOI_COL: Record<string, RGB> = { o: hex('#f08038'), w: hex('#f6eee2'), r: hex('#d8442a'), fin: hex('#ffb070') };
/** pattern: huruf per ruas badan, o = oranye, w = putih, r = merah */
export function drawKoi(cx: number, cy: number, R: number, ang: number, dirSign: number, pattern: string, shadow = false): void {
  const segs = 9;
  for (let k = segs - 1; k >= 0; k--) {
    const a = ang - dirSign * k * 0.11;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.75;
    const r = k === segs - 1 ? 0.6 : 2.3 - k * 0.2;
    const col = shadow ? hex('#1a5a62') : KOI_COL[pattern[k % pattern.length]];
    const ox = shadow ? 2 : 0, oy = shadow ? 3 : 0;
    for (let yy = Math.floor(y - r); yy <= y + r; yy++)
      for (let xx = Math.floor(x - r); xx <= x + r; xx++)
        if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r + 0.3) put(xx + ox, yy + oy, col, 0.9);
    if (!shadow && (k === 2 || k === segs - 1)) {      // sirip & ekor
      const tx = -Math.sin(a), ty = Math.cos(a) * 0.75, sp = k === 2 ? 3 : 2;
      put(x + tx * sp, y + ty * sp, KOI_COL.fin, 0.9); put(x - tx * sp, y - ty * sp, KOI_COL.fin, 0.9);
    }
  }
  if (!shadow) {                                        // mata
    const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R * 0.75;
    put(x + Math.cos(ang + dirSign * 1.6) * 1.2, y + Math.sin(ang + dirSign * 1.6), hex('#2a1a14'), 0.9);
  }
}
