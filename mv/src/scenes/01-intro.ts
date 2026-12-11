// =====================================================================
//  ADEGAN · 1. Princess muncul di tengah rumput (gelap)
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { H, W, put, t } from '../core/canvas.ts';
import { darken } from '../core/effects.ts';
import { lightPass, lights } from '../core/lighting.ts';
import { bay, hash, hex, rng, smooth } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { drawFirefly, drawSparkles, fireflyPos, makeFireflies, simulate, spawnSparkles } from '../core/particles.ts';
import { fillEllipse, leaf, ramp3 } from '../core/shapes.ts';
import { beat, sm } from '../audio/analysis.ts';
import { drawPrincess, princessOY } from '../characters/princess.ts';

export const S_INTRO: Scene = (() => {
  const R = rng(101);
  const leaves: { x: number; y: number; len: number; a: number; w: number; front: boolean; ph: number }[] = [];
  for (let i = 0; i < 90; i++) {
    const a = R() * Math.PI * 2, rr = 0.8 + R() * 0.32;
    leaves.push({ x: 96 + Math.cos(a) * 46 * rr, y: 80 + Math.sin(a) * 15 * rr, len: 6 + R() * 9,
      a: -Math.PI / 2 + Math.cos(a) * (0.6 + R() * 0.5) + (R() - 0.5) * 0.4,
      w: 1.8 + R() * 1.3, front: Math.sin(a) > 0.1, ph: R() * 6 });
  }
  leaves.sort((p, q) => p.y - q.y);
  const flowers = Array.from({ length: 16 }, () => { const a = R() * 6.28, r = Math.sqrt(R()); return [96 + Math.cos(a) * 36 * r, 80 + Math.sin(a) * 10 * r]; });
  const motes = makeFireflies(28, 7, 10, 6, 182, 70);
  const BG = hex('#0d1811'), BG2 = hex('#122018'), MOTE = hex('#8fdc72'), YEL = hex('#e8d24a');
  let gem = [96, 30];
  return {
    draw(lt: number) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, BG, 0.9);
      fillEllipse(96, 72, 92, 52, (x, y, dx, dy, d) => d < 1 - bay(x, y) * 0.6 ? BG2 : null, 0.9);
      const appear = smooth(3.5, 7.5, lt);
      for (const L of leaves) if (!L.front)
        leaf(L.x, L.y, L.len, L.a + Math.sin(t * 0.8 + L.ph) * 0.05, L.w, COL.leafNight, 0.6);
      fillEllipse(96, 80, 42, 13, (x, y, dx, dy, d) =>
        hash(x >> 1, y, 3) < 0.09 ? COL.leafMid[2] : ramp3(COL.leafBright, 0.95 - d * 0.85, x, y), 0.55);
      for (const [fx, fy] of flowers) { put(fx, fy, YEL, 0.6); put(fx + 1, fy, YEL, 0.6); }
      if (appear > 0) gem = drawPrincess(96 - 18, princessOY(81, 1), 1, {}, { alpha: appear, amb: 0.85, lgt: 0.4 }).gem;
      for (const L of leaves) if (L.front)
        leaf(L.x, L.y, L.len, L.a + Math.sin(t * 0.8 + L.ph) * 0.05 + sm.bass * 0.06, L.w,
             L.y > 88 ? COL.leafBright : COL.leafMid, 0.55);

      lights.push({ x: 96, y: 66, r: 24, i: 0.25 + appear * (0.45 + sm.bass * 0.7), c: hex('#ffe9a0') });
      if (appear > 0.5) lights.push({ x: gem[0], y: gem[1], r: 5, i: 0.2 + beat * 0.6, c: hex('#ff8ac8') });
      lightPass(0);

      for (const f of motes) {
        const [x, y] = fireflyPos(f, lt);
        drawFirefly(x, y, (0.5 + 0.5 * Math.sin(t * 1.8 + f.ph)) * (0.5 + sm.treble * 1.3), MOTE);
      }
      if (simulate && lt > 3.2 && lt < 7.5 && Math.random() < 0.35)
        spawnSparkles(96 + (Math.random() - 0.5) * 24, 36 + Math.random() * 30, 1);
      drawSparkles();
      darken(1 - smooth(0, 4, lt));
    },
    onBeat() { spawnSparkles(gem[0], gem[1], 4); },
  };
})();
