// =====================================================================
//  ADEGAN · 9. Close-up kotak musik  / 14. penutup (perlahan malam, lalu gelap)
//  Objek adegan: { draw(lt), onBeat() }. lt = detik sejak adegan ini mulai.
//  Posisi dihitung dari lt, jadi lagu bisa di-seek ke mana saja.
// =====================================================================
import type { Scene } from '../types.ts';
import { H, W, addLight, dt, put, t } from '../core/canvas.ts';
import { lightPass, lights } from '../core/lighting.ts';
import { bay, hash, hex, lerp, rng, smooth } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { drawFirefly, drawSparkles, fireflyPos, makeFireflies, notes, simulate } from '../core/particles.ts';
import { fillEllipse, smallFlower } from '../core/shapes.ts';
import { sm } from '../audio/analysis.ts';
import { drawButterfly } from '../characters/butterfly.ts';
import { drawNote } from '../characters/note.ts';

export const S_MBOX: Scene = (() => {
  const R = rng(909);
  const tufts = Array.from({ length: 70 }, () => ({ x: R() * 192, y: R() * 108 }));
  const clovers = Array.from({ length: 16 }, () => ({ x: R() * 192, y: R() * 108 }));
  const flowers = Array.from({ length: 8 }, () => ({ x: R() * 192, y: R() * 108, c: R() < 0.5 }));
  const ff = makeFireflies(30, 99, 0, 0, 192, 108);
  const O = [100, 30], I = 52, J = 36, K = 8;
  /** proyeksi isometrik: i = panjang, j = lebar, k = tinggi kotak */
  const iso = (i: number, j: number, k: number): [number, number] => [O[0] + (i - j), O[1] + (i + j) * 0.5 - k];
  const G = ['#a8d85a', '#8cc84a', '#74b03e'].map(hex);
  const NOTE_COL = ['#ffffff', '#ffe68a', '#ffc0e0'].map(hex);
  let recC = iso(22, 18, K);
  return {
    /** night: 0 = siang, 1 = malam penuh */
    draw(lt: number, night = 0) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const n = hash(x >> 1, y >> 1, 1);
        put(x, y, n < 0.25 ? G[2] : n > 0.85 ? G[0] : G[1], 0.7);
      }
      for (const tf of tufts) { const sw = Math.round(Math.sin(t * 1.2 + tf.x) * 0.6 + sm.bass * 0.8);
        put(tf.x + sw, tf.y - 2, hex('#5a9e34'), 0.7); put(tf.x - 1, tf.y - 1, hex('#5a9e34'), 0.7); put(tf.x + 1 + sw, tf.y - 1, hex('#5a9e34'), 0.7); put(tf.x, tf.y, hex('#5a9e34'), 0.7); }
      for (const c of clovers) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) { put(c.x + dx * 2, c.y + dy * 2, hex('#4f9a32'), 0.7); put(c.x + dx * 2 + 1, c.y + dy * 2, hex('#6fb840'), 0.7); }
      for (const f of flowers) smallFlower(f.x, f.y, f.c ? hex('#ffffff') : hex('#c8b4f0'), hex('#f2d050'), 0.7);
      // kolam cahaya di bawah pemutar (berdenyut dengan bass)
      const pool = 0.12 + sm.bass * 0.3;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - 96) / 80, (y - 58) / 46);
        if (d < 1) addLight(x, y, [70, 70, 30], (1 - d) * pool);
      }
      fillEllipse(96, 76, 52, 14, (x, y, dx, dy, d) => d < 1 - bay(x, y) * 0.5 ? hex('#5e9a34') : null, 0.7);
      // tutup transparan (berdiri di belakang)
      const lid = (i: number, s: number): [number, number] => iso(i, -s * 0.25, K + s * 0.97);
      for (let i = 0; i <= I; i += 0.5) for (let s = 0; s <= J; s += 0.5) {
        const [x, y] = lid(i, s), edge = i < 1 || i > I - 1 || s > J - 1;
        if (edge) put(x, y, hex('#f2fff0'), 0.9); else addLight(x, y, [40, 50, 40], 0.35);
      }
      // badan kotak: sisi kanan, sisi depan, atas
      for (let j = 0; j <= J; j += 0.5) for (let k = 0; k <= K; k += 0.5) { const [x, y] = iso(I, j, k); put(x, y, k > K - 1 ? hex('#c27a44') : hex('#9a5a30'), 0.75); }
      for (let i = 0; i <= I; i += 0.5) for (let k = 0; k <= K; k += 0.5) {
        const [x, y] = iso(i, J, k);
        put(x, y, (k > 2.5 && k < 4 && i > 30 && i < 46) ? hex('#5a2e18') : (k > K - 1 ? hex('#e0a060') : hex('#b8743e')), 0.75);
      }
      const rot = t * (1.5 + sm.energy * 4);
      for (let i = 0; i <= I; i += 0.5) for (let j = 0; j <= J; j += 0.5) {
        const [x, y] = iso(i, j, K);
        const di = i - 22, dj = j - 18, d = Math.hypot(di, dj);
        let c;
        if (d < 14) {
          const ang = Math.atan2(dj, di), sheen = Math.cos(ang * 2 - rot);
          if (d < 0.9) c = hex('#d8d8d8');
          else if (d < 4.2) c = hex('#e04a4a');
          else c = sheen > 0.85 ? hex('#6a6a7a') : (Math.floor(d) % 3 === 0 ? hex('#3a3a48') : hex('#24242e'));
        } else if (Math.hypot(i - 46, j - 26) < 2 || Math.hypot(i - 46, j - 31) < 2) c = hex('#3a2a20');
        else if (i < 1 || j < 1) c = hex('#f0b070');
        else c = hash(Math.floor(i), Math.floor(j / 3), 4) < 0.15 ? hex('#c8844e') : hex('#d9935a');
        put(x, y, c, 0.75);
      }
      // lengan jarum
      const ab = iso(45, 6, K + 1), ae = iso(33, 13, K + 1.5);
      fillEllipse(ab[0], ab[1], 2.5, 1.5, () => hex('#9a9aa8'), 0.8);
      for (let k = 0; k <= 1; k += 0.05) put(lerp(ab[0], ae[0], k), lerp(ab[1], ae[1], k), hex('#e8e8f0'), 0.8);
      put(ae[0], ae[1], hex('#8a8a98'), 0.8); put(ae[0] - 1, ae[1], hex('#8a8a98'), 0.8);
      recC = iso(22, 18, K);
      // kupu-kupu bercahaya hinggap di tutup
      const k2 = smooth(6, 11, lt), lt0 = lid(40, J);
      const bx = lerp(-10, lt0[0], k2), by = lerp(20, lt0[1] - 3, k2) - Math.sin(k2 * Math.PI) * 14;

      if (night > 0) {
        lights.push({ x: recC[0], y: recC[1], r: 22, i: 0.5 + sm.bass * 0.9, c: hex('#ffe0a0') });
        lights.push({ x: bx, y: by, r: 12, i: 0.6 + sm.bass * 0.5, c: COL.glow });
        for (const n of notes) lights.push({ x: n.x, y: n.y, r: 6, i: 0.3, c: hex('#fff0c0') });
        lightPass(1 - night);
      }
      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i];
        if (simulate) { n.y -= dt * 9; n.x += Math.sin(n.age * 2 + n.ph) * dt * 6; n.age += dt; }
        if (n.age > 3.5) { notes.splice(i, 1); continue; }
        drawNote(n.x, n.y, n.col, 1.2 - n.age / 3.5);
      }
      if (night > 0.3) ff.forEach((f, i) => { const [x, y] = fireflyPos(f, lt); drawFirefly(x, y, (0.5 + 0.5 * Math.sin(t * 2 + i)) * (night + sm.treble)); });
      drawButterfly(bx, by, Math.floor(t * (k2 > 0.98 ? 3 : 9)), 1.05);
      drawSparkles();
      if (simulate && Math.random() < dt / 1.6) this.onBeat?.();
    },
    onBeat() {
      notes.push({ x: recC[0] - 3 + (Math.random() - 0.5) * 16, y: recC[1] - 10, age: 0, ph: Math.random() * 6, col: NOTE_COL[Math.floor(Math.random() * 3)] });
    },
  };
})();
