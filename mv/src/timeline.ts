// =====================================================================
//  TIMELINE: urutan adegan sesuai lagu (04:28)
//  Satu baris = satu segmen lagu (lihat tipe `Cue` di types.ts):
//    id, start, end, label, in (dissolve), scene (reaksi beat), draw (apa yang digambar)
//
//  ✏️  Pembagian lagu berubah? Ubah start/end di sini.
//  ✏️  Mau ganti isi segmen? Ganti `draw` (dan `scene`) dengan adegan lain.
// =====================================================================
import type { Cue } from './types.ts';
import { smooth } from './core/math.ts';
import { darken, whiten, snapshot, dissolveFrom } from './core/effects.ts';
import { lights } from './core/lighting.ts';
import { resetEffects, setSimulate } from './core/particles.ts';
import { bands, detectBeat, updateSmooth } from './audio/analysis.ts';
import { S_INTRO } from './scenes/01-intro.ts';
import { S_CLOSE } from './scenes/02-closeup.ts';
import { S_WALK } from './scenes/03-walk.ts';
import { S_RIVER } from './scenes/04-river.ts';
import { S_DRINK } from './scenes/05-drink.ts';
import { S_KOI } from './scenes/06-koi.ts';
import { S_RIDE, S_RIDE_NIGHT } from './scenes/07-ride.ts';
import { S_LOG } from './scenes/08-log.ts';
import { S_MBOX } from './scenes/09-musicbox.ts';
import { S_CONVERGE } from './scenes/converge.ts';

export const TIMELINE: Cue[] = [
  { id: 'intro',     start: 0,   end: 18,  label: '1 · Muncul di rumput',
    scene: S_INTRO, draw: lt => S_INTRO.draw(lt) },
  { id: 'closeup',   start: 18,  end: 46,  label: '2 · Close-up kupu-kupu', in: 1.2,
    scene: S_CLOSE, draw: lt => S_CLOSE.draw(lt) },
  { id: 'walk',      start: 46,  end: 65,  label: '3 · Keluar hutan, bertemu rusa', in: 1.2,
    scene: S_WALK, draw: lt => S_WALK.draw(lt) },
  { id: 'toLight',   start: 65,  end: 71,  label: 'Transisi · menuju cahaya',
    scene: null, draw: lt => { S_WALK.draw(19 + lt); whiten(smooth(0.5, 5.5, lt)); } },
  { id: 'river',     start: 71,  end: 84,  label: '4 · Menemukan sungai',
    scene: S_RIVER, draw: lt => { S_RIVER.draw(lt); whiten(1 - smooth(0, 2.2, lt)); } },
  { id: 'drink',     start: 84,  end: 96,  label: '5 · Rusa minum (dari atas)', in: 1.0,
    scene: S_DRINK, draw: lt => S_DRINK.draw(lt) },
  { id: 'koi',       start: 96,  end: 119, label: '6 · Ikan koi berputar', in: 1.5,
    scene: S_KOI, draw: lt => S_KOI.draw(lt) },
  { id: 'ride',      start: 119, end: 141, label: '7 · Rusa membawa princess', in: 1.2,
    scene: S_RIDE, draw: lt => S_RIDE.draw(lt) },
  { id: 'log',       start: 141, end: 166, label: '8 · Batang kayu & jamur', in: 1.5,
    scene: S_LOG, draw: lt => S_LOG.draw(lt, false) },
  { id: 'logViz',    start: 166, end: 190, label: 'Loop · tarian kunang-kunang',
    scene: S_LOG, draw: lt => S_LOG.draw(25 + lt, true) },
  { id: 'rideNight', start: 190, end: 211, label: 'Loop · perjalanan malam', in: 1.5,
    scene: S_RIDE_NIGHT, draw: lt => S_RIDE_NIGHT.draw(lt) },
  { id: 'converge',  start: 211, end: 217, label: 'Transisi · cahaya berkumpul',
    scene: null, draw: lt => S_CONVERGE.draw(lt) },
  { id: 'mbox',      start: 217, end: 240, label: '9 · Close-up kotak musik',
    scene: S_MBOX, draw: lt => { S_MBOX.draw(lt, 0); whiten(1 - smooth(0, 2.5, lt)); } },
  { id: 'outro',     start: 240, end: 268, label: 'Penutup · malam & fade out',
    scene: S_MBOX, draw: lt => { S_MBOX.draw(23 + lt, smooth(3, 16, lt)); darken(smooth(21, 27.5, lt)); } },
];
export const SONG_END = 268;

export function cueIndex(T: number): number {
  for (let i = TIMELINE.length - 1; i >= 0; i--) if (T >= TIMELINE[i].start) return i;
  return 0;
}
export function cueAt(T: number): Cue {
  return TIMELINE[cueIndex(Math.min(T, SONG_END - 0.01))];
}

/**
 * Satu langkah analisis audio (60x per detik): deteksi beat (memicu onBeat
 * adegan yang sedang tampil) lalu haluskan 32 pita frekuensi.
 * Dipakai oleh main.ts (browser) dan export-video.ts (ekspor).
 */
export function audioStep(T: number): void {
  const c = cueAt(T);
  if (detectBeat() && c.scene?.onBeat) c.scene.onBeat();
  updateSmooth(bands(32));
}

/** Gambar frame untuk detik ke-T lagu (termasuk transisi dissolve bila ada) */
let lastCue = -1;
export function renderAt(T: number): Cue {
  T = Math.min(T, SONG_END - 0.01);
  const i = cueIndex(T), c = TIMELINE[i], lt = T - c.start;
  if (i !== lastCue) { resetEffects(); lastCue = i; }
  const dissolving = c.in !== undefined && i > 0 && lt < c.in;
  if (dissolving) {
    const p = TIMELINE[i - 1];
    setSimulate(false); lights.length = 0;
    p.draw(lt + (p.end - p.start));
    snapshot();
    setSimulate(true);
  }
  lights.length = 0;
  c.draw(Math.min(lt, c.end - c.start));
  if (dissolving) dissolveFrom(lt / c.in!);
  return c;
}
