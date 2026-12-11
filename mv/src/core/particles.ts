// =====================================================================
//  PARTIKEL & EFEK SESAAT
//  Percikan (sparkles), kunang-kunang, riak air (ripples), not musik (notes).
//  `simulate` = false saat adegan sebelumnya dirender ulang untuk transisi,
//  supaya partikel tidak bergerak dua kali.
// =====================================================================
import type { RGB } from '../types.ts';
export interface Sparkle { x: number; y: number; vx: number; vy: number; life: number; col?: RGB }
export interface Firefly { x: number; y: number; ph: number; vx: number; vy: number; ax: number; box: number[] }
export interface Ripple { x: number; y: number; age: number; life: number; speed: number; mask?: (x: number, y: number) => boolean }
export interface Note { x: number; y: number; age: number; ph: number; col: RGB }
import { dput, dt, put } from './canvas.ts';
import { rng } from './math.ts';
import { COL } from './palette.ts';

/** false saat adegan sebelumnya dirender ulang untuk transisi (partikel tidak bergerak dua kali) */
export let simulate = true;
export function setSimulate(v: boolean): void { simulate = v; }
export const ripples: Ripple[] = [], notes: Note[] = [];
export function resetEffects(): void { sparkles.length = 0; ripples.length = 0; notes.length = 0; }

export const sparkles: Sparkle[] = [];
export function spawnSparkles(x: number, y: number, n: number, col?: RGB): void {
  for (let k = 0; k < n; k++)
    sparkles.push({ x, y, vx: (Math.random() - 0.5) * 18, vy: -6 - Math.random() * 14, life: 1, col });
}
export function drawSparkles(): void {
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const s = sparkles[i];
    if (simulate) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 6 * dt; s.life -= dt * 0.7; }
    if (s.life <= 0) { sparkles.splice(i, 1); continue; }
    dput(s.x, s.y, s.col || COL.sparkle, s.life + 0.2);
    if (s.life > 0.7) { dput(s.x - 1, s.y, COL.glow, s.life - 0.3); dput(s.x + 1, s.y, COL.glow, s.life - 0.3); }
  }
}
// Kunang-kunang: posisinya dihitung dari waktu, jadi tetap benar walau lagu di-seek
export function makeFireflies(n: number, seed: number, x0: number, y0: number, x1: number, y1: number): Firefly[] {
  const R = rng(seed);
  return Array.from({ length: n }, () => ({
    x: x0 + R() * (x1 - x0), y: y0 + R() * (y1 - y0), ph: R() * 6.28,
    vx: (R() - 0.5) * 4, vy: (R() - 0.5) * 3, ax: 4 + R() * 8, box: [x0, y0, x1, y1],
  }));
}
export function fireflyPos(f: Firefly, lt: number): [number, number] {
  const [x0, y0, x1, y1] = f.box, w = x1 - x0, h = y1 - y0;
  const x = x0 + ((((f.x - x0) + f.vx * lt + Math.sin(lt * 0.5 + f.ph) * f.ax) % w) + w) % w;
  const y = y0 + ((((f.y - y0) + f.vy * lt + Math.cos(lt * 0.4 + f.ph) * 4) % h) + h) % h;
  return [x, y];
}
/** b = terang 0..1+ (di atas 0.9 muncul kilau silang) */
export function drawFirefly(x: number, y: number, b: number, col: RGB = COL.firefly): void {
  if (b > 0.35) put(x, y, col);
  if (b > 0.9) { dput(x - 1, y, col, 0.6); dput(x + 1, y, col, 0.6); dput(x, y - 1, col, 0.6); dput(x, y + 1, col, 0.6); }
}


export function drawRipples(color: RGB, flat = 0.6): void {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    if (simulate) r.age += dt;
    if (r.age > r.life) { ripples.splice(i, 1); continue; }
    const rad = 2 + r.age * r.speed, a = 1 - r.age / r.life;
    for (let k = 0; k < 6.28; k += 0.6 / rad) {
      const x = r.x + Math.cos(k) * rad, y = r.y + Math.sin(k) * rad * flat;
      if (!r.mask || r.mask(x, y)) dput(x, y, color, a + 0.15);
    }
  }
}
