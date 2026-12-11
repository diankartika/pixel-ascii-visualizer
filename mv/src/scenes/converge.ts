// =====================================================================
//  ADEGAN · 12. Transisi: kunang-kunang berkumpul jadi cahaya
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { addLight } from '../core/canvas.ts';
import { darken, whiten } from '../core/effects.ts';
import { lerp, rng, smooth } from '../core/math.ts';
import { drawFirefly } from '../core/particles.ts';
import { sm } from '../audio/analysis.ts';
import { S_RIDE_NIGHT } from './07-ride.ts';

export const S_CONVERGE: Scene = (() => {
  const R = rng(1212);
  const pts = Array.from({ length: 48 }, () => ({ x: R() * 192, y: R() * 108, a: R() * 6.28 }));
  return {
    draw(lt: number) {
      S_RIDE_NIGHT.draw(21 + lt);
      darken(0.3 + smooth(0, 3, lt) * 0.5);
      const p = smooth(0, 4.5, lt);
      for (const q of pts) {
        const rr = (1 - p) * 30;
        const x = lerp(q.x, 96 + Math.cos(q.a + lt * 3) * rr, p), y = lerp(q.y, 54 + Math.sin(q.a + lt * 3) * rr * 0.6, p);
        drawFirefly(x, y, 0.95);
      }
      const orb = smooth(2, 5, lt) * 16 * (1 + sm.bass * 0.3);
      for (let y = Math.floor(54 - orb * 1.5); y <= 54 + orb * 1.5; y++) for (let x = Math.floor(96 - orb * 1.5); x <= 96 + orb * 1.5; x++) {
        const d = Math.hypot(x - 96, y - 54) / Math.max(1, orb);
        if (d < 1.5) addLight(x, y, [255, 230, 150], (1.5 - d) * 0.6);
      }
      whiten(smooth(4, 6, lt));
    },
  };
})();
