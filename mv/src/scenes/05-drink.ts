// =====================================================================
//  ADEGAN · 5. Dari atas: rusa minum di sungai
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { H, W, addLight, dt, put, t } from '../core/canvas.ts';
import { bay, hash, hex, rng } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { drawRipples, ripples, simulate } from '../core/particles.ts';
import { fillEllipse, ramp3, smallFlower } from '../core/shapes.ts';
import { sm } from '../audio/analysis.ts';
import { drawButterfly } from '../characters/butterfly.ts';
import { drawDeer } from '../characters/deer.ts';

export const S_DRINK: Scene = (() => {
  const R = rng(505);
  /** garis tepi sungai: air ada di bawah y = shore(x) */
  const shore = (x: number): number => 60 + x * 0.3 + Math.sin(x * 0.09) * 4;
  const clumps = Array.from({ length: 80 }, () => ({ x: R() * 192, y: R() * 108, r: 1.5 + R() * 2.5 }));
  const flowers = Array.from({ length: 22 }, () => ({ x: 30 + R() * 160, y: R() * 100 }));
  const bushes = [{ x: 176, y: 92, r: 12 }, { x: 150, y: 14, r: 9 }, { x: 12, y: 30, r: 10 }];
  const berries = bushes.map(b => Array.from({ length: 7 }, () => [b.x + (R() - 0.5) * b.r * 1.4, b.y + (R() - 0.5) * b.r * 1.2]));
  const logs = [{ x: 30, y: 4, w: 34, h: 10, a: 0.35 }, { x: 118, y: 0, w: 40, h: 11, a: -0.25 }];
  const G = ['#5cae48', '#3f8f3a', '#2f7032'].map(hex), WOOD = ['#b0703e', '#8a4e2e', '#5e321c'].map(hex);
  let muzzle = [62, 80];
  return {
    draw(lt: number) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const n = hash(x >> 2, y >> 2, 8) + hash(x >> 1, y >> 1, 9) * 0.3;
        put(x, y, n < 0.35 ? G[2] : n > 1.0 ? G[0] : G[1], 1);
      }
      for (const c of clumps) fillEllipse(c.x, c.y, c.r, c.r * 0.8, (x, y, dx, dy) => dy < -0.2 ? hex('#78c250') : G[0], 1);
      for (const L of logs) {
        const ca = Math.cos(L.a), sa = Math.sin(L.a);
        for (let s = 0; s < L.w; s += 0.5) for (let o = -L.h / 2; o <= L.h / 2; o += 0.5) {
          const x = L.x + ca * s - sa * o, y = L.y + sa * s + ca * o, v = 0.9 - (o / L.h + 0.5) * 0.9;
          put(x, y, hash(Math.round(s), Math.round(o * 2), 3) < 0.2 ? WOOD[2] : ramp3(WOOD, v, Math.round(x), Math.round(y)), 1);
        }
      }
      bushes.forEach((b, i) => {
        fillEllipse(b.x, b.y, b.r, b.r * 0.85, (x, y, dx, dy, d) => ramp3(COL.leafMid, 0.9 - (dy + 1) * 0.3 - d * 0.3, x, y), 1);
        for (const [bx, by] of berries[i]) { put(bx, by, hex('#d83a4a'), 1); put(bx + 1, by, hex('#a8243a'), 1); }
      });
      for (const f of flowers) smallFlower(f.x, f.y, hex('#ffffff'), hex('#f2c040'), 1);
      // air
      for (let x = 0; x < W; x++) {
        const s0 = shore(x);
        for (let y = Math.floor(s0) - 1; y < H; y++) {
          if (y < 0) continue;
          const d = y - s0 + bay(x, y) * 2;
          let c;
          if (d < 0) c = hex('#6a5232');
          else if (d < 1.5) c = hex('#c8f6ff');
          else if (d < 7) c = hex('#38c0dc');
          else if (d < 16) c = hex('#2496c8');
          else c = hex('#1a6aa8');
          put(x, y, c, 1);
        }
      }
      // kilau air berputar di sekitar moncong rusa
      for (let k = 0; k < 4; k++) {
        const rr = 6 + k * 5;
        for (let a = 0; a < 6.28; a += 0.5 / rr) {
          const x = muzzle[0] + Math.cos(a) * rr, y = muzzle[1] + Math.sin(a) * rr * 0.6;
          if (y > shore(x) + 2 && Math.sin(a * 2 + t * (0.8 + k * 0.2) + k) > 0.6 - sm.bands[6 + k * 5] * 0.6) put(x, y, hex('#9ee8f6'), 1);
        }
      }
      drawRipples(hex('#e0faff'));
      const d = drawDeer(51, 26, 1.4, { drink: 1 }, { flip: true, amb: 1, lgt: 0 });
      muzzle = d.muzzle;
      drawButterfly(120 + Math.sin(t * 0.6) * 30, 30 + Math.sin(t * 0.9) * 8, Math.floor(t * 8), 1);
      drawButterfly(150 + Math.sin(t * 0.5 + 1) * 20, 70 + Math.sin(t * 1.1) * 6, Math.floor(t * 7 + 1), 1);
      // bintik cahaya matahari menembus daun
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const n = Math.sin(x * 0.06 + t * 0.15) + Math.sin(y * 0.08 - t * 0.1 + x * 0.02);
        if (n > 1.3) addLight(x, y, [70, 60, 20], (n - 1.3) * (0.6 + sm.mid));
      }
      if (simulate && Math.random() < dt / 1.4) this.onBeat?.();
    },
    onBeat() { ripples.push({ x: muzzle[0], y: muzzle[1] + 1, age: 0, life: 2.2, speed: 9, mask: (x, y) => y > shore(x) + 1.5 }); },
  };
})();
