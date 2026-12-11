// =====================================================================
//  PRINCESS
//  Desain 36 x 58 unit. Pose: { arm: 0..1, walk: fase, sit: true }.
//
//  ✏️  Warna rambut/kulit/gaun/pita/tiara: PR_RAMPS (1..5).
//  ✏️  Bentuk tubuh & pakaian: bagian bernomor di buildPrincess().
// =====================================================================
import { t } from '../core/canvas.ts';
import { hash, hex, lerp } from '../core/math.ts';
import { sm } from '../audio/analysis.ts';
import { SpriteBuf } from './sprite.ts';
import type { DrawOpts, Flats, Ramps } from './sprite.ts';

export interface Pose {
  /** 0 = tangan kiri turun, 1 = terangkat menyambut kupu-kupu */
  arm?: number;
  /** fase langkah (radian). Isi agar princess berjalan */
  walk?: number;
  /** duduk (di punggung rusa) */
  sit?: boolean;
  /** tiupan angin ekstra di rambut */
  wind?: number;
}
export interface PrincessPoints {
  /** posisi telapak tangan kiri di layar */
  hand: [number, number];
  /** posisi permata tiara di layar */
  gem: [number, number];
  w: number; h: number;
}

export const PR_RAMPS: Ramps = {
  1: ['#f8d585', '#dc9d48', '#a8652e', '#4e2618'].map(hex),   // rambut
  2: ['#ffe2c8', '#f4bf98', '#d48c6c', '#6e3628'].map(hex),   // kulit
  3: ['#fff0fb', '#f2c8e6', '#c993cf', '#552a5e'].map(hex),   // gaun
  4: ['#ff9ec4', '#e45c98', '#a83470', '#4e1030'].map(hex),   // pita
  5: ['#fff4a8', '#ffd34e', '#c8902a', '#5e3a10'].map(hex),   // tiara
};
export const PR_FLATS: Flats = { 6: hex('#ff5fa8'), 7: hex('#ffffff'), 8: hex('#ffd76a'), 9: hex('#3a1e2e'),
                   10: hex('#ff9aa8'), 11: hex('#c8566e'), 12: hex('#6a3a7a'), outline: hex('#3a1e2e') };
export const PR_CX = 18;

