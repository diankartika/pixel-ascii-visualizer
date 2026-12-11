// =====================================================================
//  APLIKASI BROWSER: tombol, bar timeline, keyboard, loop utama
//  Tiap frame: baca audio -> audioStep (beat) -> renderAt(waktu lagu) -> tampilkan.
//  Hanya file ini (dan audio/player.ts, audio/demo-music.ts) yang menyentuh browser.
// =====================================================================
import { W, H, P, setClock } from './core/canvas.ts';
import { clamp } from './core/math.ts';
import { resetEffects } from './core/particles.ts';
import { AudioPlayer } from './audio/player.ts';
import { TIMELINE, SONG_END, cueAt, audioStep, renderAt } from './timeline.ts';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const cv = $<HTMLCanvasElement>('cv');
const ctx = cv.getContext('2d')!;
const img = new ImageData(P, W, H);           // menampilkan buffer P langsung
const playBtn = $<HTMLButtonElement>('playBtn');
const statusEl = $('status'), bar = $('bar'), head = $('head'), timeEl = $('time');
const fileInput = $<HTMLInputElement>('file');

const player = new AudioPlayer($<HTMLAudioElement>('audio'));
const fmt = (s: number): string =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function seekTo(sec: number): void {
  resetEffects();
  player.seek(clamp(sec, 0, SONG_END - 0.05));
}
function updateButton(): void { playBtn.textContent = player.playing ? '⏸ Pause' : '▶ Play'; }

async function togglePlay(): Promise<void> {
  await player.ready();
  if (player.playing) player.pause();
  else {
    if (player.time() >= SONG_END - 0.1) seekTo(0);
    player.play();
  }
  updateButton();
}

// --- bar timeline: satu kotak per segmen, klik untuk loncat ---
for (const c of TIMELINE) {
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.style.left = (c.start / SONG_END * 100) + '%';
  seg.style.width = ((c.end - c.start) / SONG_END * 100) + '%';
  seg.title = `${fmt(c.start)}–${fmt(c.end)}  ${c.label}`;
  seg.textContent = c.label.split(' · ')[0];
  seg.addEventListener('click', e => { e.stopPropagation(); seekTo(c.start); });
  bar.appendChild(seg);
}
bar.addEventListener('click', e => {
  const r = bar.getBoundingClientRect();
  seekTo((e.clientX - r.left) / r.width * SONG_END);
});

// --- tombol & keyboard ---
playBtn.addEventListener('click', () => void togglePlay());
fileInput.addEventListener('change', () => {
  const f = fileInput.files?.[0];
  if (!f) return;
  player.loadFile(f);
  updateButton();
  statusEl.textContent = 'Lagu: ' + f.name;
});
$('fsBtn').addEventListener('click', () => void cv.requestFullscreen?.());
document.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); void togglePlay(); }
  if (e.code === 'ArrowRight') seekTo(player.time() + 5);
  if (e.code === 'ArrowLeft') seekTo(player.time() - 5);
});

// --- loop utama ---
let lastNow = 0;
function frame(now: number): void {
  const delta = Math.min(0.05, (now - (lastNow || now)) / 1000) || 1 / 60;
  lastNow = now;
  setClock(now / 1000, delta);

  player.readAnalyser();
  let T = player.time();
  if (T >= SONG_END && player.playing && player.source === 'demo') {
    player.pause(); player.seek(SONG_END - 0.01); updateButton();
  }
  T = Math.min(T, SONG_END - 0.01);
  if (!player.playing && player.source === 'file' && playBtn.textContent !== '▶ Play') updateButton();

  audioStep(T);
  const c = renderAt(T);
  ctx.putImageData(img, 0, 0);
  head.style.left = (T / SONG_END * 100) + '%';
  timeEl.textContent = `${fmt(T)} / ${fmt(SONG_END)} — ${c.label}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
