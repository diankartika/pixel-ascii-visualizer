// =====================================================================
//  ADEGAN · 3. Jalan keluar hutan, bertemu rusa (gelap -> terang)
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { RGB, Scene } from '../types.ts';
import { H, W, addLight, put, t } from '../core/canvas.ts';
import { lightPass, lights } from '../core/lighting.ts';
import { hash, hex, mixc, rng, scalec, smooth } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { drawSparkles, spawnSparkles } from '../core/particles.ts';
import { blade, leaf, vgrad } from '../core/shapes.ts';
import { sm } from '../audio/analysis.ts';
import { drawButterfly } from '../characters/butterfly.ts';
import { deerOY, drawDeer } from '../characters/deer.ts';
import { drawPrincess, princessOY } from '../characters/princess.ts';

export const S_WALK: Scene = (() => {
  const R = rng(303);
  const far = Array.from({ length: 14 }, () => ({ x: R() * 300, w: 4 + R() * 4 }));
  const mid = Array.from({ length: 9 }, () => ({ x: R() * 420, w: 8 + R() * 6 }));
  const near = Array.from({ length: 4 }, (_, i) => ({ x: 150 + i * 260 + R() * 80, w: 16 + R() * 8 }));
  const bush = Array.from({ length: 46 }, () => ({ x: R() * 800, len: 6 + R() * 9, a: -Math.PI / 2 + (R() - 0.5) * 1.6, w: 2 + R() * 1.5, ph: R() * 6 }));
  const grassB = Array.from({ length: 140 }, () => ({ x: R() * 600, h: 2 + R() * 5, ph: R() * 6 }));
  const NIGHT = { sky: ['#07120d', '#0b1a13', '#0f2318'].map(hex), far: hex('#10221c'), mid: hex('#0c1813'), rim: hex('#1a3a2e'), near: hex('#060d09'), ground: hex('#10261a') };
  const DAY = { sky: ['#f6e8bc', '#d6dfa2', '#a6c882'].map(hex), far: hex('#c2cb9e'), mid: hex('#86966a'), rim: hex('#d8d49a'), near: hex('#3a3824'), ground: hex('#6aa83a') };
  /** barisan batang pohon; par = kecepatan parallax (0.3 jauh .. 1 dekat) */
  function trunks(list: { x: number; w: number }[], par: number, camX: number, col: RGB, rim: RGB | null, y1: number, wrap: number): void {
    for (const tr of list) {
      const x = ((tr.x - camX * par) % wrap + wrap) % wrap - 40;
      for (let y = 0; y < y1; y++) {
        const fl = y > y1 - 14 ? (y - (y1 - 14)) * 0.4 : 0;
        const x0 = Math.round(x - tr.w / 2 - fl), x1 = Math.round(x + tr.w / 2 + fl);
        for (let xx = x0; xx <= x1; xx++) {
          let c = col;
          if (hash(xx + Math.round(camX * par), y >> 2, 4) < 0.16) c = scalec(col, 0.82);
          if (rim && xx === x1) c = rim;
          put(xx, y, c, 0.75);
        }
      }
    }
  }
  let bf = [0, 0];
  return {
    draw(lt: number) {
      const camX = lt * 14, L = smooth(3, 15, lt), gY = 98;
      vgrad(0, 92, NIGHT.sky.map((c, i) => mixc(c, DAY.sky[i], L)), 0.8);
      trunks(far, 0.3, camX, mixc(NIGHT.far, DAY.far, L), null, 92, 300);
      const rs = (0.08 + sm.mid * 0.4) * (0.3 + L);
      for (let y = 0; y < 92; y++) for (let x = 0; x < W; x++) {
        const r = Math.sin((x * 0.9 + y * 0.5) * 0.06 - t * 0.04 + camX * 0.003);
        if (r > 0.75) addLight(x, y, [120, 110, 60], Math.pow(r, 8) * rs * (1 - y / 92));
      }
      trunks(mid, 0.6, camX, mixc(NIGHT.mid, DAY.mid, L), mixc(NIGHT.rim, DAY.rim, L), 94, 420);
      const g = mixc(NIGHT.ground, DAY.ground, L), g2 = scalec(g, 0.82);
      for (let y = 90; y < H; y++) for (let x = 0; x < W; x++) put(x, y, hash(x + Math.round(camX), y, 2) < 0.3 ? g2 : g, 0.7);
      if (L > 0.2) for (let y = 92; y < H; y++) for (let x = 0; x < W; x++) {
        const n = Math.sin((x + camX) * 0.07 + Math.sin(y * 0.3) * 2) + Math.sin((x + camX) * 0.031 + t * 0.2);
        if (n > 1.1) addLight(x, y, [90, 90, 30], (n - 1.1) * L * 0.7);
      }
      const bramp = COL.leafNight.map((c, i) => mixc(c, COL.leafMid[i], L));
      for (const b of bush) {
        const x = ((b.x - camX * 0.9) % 800 + 800) % 800 - 40;
        if (x > -20 && x < W + 20) leaf(x, 94, b.len, b.a + Math.sin(t * 0.8 + b.ph) * 0.06, b.w, bramp, 0.65);
      }
      // rusa: berjalan lebih lambat dari kamera, jadi muncul dari kanan
      const stagX = 280 + lt * 5 - camX, doeX = 335 + lt * 5 - camX;
      if (doeX < W + 10) drawDeer(doeX, deerOY(gY, 1.15), 1.15, { walk: lt * 2.6 + 1, antlers: false }, { amb: 0.8, lgt: 0.6 });
      if (stagX < W + 10) drawDeer(stagX, deerOY(gY, 1.3), 1.3, { walk: lt * 2.6 }, { amb: 0.8, lgt: 0.6 });
      const bob = Math.round(Math.abs(Math.sin(lt * 8)) * 1);
      drawPrincess(50, princessOY(gY, 1) - bob, 1, { walk: lt * 8 }, { amb: 0.85, lgt: 0.5 });
      bf = [68 + Math.sin(t * 1.5) * 9, 40 + Math.sin(t * 2.3) * 4];
      const framp = COL.leafDeep.map((c, i) => mixc(c, COL.leafNight[i], L));
      for (const n of near) {
        const x = ((n.x - camX * 1.3) % 1100 + 1100) % 1100 - 60;
        if (x > -40 && x < W + 40) for (let k = 0; k < 5; k++)
          leaf(x + k * 4, H + 2, 14 + k * 3, -Math.PI / 2 + (k - 2) * 0.35 + Math.sin(t + k) * 0.05, 3.5, framp, 0.55);
      }
      const gr = mixc(COL.leafNight[0], COL.leafBright[1], L), gr2 = mixc(COL.leafNight[1], COL.leafMid[1], L);
      for (const b of grassB) {
        const x = ((b.x - camX * 1.1) % 600 + 600) % 600 - 20;
        if (x > -2 && x < W + 2) blade(x, H - 1, b.h, Math.sin(t * 1.2 + b.ph) * 1.2 + sm.bass, gr2, gr, 0.6);
      }
      lights.push({ x: bf[0], y: bf[1], r: 14, i: (0.6 + sm.bass * 0.8) * (1 - L * 0.6), c: COL.glow });
      lightPass(L);
      drawButterfly(bf[0], bf[1], Math.floor(t * 9), 1.05);
      drawSparkles();
    },
    onBeat() { spawnSparkles(bf[0], bf[1], 3); },
  };
})();