export function buildPrincess(s: number, pose: Pose = {}): SpriteBuf {
  const b = new SpriteBuf(36, 58, s), cx = PR_CX;
  const arm = pose.arm || 0, walk = pose.walk, sit = !!pose.sit;
  const fl = Math.floor;

  // 1. Rambut belakang (berayun)
  b.area(0, 6, 36, 47, (u, v, X, Y) => {
    const lower = Math.max(0, (v - 16) / 30);
    const sway = Math.sin(t * 1.3 - v * 0.18) * lower * 1.8 + sm.bass * lower * 1.2 + (pose.wind || 0) * lower;
    const hw = v < 16 ? 8.4 * Math.sqrt(Math.max(0, 1 - ((16 - v) / 9) ** 2))
             : v < 37 ? 8.6 + (v - 16) * 0.05 : 9.6 * (1 - (v - 37) / 10);
    const du = u - (cx + sway);
    if (Math.abs(du) > hw) return;
    if (v > 41 && hash(fl(u + 0.5), fl(v + 0.5), 5) < (v - 41) / 6) return;
    let val = 0.62 - du / hw * 0.4;
    if (((fl(u + 0.5 - sway)) % 3 + 3) % 3 === 0) val -= 0.25;
    b.set(X, Y, 1, val);
  });

  // 2. Sepatu + rok
  if (!sit) {
    const sh = walk == null ? 0 : Math.sin(walk) * 1.5;
    b.ellipse(cx - 3 + sh, 56.3, 1.6, 0.9, 12, 0);
    b.ellipse(cx + 3 - sh, 56.3, 1.6, 0.9, 12, 0);
    const skSway = Math.sin(t * 1.1) * 0.9 + sm.bass * 0.6 + (walk == null ? 0 : Math.sin(walk) * 0.7);
    b.area(0, 28, 36, 57, (u, v, X, Y) => {
      const p = (v - 28) / 28, hw = 4.6 + Math.pow(Math.max(0, p), 0.75) * 12.5, sx = skSway * p;
      const uu = (u - (cx + sx)) / hw;
      if (Math.abs(uu) > 1) return;
      const hemY = 55 + Math.sin(u * 0.9 + t * 2) * 0.7;
      if (v > hemY + 0.5) return;
      let val = 0.62 - uu * 0.45 + Math.sin(uu * 9 + p * 1.5) * 0.22 * p;
      const tierY = 41 + Math.round(Math.abs(Math.sin(fl(u + 0.5) * 0.55)) * 2);
      if (Math.abs(v - tierY) < 0.5) val -= 0.45;
      else if (Math.abs(v - (tierY - 1)) < 0.5) val += 0.2;
      if (v >= hemY - 1.5) val = (fl(u + 0.5) % 3) ? 0.98 : 0.55;
      b.set(X, Y, 3, val);
    });
  } else {
    b.poly([[cx - 1, 42], [cx - 2, 49], [cx - 1, 51]], 0.9, 0.8, 2, 0.6);
    b.poly([[cx + 3, 42], [cx + 3, 48], [cx + 4, 50]], 0.9, 0.8, 2, 0.45);
    b.ellipse(cx - 0.5, 51.5, 1.5, 0.8, 12, 0); b.ellipse(cx + 4.5, 50.5, 1.5, 0.8, 12, 0);
    b.area(0, 28, 36, 47, (u, v, X, Y) => {
      const p = (v - 28) / 17, hw = 4.6 + Math.pow(Math.max(0, p), 0.7) * 10, uu = (u - cx) / hw;
      if (Math.abs(uu) > 1) return;
      const hemY = 44.5 + Math.sin(u * 0.9 + t * 2) * 0.6;
      if (v > hemY + 0.5) return;
      let val = 0.62 - uu * 0.45 + Math.sin(uu * 8) * 0.2 * p;
      if (v >= hemY - 1.5) val = (fl(u + 0.5) % 3) ? 0.98 : 0.55;
      b.set(X, Y, 3, val);
    });
  }

  // 3. Korset, garis leher, pita pinggang + simpul
  b.area(cx - 5, 20, cx + 5, 28, (u, v, X, Y) => {
    const hw = 4.4 - (v - 20) * 0.14, du = u - cx;
    if (Math.abs(du) <= hw + 0.01) b.set(X, Y, 3, 0.72 - du / hw * 0.35);
  });
  for (let x = cx - 2; x <= cx + 2; x++) b.cell(x, 20, 2, 0.6);
  for (let x = cx - 1; x <= cx + 1; x++) b.cell(x, 21, 2, 0.55);
  for (let y = 28; y <= 29; y++) for (let x = cx - 5; x <= cx + 5; x++) b.cell(x, y, 4, 0.62 - (x - cx) / 5 * 0.3);
  [[2, 27], [2, 28], [4, 27], [4, 28]].forEach(([dx, dy]) => b.cell(cx + dx, dy, 4, 0.9));
  b.cell(cx + 3, 28, 4, 0.3);
  if (!sit) for (let k = 0; k < 3; k++) { b.cell(cx + 3, 30 + k, 4, 0.5); b.cell(cx + 4 + (k > 1 ? 1 : 0), 31 + k, 4, 0.4); }

  // 4. Lengan (kiri bisa terangkat untuk menyambut kupu-kupu)
  const L0 = [[cx - 6, 23], [cx - 8, 27.5], [cx - 8, 31]], L1 = [[cx - 6, 23], [cx - 9, 27], [cx - 12, 25]];
  const LA = L0.map((p, i) => [lerp(p[0], L1[i][0], arm), lerp(p[1], L1[i][1], arm)]);
  b.poly(LA, 0.95, 0.85, 2, 0.7);
  if (arm > 0.6) b.ellipse(cx - 12.8, 24.4, 1.9, 0.8, 2, 0.85);
  else b.ellipse(LA[2][0], LA[2][1] + 0.6, 1, 1.1, 2, 0.65);
  b.poly([[cx + 6, 23], [cx + 7, 27], [cx + 7, 31]], 0.95, 0.85, 2, 0.4);
  b.ellipse(cx + 7, 31.6, 1, 1.1, 2, 0.4);

  // 5. Lengan baju puff
  for (const so of [-5, 5])
    b.ellipse(cx + so, 22, 2.9, 2.9, 3, (u, v, dx, dy) => {
      const d = dx * dx + dy * dy;
      return 0.9 - dx * 0.3 - dy * 0.35 - (so > 0 ? 0.2 : 0) - (d > 0.55 && dy > 0 ? 0.45 : 0);
    });

  // 6. Leher & kepala
  for (let y = 18; y <= 19; y++) for (let x = cx - 1; x <= cx + 1; x++) b.cell(x, y, 2, 0.35);
  b.ellipse(cx, 12.5, 5.75, 6.35, 2, (u, v, dx, dy) => 0.78 - dx * 0.3 - (dy > 0.6 ? 0.2 : 0));

  // 7. Rambut depan: poni + helai samping
  const fr = [1, 2, 2, 1, 0];
  b.area(cx - 8, 3, cx + 8, 22, (u, v, X, Y) => {
    const dx = (u - cx) / 6.9, dy = (v - 10) / 5.9, ax = Math.abs(fl(u + 0.5) - cx), cu = fl(u + 0.5);
    let on = dx * dx + dy * dy <= 1 && v < 8.5 + fr[(cu + 50) % 5] + 0.5;
    if (ax >= 5 && ax <= 7 && v >= 7.5 && v < 21.5 - (ax === 7 ? 4 : 0)) on = true;
    if (on) b.set(X, Y, 1, 0.78 - (u - cx) / 7 * 0.35 - (v > 15 ? 0.15 : 0) + (v < 6 ? 0.15 : 0));
  });

  // 8. Wajah: mata (berkedip), pipi, mulut. Di skala >= 2 mata dapat kilau.
  const blink = (t % 4.3) < 0.13;
  for (const ex of [-2, 2]) {
    if (!blink) b.cell(cx + ex, 13, 9);
    b.cell(cx + ex, 14, 9);
    if (s >= 1.8 && !blink) b.px(cx + ex, 13, 7);
  }
  b.cell(cx - 3, 15, 10); b.cell(cx + 3, 15, 10); b.cell(cx, 16, 11);

  // 9. Tiara + permata, bunga di rambut
  for (let x = cx - 3; x <= cx + 3; x++) b.cell(x, 5, 5, 0.7);
  b.cell(cx - 3, 4, 5, 0.9); b.cell(cx + 3, 4, 5, 0.9); b.cell(cx, 3, 5, 0.95); b.cell(cx, 4, 6);
  for (const [fx, fy] of [[cx - 6, 7], [cx + 7, 9], [cx - 7, 12]]) {
    b.cell(fx, fy, 8); b.cell(fx - 1, fy, 7); b.cell(fx + 1, fy, 7); b.cell(fx, fy - 1, 7); b.cell(fx, fy + 1, 7);
  }
  return b;
}
/** Gambar princess dengan pojok kiri-atas di (ox, oy), skala s */
export function drawPrincess(ox: number, oy: number, s: number, pose: Pose = {}, opt: DrawOpts = {}): PrincessPoints {
  const b = buildPrincess(s, pose);
  b.draw(ox, oy, PR_RAMPS, PR_FLATS, opt);
  return {
    hand: b.world(ox, oy, PR_CX - 12.8, 23.4, opt.flip),
    gem: b.world(ox, oy, PR_CX, 4, opt.flip),
    w: b.w, h: b.h,
  };
}


/** posisi y agar sepatu princess menapak di tanah gY */
export const princessOY = (gY: number, s: number): number => gY - ((57.5) * s - 0.5);     // posisi y agar sepatu princess di tanah gY
