// =====================================================================
//  ADEGAN · 6. Close-up air: ikan koi berputar
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { H, W, put, t } from '../core/canvas.ts';
import { bay, clamp, hash, hex, rng, scalec } from '../core/math.ts';
import { drawRipples, ripples } from '../core/particles.ts';
import { fillEllipse, ramp3 } from '../core/shapes.ts';
import { sm } from '../audio/analysis.ts';
import { drawButterfly } from '../characters/butterfly.ts';
import { drawKoi } from '../characters/koi.ts';

export const S_KOI: Scene = (() => {
  const R = rng(606);
  const C0 = [100, 58];
  const pads = Array.from({ length: 8 }, () => ({ x: R() * 192, y: 18 + R() * 82, r: 5 + R() * 4, a: R() * 6.28, ph: R() * 6 }));
  const lotus = [1, 5];
  const fish = [
    { R: 12, sp: 0.55, dir: 1, ph: 0, pat: 'owowrooww' }, { R: 21, sp: 0.4, dir: 1, ph: 2, pat: 'ooroowwoo' },
    { R: 30, sp: 0.32, dir: -1, ph: 4, pat: 'wwrrwwoow' }, { R: 38, sp: 0.26, dir: 1, ph: 1, pat: 'rwrwoooww' },
    { R: 25, sp: 0.36, dir: 1, ph: 4.8, pat: 'oooowwooo' }];
  const rocks: { x: number; y: number; r: number }[] = [];
  for (let x = -6; x < 200; x += 9 + R() * 8) rocks.push({ x, y: 2 + R() * 6, r: 6 + R() * 5 });
  rocks.push({ x: 8, y: 104, r: 12 }, { x: 26, y: 108, r: 9 }, { x: 186, y: 102, r: 13 }, { x: 168, y: 108, r: 8 });
  const reeds = Array.from({ length: 9 }, () => ({ x: 150 + R() * 30, h: 10 + R() * 16, ph: R() * 6 }));
  const ROCK = ['#dcd6c8', '#b4aea0', '#8a8478'].map(hex), PAD = ['#9ed65a', '#6ab83e', '#3f8a32'].map(hex);
  const WATER = ['#5ac2b8', '#3fa8a6', '#2e8e94', '#227280'].map(hex);
  return {
    draw(lt: number) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot(x - C0[0], (y - C0[1]) * 1.3) / 110 + hash(x >> 3, y >> 3, 6) * 0.12;
        put(x, y, WATER[clamp(Math.floor(d * 4 + bay(x, y) * 0.8), 0, 3)], 1);
      }
      for (let k = 0; k < 7; k++) {
        const rr = 5 + k * 6;
        for (let a = 0; a < 6.28; a += 0.5 / rr) {
          const v = Math.sin(a * 2 + t * (0.5 + k * 0.08) * (k % 2 ? 1 : -1) + k);
          if (v > 0.6 - sm.bands[3 + k * 4] * 0.6) put(C0[0] + Math.cos(a) * rr, C0[1] + Math.sin(a) * rr * 0.75, hex('#93e2d8'), 1);
        }
      }
      const fpos = fish.map(f => ({ f, a: f.ph + t * f.sp * f.dir * (1 + sm.energy * 0.6) }));
      for (const o of fpos) drawKoi(C0[0], C0[1], o.f.R, o.a, o.f.dir, o.f.pat, true);
      for (const o of fpos) drawKoi(C0[0], C0[1], o.f.R, o.a, o.f.dir, o.f.pat);
      drawRipples(hex('#c8f4ee'), 0.75);
      pads.forEach((p, i) => {
        const x = p.x + Math.sin(t * 0.2 + p.ph) * 2, y = p.y + Math.cos(t * 0.17 + p.ph) * 1.5;
        fillEllipse(x, y, p.r, p.r * 0.75, (xx, yy, dx, dy, d) => {
          let ang = Math.atan2(dy, dx) - p.a; ang = Math.atan2(Math.sin(ang), Math.cos(ang));
          if (Math.abs(ang) < 0.3 && d > 0.1) return null;
          return d > 0.75 ? PAD[2] : ramp3(PAD, 0.9 - dy * 0.3 - d * 0.3, xx, yy);
        }, 1);
        if (lotus.includes(i)) {
          const g = 1 + sm.bands[20] * 0.3, pk = scalec(hex('#ff9ec8'), g), pk2 = hex('#e86aa8');
          fillEllipse(x, y - 2, 3, 2.2, (xx, yy, dx, dy) => dy < 0 ? pk : pk2, 1);
          put(x, y - 5, pk, 1); put(x - 2, y - 4, pk, 1); put(x + 2, y - 4, pk, 1); put(x, y - 2, hex('#ffe070'), 1);
        }
      });
      for (const r of rocks) fillEllipse(r.x, r.y, r.r, r.r * 0.8, (x, y, dx, dy, d) =>
        hash(x >> 1, y >> 1, 4) < 0.1 ? hex('#6aa060') : ramp3(ROCK, 0.95 - (dy + 1) * 0.35 - d * 0.15, x, y), 1);
      for (const rd of reeds) {
        const s2 = Math.sin(t * 1.1 + rd.ph) * 1.2 + sm.bass;
        for (let k = 0; k < rd.h; k++) put(rd.x + s2 * (k / rd.h) ** 2, 104 - k, k > rd.h - 3 ? hex('#9ad85a') : hex('#4f9a3a'), 1);
      }
      drawButterfly(60 + Math.sin(t * 0.45) * 40, 26 + Math.sin(t * 0.9) * 8, Math.floor(t * 8), 1);
    },
    onBeat() {
      const a = Math.random() * 6.28, r = 10 + Math.random() * 40;
      ripples.push({ x: C0[0] + Math.cos(a) * r, y: C0[1] + Math.sin(a) * r * 0.7, age: 0, life: 1.8, speed: 10 });
    },
  };
})();
