// =====================================================================
//  ANALISIS AUDIO
//  Mengubah spektrum suara (freq) jadi angka yang dipakai adegan:
//    sm.bands[0..31] : energi 32 pita frekuensi (0..1)
//    sm.bass / sm.mid / sm.treble / sm.energy : rata-rata yang dihaluskan
//    beat            : 1 saat ada ketukan, lalu memudar ke 0
//
//  Tidak bergantung pada browser: di browser `freq` diisi AnalyserNode
//  (audio/player.ts), di ekspor diisi FFT buatan sendiri (export-video.ts).
//
//  ✏️  Beat terlalu sering/jarang? Ubah angka 1.3 dan 0.3 di detectBeat().
// =====================================================================

/** Spektrum: 1024 nilai 0..255 (bass di awal, treble di akhir) */
export const freq = new Uint8Array(1024);
/** Bentuk gelombang: 2048 nilai 0..255 (128 = diam) */
export const wave = new Uint8Array(2048).fill(128);

/** Kelompokkan spektrum jadi n pita dengan skala logaritmik (mirip telinga manusia) */
export function bands(n: number): number[] {
  const N = freq.length, out: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(Math.pow(N, i / n));
    const b = Math.max(a + 1, Math.floor(Math.pow(N, (i + 1) / n)));
    let s = 0;
    for (let k = a; k < b; k++) s += freq[k];
    out[i] = Math.min(1, (s / (b - a)) / 255 * (1 + 0.6 * i / n));
  }
  return out;
}

export const sm = { bands: new Array<number>(32).fill(0), bass: 0, mid: 0, treble: 0, energy: 0 };
const avg = (a: number[], i0: number, i1: number): number => {
  let s = 0;
  for (let i = i0; i < i1; i++) s += a[i];
  return s / (i1 - i0);
};
export function updateSmooth(b: number[]): void {
  for (let i = 0; i < 32; i++) sm.bands[i] += (b[i] - sm.bands[i]) * 0.25;
  sm.bass += (avg(b, 0, 8) - sm.bass) * 0.25;
  sm.mid += (avg(b, 8, 22) - sm.mid) * 0.12;
  sm.treble += (avg(b, 22, 32) - sm.treble) * 0.25;
  sm.energy += (avg(b, 0, 32) - sm.energy) * 0.1;
}

let bassAvg = 0;
export let beat = 0;
/** Panggil sekali per frame. true = ada ketukan baru di frame ini. */
export function detectBeat(): boolean {
  let bass = 0;
  for (let k = 1; k < 10; k++) bass += freq[k];
  bass /= 9 * 255;
  bassAvg = bassAvg * 0.95 + bass * 0.05;
  let hit = false;
  if (bass > bassAvg * 1.3 && bass > 0.3 && beat < 0.2) { beat = 1; hit = true; }
  beat *= 0.92;
  return hit;
}
