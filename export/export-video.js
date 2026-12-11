#!/usr/bin/env node
// =====================================================================
//  EKSPOR MUSIC VIDEO -> MP4 (1:1, dengan lagu)
//
//  Pakai:  node export/export-video.js <lagu.mp3> [output.mp4] [opsi]
//
//  Opsi:
//    --size 1080        sisi video persegi (kelipatan 108 paling tajam: 540, 1080, 2160)
//    --fps 30           frame per detik
//    --start 0          mulai dari detik ke-  (untuk tes potongan pendek)
//    --duration 20      lama ekspor dalam detik (default: sampai lagu habis)
//    --crop auto        auto = posisi crop mengikuti adegan, center = selalu di tengah
//
//  Cara kerja: kode adegan yang SAMA dengan mv/index.html dijalankan di Node,
//  frame demi frame (tidak real-time, jadi hasilnya mulus). Analisis audio
//  meniru AnalyserNode di browser. ffmpeg memperbesar gambar tanpa blur
//  (nearest neighbor) lalu menggabungkannya dengan lagu.
//  Tidak ada file lain di repo yang diubah oleh script ini.
// =====================================================================
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawn, spawnSync } = require('child_process');

// ---------- argumen ----------
const args = process.argv.slice(2);
const opt = { size: 1080, fps: 30, start: 0, duration: null, crop: 'auto' };
const files = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a.startsWith('--')) {
    const k = a.slice(2), v = args[++i];
    opt[k] = (k === 'crop') ? v : Number(v);
  } else files.push(a);
}
if (!files[0]) {
  console.log('Pakai: node export/export-video.js <lagu.mp3> [output.mp4] [--size 1080] [--fps 30] [--start 0] [--duration 20] [--crop auto|center]');
  process.exit(1);
}
const songPath = files[0];
const outPath = files[1] || 'music-video-1x1.mp4';
if (!fs.existsSync(songPath)) { console.error('File lagu tidak ditemukan: ' + songPath); process.exit(1); }
const ff = spawnSync('ffmpeg', ['-version']);
if (ff.error) { console.error('ffmpeg belum terpasang. Di Mac: brew install ffmpeg'); process.exit(1); }

// ---------- 1. muat kode adegan dari folder mv/ ke "browser tiruan" ----------
const MV = path.join(__dirname, '..', 'mv');
function fakeEl() {
  return {
    style: {}, textContent: '', onclick: null, onchange: null, onended: null,
    appendChild() {}, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, width: 1 }),
    getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }),
  };
}
const els = {};
const sandbox = {
  document: { getElementById: id => els[id] || (els[id] = fakeEl()), createElement: fakeEl, addEventListener() {} },
  performance: { now: () => 0 },
  requestAnimationFrame: () => 0,      // matikan loop real-time; kita yang mengatur waktunya
  setInterval: () => 0, clearInterval() {}, Math, console,
};
vm.createContext(sandbox);
for (const f of ['audio.js', 'engine.js', 'characters.js', 'scenes.js', 'timeline.js'])
  vm.runInContext(fs.readFileSync(path.join(MV, f), 'utf8'), sandbox, { filename: f });
vm.runInContext(`
globalThis.__api = {
  W, H, SONG_END, TIMELINE,
  cue(T) { return TIMELINE[cueIndex(Math.min(T, SONG_END - 0.01))]; },
  analyse(T, fr, wv) {
    freq.set(fr); wave.set(wv); t = 1000 + T;
    const c = this.cue(T);
    if (detectBeat() && BEATS[c.id] && BEATS[c.id].onBeat) BEATS[c.id].onBeat();
    updateSmooth(bands(32));
  },
  render(T, fdt) { dt = fdt; t = 1000 + T; renderAt(Math.min(T, SONG_END - 0.01)); return P; },
};`, sandbox);
const api = sandbox.__api;
const { W, H } = api;

// ---------- 2. posisi crop 1:1 per adegan (x kiri, lebar 108) ----------
// Ubah angka di sini kalau mau framing berbeda (0 = paling kiri, 84 = paling kanan)
const CROP_X = {
  intro: 42, closeup: 50, walk: 38, toLight: 40, river: 52, drink: 26, koi: 46,
  ride: 38, log: 43, logViz: 43, rideNight: 38, converge: 42, mbox: 46, outro: 46,
};
const SQ = H;                                   // 108 x 108
function cropAt(T) {
  if (opt.crop === 'center') return (W - SQ) / 2;
  const tl = api.TIMELINE, Tc = Math.min(T, api.SONG_END - 0.01);
  let i = tl.length - 1;
  while (i > 0 && Tc < tl[i].start) i--;
  const cur = CROP_X[tl[i].id] ?? 42;
  if (i === 0) return cur;
  const prev = CROP_X[tl[i - 1].id] ?? 42, k = Math.min(1, (Tc - tl[i].start) / 1.2);
  return prev + (cur - prev) * (k * k * (3 - 2 * k));   // geser halus saat ganti adegan
}

