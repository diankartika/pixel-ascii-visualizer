// =====================================================================
//  ADEGAN · 7. Rusa membawa princess pulang (siang) / 11. versi malam
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { H, W, put, t } from '../core/canvas.ts';
import { lightPass, lights } from '../core/lighting.ts';
import { bay, hash, hex, rng } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { drawFirefly, drawSparkles, fireflyPos, makeFireflies, spawnSparkles } from '../core/particles.ts';
import { fillEllipse, leaf, ramp3, smallFlower, vgrad } from '../core/shapes.ts';
import { beat, sm } from '../audio/analysis.ts';
import { drawButterfly } from '../characters/butterfly.ts';
import { deerOY, drawDeer } from '../characters/deer.ts';
import { drawPrincess } from '../characters/princess.ts';

export function makeRide(night: boolean): Scene {
  const R = rng(707);
  const blobs = Array.from({ length: 60 }, () => ({ x: R() * 520, y: -6 + R() * 70, r: 8 + R() * 14, c: Math.floor(R() * 3) }));
  const shadows = Array.from({ length: 10 }, () => ({ x: R() * 520, y: 56 + R() * 22, r: 10 + R() * 16 }));
  const ferns = Array.from({ length: 50 }, () => ({ x: R() * 640, len: 7 + R() * 10, a: -Math.PI / 2 + (R() - 0.5) * 1.8, w: 2 + R() * 1.5, ph: R() * 6 }));
  const flowers = Array.from({ length: 40 }, () => ({ x: R() * 400, y: 97 + R() * 10, c: R() < 0.5 }));
  const fronds = Array.from({ length: 7 }, () => ({ x: R() * 900, len: 18 + R() * 12, a: -Math.PI / 2 + (R() - 0.5) * 1.2, w: 4 + R() * 2, ph: R() * 6 }));
  const ff = makeFireflies(14, 71, 30, 20, 150, 100);
  const DAYF = ['#3a8a3e', '#2a6e34', '#1f5a2c'].map(hex), NIGHTF = ['#16342a', '#10281f', '#0b1e17'].map(hex);
  const SHADOW = night ? hex('#120c22') : hex('#2a1a44');
  let gem = [0, 0];
  return {
    draw(lt: number) {
      const camX = lt * 16, gY = 100;
      vgrad(0, H, (night ? ['#06120e', '#0a1a14', '#0e2018'] : ['#2f7a3a', '#22602f', '#183f24']).map(hex), 0.8);
      const F = night ? NIGHTF : DAYF;
      for (const b of blobs) {
        const x = ((b.x - camX * 0.3) % 520 + 520) % 520 - 40;
        if (x < -30 || x > W + 30) continue;
        fillEllipse(x, b.y, b.r, b.r * 0.8, (xx, yy, dx, dy, d) =>
          d > 0.7 + hash(xx, yy, 5) * 0.3 ? null : (hash(xx >> 1, yy >> 1, b.c) < 0.25 ? F[2] : ramp3(F, 0.8 - (dy + 1) * 0.3, xx, yy)), 0.8);
      }
      for (const s of shadows) {
        const x = ((s.x - camX * 0.4) % 520 + 520) % 520 - 40;
        fillEllipse(x, s.y, s.r, s.r * 0.6, (xx, yy, dx, dy, d) => d < 1 - bay(xx, yy) * 0.4 ? SHADOW : null, 0.8);
      }
      const FR = night ? COL.leafNight : COL.leafBright;
      for (const f of ferns) {
        const x = ((f.x - camX * 0.65) % 640 + 640) % 640 - 40;
        if (x > -20 && x < W + 20) leaf(x, 97, f.len, f.a + Math.sin(t * 0.9 + f.ph) * 0.07 + sm.bass * 0.06, f.w, FR, 0.65);
      }
      const GR = night ? hex('#173a22') : hex('#4fa83a'), GR2 = night ? hex('#10301c') : hex('#3f9030');
      for (let y = 96; y < H; y++) for (let x = 0; x < W; x++) put(x, y, hash(x + Math.round(camX), y, 7) < 0.3 ? GR2 : GR, 0.7);
      for (const f of flowers) {
        const x = ((f.x - camX) % 400 + 400) % 400 - 10;
        smallFlower(x, f.y, f.c ? hex('#ffa040') : hex('#8fd0f0'), hex('#fff0c0'), 0.7);
      }
      // rusa betina di belakang, rusa jantan membawa princess
      const wk = lt * 2.6;
      drawDeer(-6, deerOY(gY - 3, 1.15), 1.15, { walk: wk + 1.7, antlers: false }, { amb: 0.85, lgt: 0.6 });
      const dOX = 62, dOY = deerOY(gY, 1.45), bob = Math.round(Math.abs(Math.sin(wk)) * 1);
      drawDeer(dOX, dOY, 1.45, { walk: wk }, { amb: 0.85, lgt: 0.6 });
      gem = drawPrincess(dOX + 11, dOY - 12 + bob, 1, { sit: true, arm: 0.15 }, { amb: 0.88, lgt: 0.45 }).gem;
      const bfs = [0, 1, 2].map(i => [96 + Math.sin(t * 0.7 + i * 2) * 50, 30 + Math.sin(t * 1.1 + i) * 14]);
      for (const f of fronds) {
        const x = ((f.x - camX * 1.3) % 900 + 900) % 900 - 40;
        if (x > -30 && x < W + 30) leaf(x, H + 2, f.len, f.a + Math.sin(t + f.ph) * 0.05, f.w, night ? COL.leafDeep : COL.leafMid, 0.55);
      }
      if (night) {
        lights.push({ x: gem[0], y: gem[1], r: 6, i: 0.25 + beat * 0.7, c: hex('#ff8ac8') });
        const fpos = ff.map(f => fireflyPos(f, lt));
        fpos.forEach(([x, y]) => lights.push({ x, y, r: 7, i: 0.25 + sm.treble * 0.8, c: COL.firefly }));
        bfs.forEach(([x, y]) => lights.push({ x, y, r: 9, i: 0.4 + sm.bass * 0.6, c: COL.glow }));
        lightPass(0);
        fpos.forEach(([x, y], i) => drawFirefly(x, y, (0.5 + 0.5 * Math.sin(t * 2 + i)) * (0.6 + sm.treble * 1.2)));
      }
      bfs.forEach(([x, y], i) => drawButterfly(x, y, Math.floor(t * 8 + i), night ? 1.1 : 1, false, !night));
      drawSparkles();
    },
    onBeat() { spawnSparkles(gem[0], gem[1], 3); },
  };
}
export const S_RIDE: Scene = makeRide(false), S_RIDE_NIGHT: Scene = makeRide(true);
