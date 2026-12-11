// =====================================================================
//  ADEGAN · 4. Menemukan sungai (siang, rusa terlihat di tepi sungai)
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { RGB, Scene } from '../types.ts';
import { W, put, t } from '../core/canvas.ts';
import { hash, hex, mixc, rng, scalec, smooth } from '../core/math.ts';
import { blade, fillEllipse, ramp3, smallFlower, vgrad } from '../core/shapes.ts';
import { sm } from '../audio/analysis.ts';
import { drawButterfly } from '../characters/butterfly.ts';
import { deerOY, drawDeer } from '../characters/deer.ts';
import { drawPrincess, princessOY } from '../characters/princess.ts';

export const S_RIVER: Scene = (() => {
  const R = rng(404);
  const clouds = [{ x: 130, y: 12, s: 1 }, { x: 50, y: 20, s: 0.7 }, { x: 200, y: 30, s: 0.55 }];
  const strokes = Array.from({ length: 220 }, () => ({ x: R() * 192, y: 64 + R() * 44, l: 2 + Math.floor(R() * 3), d: R() < 0.5 }));
  const daisies = [{ x: 22, y: 100, h: 20, r: 4, ph: 0 }, { x: 38, y: 104, h: 14, r: 3, ph: 1 }, { x: 10, y: 106, h: 28, r: 3, ph: 2 },
    { x: 168, y: 104, h: 24, r: 4, ph: 3 }, { x: 182, y: 106, h: 16, r: 3, ph: 4 }];
  const purple = Array.from({ length: 16 }, () => ({ x: R() < 0.5 ? 40 + R() * 40 : 120 + R() * 40, y: 92 + R() * 14, ph: R() * 6 }));
  const canopy = Array.from({ length: 26 }, () => ({ x: -10 + R() * 58, y: -8 + R() * 36, r: 5 + R() * 8 }));
  const CLOUD = hex('#ffffff'), CLOUD2 = hex('#d4ecf7'), TREES = hex('#5d9f87'), TREES2 = hex('#7fbea2');
  const LEAF = ['#c4e26a', '#86c24a', '#4f9a3a', '#2c6a2e'].map(hex);
  function cloud(cx: number, cy: number, s: number): void {
    for (const [ox, oy, rx, ry] of [[0, 0, 11, 5], [9, -3, 9, 6], [18, 0, 10, 5], [-8, 1, 6, 4]])
      fillEllipse(cx + ox * s, cy + oy * s, rx * s, ry * s, (x, y, dx, dy) => dy > 0.35 ? CLOUD2 : CLOUD, 1);
  }
  function daisy(x: number, y: number, r: number, petal: RGB, center: RGB): void {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= r + 0.3) put(x + dx, y + dy, d <= r * 0.4 ? center : (dy > 0 ? scalec(petal, 0.88) : petal), 1);
    }
  }
  return {
    draw(lt: number) {
      vgrad(0, 47, ['#5fb4e2', '#8acdec', '#bfe6f3'].map(hex), 1);
      for (const c of clouds) cloud(((c.x + t * 1.2 * c.s) % 250) - 30, c.y, c.s);
      for (let x = 0; x < W; x++) {
        const top = Math.round(45 - (Math.sin(x * 0.15) * 1.2 + Math.sin(x * 0.05 + 1) * 1.8 + hash(x >> 1, 1, 3) * 1.5));
        for (let y = top; y < 50; y++) put(x, y, y === top ? TREES2 : TREES, 1);
      }
      for (let y = 49; y < 63; y++) {
        const base = mixc(hex('#58aee2'), hex('#2f78c4'), (y - 49) / 14);
        for (let x = 0; x < W; x++) {
          const n = Math.sin(x * 0.3 + t * 1.5 + y * 2.1) + Math.sin(x * 0.11 - t * 0.8 + y);
          put(x, y, n > 1.45 - sm.treble * 0.8 ? hex('#d8f4ff') : n > 1.0 ? hex('#88ccf0') : base, 1);
        }
      }
      vgrad(62, 108, ['#e2e57a', '#b8d85a', '#7fbf48', '#4f9a3a'].map(hex), 1);
      for (const s of strokes) for (let k = 0; k < s.l; k++) put(s.x + k, s.y - (s.d ? k * 0.5 : 0), s.d ? hex('#6aa83e') : hex('#d8e870'), 1);
      // rusa & princess di tepi sungai
      const drink = smooth(3, 6, lt);
      drawDeer(136, deerOY(66, 0.78), 0.78, { drink, antlers: false }, { amb: 1, lgt: 0 });
      drawDeer(92 + lt * 1.2, deerOY(68, 0.85), 0.85, { walk: lt * 2 }, { amb: 1, lgt: 0 });
      drawPrincess(58, princessOY(70, 0.6), 0.6, { arm: smooth(6, 9, lt) * 0.8 }, { amb: 1, lgt: 0 });
      // pohon kiri atas
      const sw = Math.sin(t * 0.6) * 1.5 + sm.bass * 1.5;
      for (const c of canopy)
        fillEllipse(c.x + sw * (1 - c.y / 30), c.y, c.r, c.r * 0.8, (x, y, dx, dy, d) => hash(x, y, 9) < 0.12 ? LEAF[3] : ramp3(LEAF, 0.9 - (dy + 1) * 0.35 - d * 0.2, x, y), 1);
      // bunga latar depan
      for (const p of purple) {
        const s2 = Math.sin(t * 1.4 + p.ph) * 1 + sm.bass;
        blade(p.x, 108, 108 - p.y, s2, hex('#4f8a3a'), hex('#4f8a3a'), 1);
        smallFlower(p.x + s2, p.y - 1, hex('#c8a0e8'), hex('#f0e0ff'), 1);
      }
      for (const d of daisies) {
        const s2 = Math.sin(t * 1.1 + d.ph) * 1.5 + sm.bass * 2;
        for (let k = 0; k < d.h; k++) put(d.x + s2 * (k / d.h) ** 2, d.y - k, hex('#3f7a32'), 1);
        daisy(Math.round(d.x + s2), d.y - d.h, d.r, hex('#ffffff'), hex('#f2b234'));
      }
      drawButterfly(90 + Math.sin(t * 0.5) * 30, 40 + Math.sin(t * 0.8) * 6, Math.floor(t * 8), 1);
      drawButterfly(150 + Math.sin(t * 0.4 + 2) * 20, 78 + Math.sin(t * 0.9) * 5, Math.floor(t * 7 + 2), 1, false, true);
    },
  };
})();