// ---------- 3. decode lagu jadi sampel mentah (mono 44.1 kHz) ----------
console.log('Membaca lagu...');
const SR = 44100;
const dec = spawnSync('ffmpeg', ['-v', 'error', '-i', songPath, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'],
  { maxBuffer: 1024 * 1024 * 1024 });
if (dec.status !== 0) { console.error(String(dec.stderr)); process.exit(1); }
const samples = new Float32Array(dec.stdout.buffer, dec.stdout.byteOffset, dec.stdout.byteLength / 4);
const songLen = samples.length / SR;
const start = Math.max(0, opt.start);
const duration = opt.duration ?? (songLen - start);
const totalFrames = Math.floor(duration * opt.fps);
console.log(`Durasi lagu ${songLen.toFixed(1)} s · ekspor ${duration.toFixed(1)} s · ${totalFrames} frame · ${opt.size}x${opt.size}`);

// ---------- 4. analisis audio yang meniru AnalyserNode browser ----------
const N = 2048, BINS = N / 2, SMOOTH = 0.82, MIN_DB = -100, MAX_DB = -30;
const win = new Float64Array(N);
for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N; win[i] = 0.42 - 0.5 * Math.cos(a) + 0.08 * Math.cos(2 * a); }
const re = new Float64Array(N), im = new Float64Array(N), smoothMag = new Float64Array(BINS);
const rev = new Uint32Array(N);
for (let i = 0, bits = Math.log2(N); i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
function fft() {
  for (let i = 0; i < N; i++) if (i < rev[i]) { [re[i], re[rev[i]]] = [re[rev[i]], re[i]]; [im[i], im[rev[i]]] = [im[rev[i]], im[i]]; }
  for (let size = 2; size <= N; size <<= 1) {
    const half = size >> 1, ang = -2 * Math.PI / size;
    for (let s = 0; s < N; s += size)
      for (let k = 0; k < half; k++) {
        const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
        const a = s + k, b = a + half;
        const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
  }
}
const fr = new Uint8Array(BINS), wv = new Uint8Array(N);
function analyseAt(T) {
  const end = Math.floor(T * SR);
  for (let i = 0; i < N; i++) {
    const idx = end - N + i, s = idx >= 0 && idx < samples.length ? samples[idx] : 0;
    re[i] = s * win[i]; im[i] = 0;
    wv[i] = Math.max(0, Math.min(255, 128 + s * 128));
  }
  fft();
  for (let k = 0; k < BINS; k++) {
    const mag = Math.hypot(re[k], im[k]) / N;
    smoothMag[k] = SMOOTH * smoothMag[k] + (1 - SMOOTH) * mag;
    const db = 20 * Math.log10(smoothMag[k] || 1e-12);
    fr[k] = Math.max(0, Math.min(255, Math.floor(255 / (MAX_DB - MIN_DB) * (db - MIN_DB))));
  }
  api.analyse(T, fr, wv);
}

// ---------- 5. jalankan ffmpeg: frame mentah 108x108 + lagu -> MP4 ----------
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
const encDone = new Promise(res => enc.on('close', res));

// ---------- 6. render frame demi frame ----------
(async () => {
  const sub = Math.max(1, Math.round(60 / opt.fps));      // analisis 60x/detik seperti di browser
  const rgb = Buffer.alloc(SQ * SQ * 3);
  // "pemanasan": jalankan analisis 1 detik sebelum titik mulai supaya nilai halusnya stabil
  for (let T = Math.max(0, start - 1); T < start; T += 1 / 60) analyseAt(T);
  const t0 = Date.now();
  for (let f = 0; f < totalFrames; f++) {
    const T = start + f / opt.fps;
    for (let s = 1; s <= sub; s++) analyseAt(T - (sub - s) / 60);
    const P = api.render(T, 1 / opt.fps);
    const cx = Math.round(cropAt(T));
    for (let y = 0; y < SQ; y++)
      for (let x = 0; x < SQ; x++) {
        const i = (y * W + x + cx) * 4, o = (y * SQ + x) * 3;
        rgb[o] = P[i]; rgb[o + 1] = P[i + 1]; rgb[o + 2] = P[i + 2];
      }
    if (!enc.stdin.write(Buffer.from(rgb))) await new Promise(r => enc.stdin.once('drain', r));
    if (f % opt.fps === 0 || f === totalFrames - 1) {
      const el = (Date.now() - t0) / 1000, pct = (f + 1) / totalFrames;
      const eta = el / pct - el;
      process.stdout.write(`\rRender ${(pct * 100).toFixed(1)}%  ·  ${Math.floor(T / 60)}:${String(Math.floor(T % 60)).padStart(2, '0')}  ·  sisa ±${Math.ceil(eta)} s   `);
    }
  }
  enc.stdin.end();
  const code = await encDone;
  console.log(code === 0 ? `\nSelesai: ${outPath}` : `\nffmpeg gagal (kode ${code})`);
})();
