// =====================================================================
//  TIPE BERSAMA
//  "Kontrak" yang dipakai lintas file. Kalau salah ketik nama properti,
//  editor langsung menandai merah sebelum kode dijalankan.
// =====================================================================

/** Warna RGB, masing-masing 0..255. Contoh: [255, 200, 120] */
export type RGB = number[];

/** Tiga warna (terang, dasar, gelap) + outline opsional di indeks 3 */
export type Ramp = RGB[];

/** Sumber cahaya untuk adegan gelap (lihat core/lighting.ts) */
export interface Light {
  x: number; y: number;
  /** jari-jari jangkauan (pixel) */
  r: number;
  /** kekuatan cahaya */
  i: number;
  c: RGB;
}

/** Satu adegan. lt = detik sejak adegan mulai. */
export interface Scene {
  draw(lt: number, ...opts: any[]): void;
  /** dipanggil setiap ada ketukan (beat) */
  onBeat?(): void;
}

/** Satu segmen di timeline lagu (lihat timeline.ts) */
export interface Cue {
  /** nama unik; dipakai juga untuk posisi crop di export/export-video.ts */
  id: string;
  start: number;
  end: number;
  label: string;
  /** lama transisi dissolve dari segmen sebelumnya (detik) */
  in?: number;
  /** adegan yang menerima onBeat (null = tidak bereaksi ke beat) */
  scene: Scene | null;
  draw(lt: number): void;
}
