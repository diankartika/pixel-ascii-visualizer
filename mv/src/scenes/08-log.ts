// =====================================================================
//  ADEGAN · 8. Batang kayu, jamur, kunang-kunang (lewat) / 10. versi visualizer
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { W, put, t } from '../core/canvas.ts';
import { lightPass, lights } from '../core/lighting.ts';
import { hash, hex, rng, scalec } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { drawFirefly, drawSparkles, fireflyPos, makeFireflies, spawnSparkles } from '../core/particles.ts';
import { blade, fillEllipse, ramp3, vgrad } from '../core/shapes.ts';
import { beat, sm } from '../audio/analysis.ts';
import { deerOY, drawDeer } from '../characters/deer.ts';
import { drawPrincess } from '../characters/princess.ts';

export const S_LOG: Scene = (() => {
  const R = rng(808);
  const backHills = [{ x: 20, y: 84, rx: 52, ry: 16 }, { x: 100, y: 80, rx: 60, ry: 12 }, { x: 178, y: 82, rx: 46, ry: 16 }];
  const frontHills = [{ x: 30, y: 104, rx: 62, ry: 18 }, { x: 120, y: 108, rx: 70, ry: 18 }, { x: 186, y: 100, rx: 40, ry: 18 }];
  const tufts = Array.from({ length: 70 }, () => ({ x: R() * 192, y: 76 + R() * 32, h: 3 + R() * 5, n: 2 + Math.floor(R() * 3), ph: R() * 6 }));
  const logTufts = Array.from({ length: 16 }, (_, i) => ({ x: 46 + i * 6.5 + R() * 3, band: 2 + i * 1.8 | 0 }));
  const wf = Array.from({ length: 14 }, () => ({ x: R() * 192, y: 84 + R() * 22 }));
  const ff = makeFireflies(36, 88, 0, 4, 192, 104);
  const MOSS = ['#d2e65a', '#94c83e', '#5a9e34'].map(hex), BARK = ['#8a6a48', '#6a4a30', '#4a3220'].map(hex);
  const MUSH = hex('#e2382e'), MUSH2 = hex('#b02420'), STEM = hex('#f2e8d8');
  function hill(h: { x: number; y: number; rx: number; ry: number }): void {
    fillEllipse(h.x, h.y, h.rx, h.ry, (x, y, dx, dy, d) => {
      const stroke = hash(x >> 1, y, 6) < 0.18;
      return stroke ? MOSS[2] : ramp3(MOSS, 0.95 - (dy + 1) * 0.3 - d * 0.35, x, y);
    }, 0.6);
  }
  function tuft(x: number, y: number, h: number, n: number, ph: number): void {
    for (let k = 0; k < n; k++) blade(x + k * 2 - n, y, h - k % 2, (k - n / 2) * 0.8 + Math.sin(t * 1.3 + ph) * 0.8 + sm.bass * 0.8, MOSS[1], MOSS[0], 0.6);
  }
  function drawLog(): void {
    for (let x = 38; x <= 150; x++) for (let y = 54; y <= 78; y++) {
      const v = 1 - (y - 54) / 24 * 1.1;
      let c = ramp3(BARK, v, x, y);
      if (hash(x >> 2, y, 5) < 0.22) c = scalec(c, 0.75);
      if (y < 57 && hash(x, y, 2) < 0.55) c = MOSS[1];
      put(x, y, c, 0.65);
    }
    fillEllipse(150, 66, 6, 12, (x, y, dx, dy, d) => d > 0.82 ? BARK[2] : (Math.floor(Math.sqrt(d) * 5) % 2 ? hex('#a07a52') : hex('#7a5a3a')), 0.65);
    for (let x = 122; x <= 131; x++) for (let y = 46; y <= 56; y++) put(x, y, ramp3(BARK, 0.9 - (x - 122) / 10, x, y), 0.65);
    fillEllipse(126.5, 46, 4.5, 1.6, (x, y, dx, dy, d) => d > 0.6 ? hex('#7a5a3a') : hex('#a07a52'), 0.65);
  }
  function mushrooms(): void {
    fillEllipse(92, 50, 6, 4, (x, y, dx, dy) => dy > 0.2 ? null : (dy < -0.5 ? hex('#ff6a50') : MUSH), 0.85);
    for (let y = 50; y <= 54; y++) put(92, y, STEM, 0.85);
    fillEllipse(107, 51, 6, 4, (x, y, dx, dy) => dy > 0.25 ? null : (hash(x, y, 8) < 0.25 ? STEM : MUSH), 0.85);
    for (let y = 51; y <= 55; y++) put(107, y, STEM, 0.85);
  }
  return {
    draw(lt: number, viz: boolean) {
      vgrad(0, 76, ['#0a2c28', '#0e3c34', '#155040'].map(hex), 0.8);
      for (const h of backHills) hill(h);
      if (!viz) {   // rusa + princess lewat di belakang batang kayu
        const x = -70 + lt * 14;
        if (x > -60 && x < W + 10) {
          const s = 1.1, oy = deerOY(74, s), wk = lt * 3;
          drawDeer(x, oy, s, { walk: wk }, { amb: 0.75, lgt: 0.6 });
          drawPrincess(x + 8, oy - 11 + Math.round(Math.abs(Math.sin(wk))), 0.8, { sit: true }, { amb: 0.8, lgt: 0.5 });
        }
      }
      drawLog();
      for (const lt2 of logTufts) {
        const h = viz ? 2 + sm.bands[lt2.band] * 14 : 3 + Math.sin(lt2.x) * 1.5;
        tuft(lt2.x, 55, h, 3, lt2.x);
      }
      mushrooms();
      for (const h of frontHills) hill(h);
      for (const tf of tufts) tuft(tf.x, tf.y, tf.h, tf.n, tf.ph);
      for (const f of wf) { put(f.x, f.y, hex('#f4f0e0'), 0.6); put(f.x + 2, f.y + 1, hex('#f4f0e0'), 0.6); }
      // kunang-kunang: berkeliaran (mode lewat) / mengorbit & meledak tiap beat (mode visualizer)
      const pos = ff.map((f, i) => {
        if (!viz) return fireflyPos(f, lt);
        const a = f.ph + t * (0.25 + (i % 3) * 0.1) * (i % 2 ? 1 : -1) * (1 + sm.energy);
        const r = (18 + (i % 6) * 9 + Math.sin(t * 0.7 + f.ph) * 6) * (1 + beat * 0.45 + sm.bass * 0.25);
        return [96 + Math.cos(a) * r * 1.5, 52 + Math.sin(a) * r * 0.6];
      });
      for (const [x, y] of pos) lights.push({ x, y, r: 3.5, i: 0.25 + sm.treble * 0.6, c: COL.firefly });
      lights.push({ x: 99, y: 48, r: 12, i: 0.3 + sm.bands[26] * 0.8, c: hex('#ff8a60') });
      lightPass(0);
      pos.forEach(([x, y], i) => drawFirefly(x, y, (0.5 + 0.5 * Math.sin(t * 2.4 + i)) * (0.65 + sm.treble * 1.2 + beat * 0.5), hex('#fff27a')));
      drawSparkles();
    },
    onBeat() { spawnSparkles(92 + Math.random() * 16, 48, 3, hex('#ffd0a0')); },
  };
})();
