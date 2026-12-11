// =====================================================================
//  ADEGAN · 2. Close-up princess menemukan kupu-kupu
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { addLight, t } from '../core/canvas.ts';
import { lightPass, lights } from '../core/lighting.ts';
import { hex, lerp, rng, smooth } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { drawFirefly, drawSparkles, fireflyPos, makeFireflies, spawnSparkles } from '../core/particles.ts';
import { leaf, vgrad } from '../core/shapes.ts';
import { beat, sm } from '../audio/analysis.ts';
import { drawButterfly } from '../characters/butterfly.ts';
import { drawPrincess } from '../characters/princess.ts';

export const S_CLOSE: Scene = (() => {
  const R = rng(202);
  const bokeh = Array.from({ length: 18 }, () => ({ x: R() * 192, y: R() * 108, r: 3 + R() * 8, band: Math.floor(R() * 32), ph: R() * 6 }));
  const backL = Array.from({ length: 12 }, (_, i) => ({ x: i < 6 ? R() * 44 : 150 + R() * 42, y: 58 + R() * 52, len: 18 + R() * 14,
    a: i < 6 ? -Math.PI / 2 - 0.3 - R() * 0.6 : -Math.PI / 2 + 0.3 + R() * 0.6, w: 4 + R() * 3, ph: R() * 6 }));
  const frontL = Array.from({ length: 8 }, (_, i) => ({ x: i < 4 ? R() * 30 : 164 + R() * 28, y: 110 + R() * 6, len: 26 + R() * 16,
    a: i < 4 ? -Math.PI / 2 - 0.15 - R() * 0.6 : -Math.PI / 2 + 0.15 + R() * 0.6, w: 5 + R() * 3, ph: R() * 6 }));
  const flyers = Array.from({ length: 5 }, (_, i) => ({ hx: [22, 40, 160, 176, 150][i], hy: [20, 62, 18, 58, 88][i],
    rx: 8 + R() * 12, ry: 5 + R() * 8, sp: 0.5 + R() * 0.7, ph: R() * 6.28, band: 6 + Math.floor(R() * 20) }));
  const motes = makeFireflies(16, 9, 0, 0, 192, 108);
  let hand = [90, 50];
  return {
    draw(lt: number) {
      vgrad(0, 108, ['#06100b', '#0a1810', '#0d1f14'].map(hex), 0.85);
      for (const b of bokeh) {
        const x = b.x + Math.sin(t * 0.2 + b.ph) * 4, y = b.y + Math.cos(t * 0.15 + b.ph) * 3, a = 0.05 + sm.bands[b.band] * 0.22;
        for (let yy = Math.floor(y - b.r); yy <= y + b.r; yy++) for (let xx = Math.floor(x - b.r); xx <= x + b.r; xx++) {
          const d = Math.hypot(xx - x, yy - y) / b.r;
          if (d <= 1) addLight(xx, yy, [110, 140, 80], a * (d > 0.8 ? 1.5 : 1));
        }
      }
      for (const L of backL) leaf(L.x, L.y, L.len, L.a + Math.sin(t * 0.7 + L.ph) * 0.04, L.w, COL.leafDeep, 0.6);
      const arm = smooth(2, 8, lt);
      const pr = drawPrincess(74, 4, 2, { arm });
      hand = pr.hand;
      for (const L of frontL) leaf(L.x, L.y, L.len, L.a + Math.sin(t * 0.8 + L.ph) * 0.05 + sm.bass * 0.05, L.w, COL.leafNight, 0.55);

      // kupu-kupu utama terbang dari kiri atas lalu hinggap di tangan
      const k = smooth(3, 10, lt);
      const bx = lerp(24 + Math.sin(t * 1.3) * 10, hand[0] + 1, k);
      const by = lerp(18 + Math.sin(t * 0.9) * 6, hand[1] - 5, k) - Math.sin(k * Math.PI) * 10;
      lights.push({ x: bx, y: by, r: 18, i: 0.8 + sm.bass * 1.1 + beat * 0.4, c: COL.glow });
      lights.push({ x: pr.gem[0], y: pr.gem[1], r: 7, i: 0.2 + beat * 0.7, c: hex('#ff8ac8') });
      const fl = flyers.map(f => {
        const x = f.hx + Math.sin(t * 0.4 * f.sp + f.ph) * f.rx, y = f.hy + Math.sin(t * 0.55 * f.sp + f.ph * 1.3) * f.ry, e = sm.bands[f.band];
        lights.push({ x, y, r: 10, i: 0.3 + e * 0.9, c: COL.glow });
        return { x, y, e, f };
      });
      lightPass(0);
      for (const o of fl) drawButterfly(o.x, o.y, Math.floor(t * (5 + o.e * 14) + o.f.ph * 3), 0.85 + o.e * 0.4, true);
      drawButterfly(bx, by, Math.floor(t * (k > 0.98 ? 3 + sm.bass * 6 : 10)), 1.1 + sm.bass * 0.3, true);
      for (const f of motes) { const [x, y] = fireflyPos(f, t); drawFirefly(x, y, (0.5 + 0.5 * Math.sin(t * 2 + f.ph)) * (0.4 + sm.treble * 1.3)); }
      drawSparkles();
    },
    onBeat() { spawnSparkles(hand[0], hand[1] - 6, 5); },
  };
})();
