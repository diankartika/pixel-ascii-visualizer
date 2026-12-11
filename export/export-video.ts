// =====================================================================
//  EKSPOR MUSIC VIDEO -> MP4 (1:1, dengan lagu)
//
//  Pakai:  node export/export-video.ts <lagu.mp3> [output.mp4] [opsi]
//     atau npm run export -- <lagu.mp3> [output.mp4] [opsi]
//
//  Opsi:
//    --size 1080        sisi video persegi (kelipatan 108 paling tajam: 540, 1080, 2160)
//    --fps 30           frame per detik
//    --start 0          mulai dari detik ke-  (untuk tes potongan pendek)
//    --duration 20      lama ekspor dalam detik (default: sampai lagu habis)
//    --crop auto        auto = posisi crop mengikuti adegan, center = selalu di tengah
//
//  Cara kerja: mengimpor kode adegan yang SAMA dengan versi browser, merender
//  frame demi frame (tidak real-time, jadi mulus), lalu ffmpeg memperbesar
//  tanpa blur dan menggabungkannya dengan lagu.
// =====================================================================
import fs from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { W, P, setClock } from '../mv/src/core/canvas.ts';
import { freq, wave } from '../mv/src/audio/analysis.ts';
import { audioStep, renderAt } from '../mv/src/timeline.ts';
import { OfflineAnalyser } from './analyser.ts';
import { SQ, cropAt } from './crop.ts';

// ---------- 1. argumen ----------
interface Options { size: number; fps: number; start: number; duration: number | null; crop: 'auto' | 'center' }
const opt: Options = { size: 1080, fps: 30, start: 0, duration: null, crop: 'auto' };
const files: string[] = [];
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) { files.push(a); continue; }
  const key = a.slice(2), val = argv[++i];
  if (key === 'crop') opt.crop = val === 'center' ? 'center' : 'auto';
  else if (key === 'size' || key === 'fps' || key === 'start' || key === 'duration') opt[key] = Number(val);
  else { console.error('Opsi tidak dikenal: ' + a); process.exit(1); }
}
const [songPath, outPath = 'music-video-1x1.mp4'] = files;
if (!songPath) {
  console.log('Pakai: node export/export-video.ts <lagu.mp3> [output.mp4] [--size 1080] [--fps 30] [--start 0] [--duration 20] [--crop auto|center]');
  process.exit(1);
}
if (!fs.existsSync(songPath)) { console.error('File lagu tidak ditemukan: ' + songPath); process.exit(1); }
if (spawnSync('ffmpeg', ['-version']).error) { console.error('ffmpeg belum terpasang. Di Mac: brew install ffmpeg'); process.exit(1); }

// ---------- 2. decode lagu jadi sampel mentah (mono 44.1 kHz) ----------
console.log('Membaca lagu...');
const SR = 44100;
const dec = spawnSync('ffmpeg', ['-v', 'error', '-i', songPath, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'],
  { maxBuffer: 1024 * 1024 * 1024 });
if (dec.status !== 0) { console.error(String(dec.stderr)); process.exit(1); }
const pcm: Buffer = dec.stdout;
const samples = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
const songLen = samples.length / SR;
const start = Math.max(0, opt.start);
const duration = opt.duration ?? (songLen - start);
const totalFrames = Math.floor(duration * opt.fps);
console.log(`Durasi lagu ${songLen.toFixed(1)} s · ekspor ${duration.toFixed(1)} s · ${totalFrames} frame · ${opt.size}x${opt.size}`);

const analyser = new OfflineAnalyser(samples, SR);
/** Satu langkah analisis, persis seperti tiap frame di browser */
function analyseAt(T: number): void {
  analyser.analyse(T, freq, wave);
  setClock(1000 + T, 1 / opt.fps);
  audioStep(T);
}

// ---------- 3. ffmpeg: frame mentah 108x108 + lagu -> MP4 ----------
const enc = spawn('ffmpeg', [
  '-y', '-v', 'error',
  '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${SQ}x${SQ}`, '-r', String(opt.fps), '-i', '-',
  '-ss', String(start), '-t', String(duration), '-i', songPath,
  '-map', '0:v', '-map', '1:a',
  '-vf', `scale=${opt.size}:${opt.size}:flags=neighbor`,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart',
  outPath,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const encDone = new Promise<number | null>(res => enc.on('close', res));

// ---------- 4. render frame demi frame ----------
const sub = Math.max(1, Math.round(60 / opt.fps));          // analisis 60x/detik seperti di browser
const rgb = Buffer.alloc(SQ * SQ * 3);
// "pemanasan" 1 detik supaya nilai halus (bass, beat, ...) sudah stabil di titik mulai
for (let T = Math.max(0, start - 1); T < start; T += 1 / 60) analyseAt(T);
const t0 = Date.now();
for (let f = 0; f < totalFrames; f++) {
  const T = start + f / opt.fps;
  for (let s = 1; s <= sub; s++) analyseAt(T - (sub - s) / 60);
  setClock(1000 + T, 1 / opt.fps);
  renderAt(T);
  const cx = Math.round(cropAt(T, opt.crop));
  for (let y = 0; y < SQ; y++)
    for (let x = 0; x < SQ; x++) {
      const i = (y * W + x + cx) * 4, o = (y * SQ + x) * 3;
      rgb[o] = P[i]; rgb[o + 1] = P[i + 1]; rgb[o + 2] = P[i + 2];
    }
  if (!enc.stdin.write(Buffer.from(rgb))) await new Promise(r => enc.stdin.once('drain', r));
  if (f % opt.fps === 0 || f === totalFrames - 1) {
    const el = (Date.now() - t0) / 1000, pct = (f + 1) / totalFrames, eta = el / pct - el;
    const mm = Math.floor(T / 60), ss = String(Math.floor(T % 60)).padStart(2, '0');
    process.stdout.write(`\rRender ${(pct * 100).toFixed(1)}%  ·  ${mm}:${ss}  ·  sisa ±${Math.ceil(eta)} s   `);
  }
}
enc.stdin.end();
const code = await encDone;
console.log(code === 0 ? `\nSelesai: ${outPath}` : `\nffmpeg gagal (kode ${code})`);
