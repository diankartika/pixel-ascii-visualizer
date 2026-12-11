// =====================================================================
//  POSISI CROP 1:1
//  Kanvas asli 192x108 (16:9). Untuk video persegi diambil potongan 108x108.
//
//  ✏️  Geser framing per adegan di CROP_X: 0 = paling kiri, 42 = tengah,
//      84 = paling kanan. Kuncinya adalah `id` di mv/src/timeline.ts.
// =====================================================================
import { W, H } from '../mv/src/core/canvas.ts';
import { TIMELINE, SONG_END } from '../mv/src/timeline.ts';

export const SQ = H;                       // sisi persegi: 108
const CENTER = (W - SQ) / 2;               // 42

export const CROP_X: Record<string, number> = {
  intro: 42, closeup: 50, walk: 38, toLight: 40, river: 52, drink: 26, koi: 46,
  ride: 38, log: 43, logViz: 43, rideNight: 38, converge: 42, mbox: 46, outro: 46,
};

/** Posisi kiri crop di detik ke-T. Saat ganti adegan, bergeser halus selama 1,2 detik. */
export function cropAt(T: number, mode: 'auto' | 'center' = 'auto'): number {
  if (mode === 'center') return CENTER;
  const Tc = Math.min(T, SONG_END - 0.01);
  let i = TIMELINE.length - 1;
  while (i > 0 && Tc < TIMELINE[i].start) i--;
  const cur = CROP_X[TIMELINE[i].id] ?? CENTER;
  if (i === 0) return cur;
  const prev = CROP_X[TIMELINE[i - 1].id] ?? CENTER;
  const k = Math.min(1, (Tc - TIMELINE[i].start) / 1.2);
  return prev + (cur - prev) * (k * k * (3 - 2 * k));
}
