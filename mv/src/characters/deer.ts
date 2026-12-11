// =====================================================================
//  RUSA
//  Desain 48 x 46 unit, menghadap kanan, kuku di v = 43.
//  Opsi: { walk: fase, drink: 0..1, antlers: true/false }.
//
//  ✏️  Warna bulu & tanduk: DEER_RAMPS. Bentuk tanduk: bagian "tanduk bercabang".
// =====================================================================
import { hash, hex, lerp } from '../core/math.ts';
import { SpriteBuf } from './sprite.ts';
import type { DrawOpts, Flats, Ramps } from './sprite.ts';

export interface DeerOpts {
  /** fase langkah (radian). Isi agar rusa berjalan */
  walk?: number;
  /** 0 = kepala tegak, 1 = menunduk minum */
  drink?: number;
  /** tanduk (default true); false untuk rusa betina */
  antlers?: boolean;
}
export interface DeerPoints {
  muzzle: [number, number];
  back: [number, number];
  w: number; h: number;
}

export const DEER_RAMPS: Ramps = {
  1: ['#eab47a', '#c07a42', '#8a4c26', '#3a1c0c'].map(hex),   // bulu
  5: ['#eedcb4', '#c4a072', '#86643e', '#3a2614'].map(hex),   // tanduk
};
export const DEER_FLATS: Flats = { 2: hex('#f1d7b0'), 3: hex('#f8e8cc'), 4: hex('#2a140a'), 6: hex('#fbf3e6'), outline: hex('#3a1c0c') };

// o: { walk: fase | undefined, drink: 0..1, antlers: bool }
export function buildDeer(s: number, o: DeerOpts = {}): SpriteBuf {
  const b = new SpriteBuf(48, 46, s);
  const ph = o.walk, drink = o.drink || 0, ant = o.antlers !== false;

  function leg(hx: number, hy: number, off: number, far: boolean): void {
    let sw = 0, lift = 0;
    if (ph != null) { sw = Math.sin(ph + off) * 0.42; lift = Math.max(0, Math.cos(ph + off)) * 0.7; }
    const kx = hx + Math.sin(sw) * 7, ky = hy + Math.cos(sw) * 7;
    const a2 = sw * 0.5 - lift;
    const fx = kx + Math.sin(a2) * 8, fy = ky + Math.cos(a2) * 8 - lift * 1.5;
    const val = far ? 0.2 : 0.55;
    b.capsule(hx, hy, kx, ky, 1.6, 1.0, 1, val);
    b.capsule(kx, ky, fx, fy, 0.95, 0.7, 1, val - 0.05);
    b.ellipse(fx, fy + 0.3, 0.9, 0.7, 4, 0);
  }
  // kaki belakang (jauh) dulu
  leg(11, 27, Math.PI, true); leg(29, 27, 0, true);

  // badan: gabungan pantat + perut + dada; perut terang, bintik putih di punggung
  b.area(3, 14, 37, 30, (u, v, X, Y) => {
    const inB = ((u - 20) / 12.5) ** 2 + ((v - 22) / 6.2) ** 2 <= 1
      || ((u - 9.5) / 5.5) ** 2 + ((v - 21) / 6) ** 2 <= 1
      || ((u - 30) / 5) ** 2 + ((v - 22) / 6.2) ** 2 <= 1;
    if (!inB) return;
    let m = 1;
    const val = 0.8 - (v - 15) / 12 * 0.6;
    if (v > 25.2) m = 2;
    else if (v < 22.5 && v > 16.5 && u > 7 && u < 31 && hash(Math.floor(u * 0.7), Math.floor(v * 0.7), 11) < 0.13) m = 3;
    b.set(X, Y, m, val);
  });
  b.ellipse(4.5, 17.5, 1.5, 2.3, 6, 0);    // ekor

  // kaki depan (dekat)
  leg(11, 27, 0, false); leg(29, 27, Math.PI, false);

  // leher & kepala (menunduk saat minum)
  const nb = [31, 19], nt = [36 + 3 * drink, 9 + 21 * drink];
  b.capsule(nb[0], nb[1], nt[0], nt[1], 3.3, 2.4, 1, (u, v, tt) => 0.7 - tt * 0.1 - (u < lerp(nb[0], nt[0], tt) ? 0.25 : 0));
  const ang = 0.35 + drink * 1.15;
  const dir = [Math.cos(ang), Math.sin(ang)], up = [Math.sin(ang), -Math.cos(ang)];
  const hc = [nt[0] + dir[0] * 1.2 + up[0] * 0.6, nt[1] + dir[1] * 1.2 + up[1] * 0.6];
  type Pt = [number, number];
  /** titik relatif kepala: k = maju searah moncong, j = ke atas kepala */
  const at = (k: number, j: number): Pt => [hc[0] + dir[0] * k + up[0] * j, hc[1] + dir[1] * k + up[1] * j];
  const e0 = at(-1.2, 1.8), e1 = at(-3.4, 3.8);
  b.capsule(e0[0], e0[1], e1[0], e1[1], 1.05, 0.6, 1, 0.45);           // telinga
  const sn = at(4.2, 0);
  b.capsule(hc[0], hc[1], sn[0], sn[1], 2.6, 1.4, 1, (u, v, tt) => 0.78 - tt * 0.15);
  const nose = at(5.3, 0), eye = at(0.4, 0.8);
  b.ellipse(nose[0], nose[1], 0.75, 0.75, 4, 0);
  b.ellipse(eye[0], eye[1], 0.55, 0.65, 4, 0);

  // tanduk bercabang (ikut miring saat menunduk)
  if (ant) {
    const base = at(-0.6, 2.0), rot = ang - 0.35;
    /** putar titik tanduk mengikuti kemiringan kepala */
    const R = ([dx, dy]: number[]): Pt => [base[0] + dx * Math.cos(rot) - dy * Math.sin(rot), base[1] + dx * Math.sin(rot) + dy * Math.cos(rot)];
    const tine = (p: number[], q: number[], ra: number, rb: number, val: number): void => {
      const [ax, ay] = R(p), [bx, by] = R(q);
      b.capsule(ax, ay, bx, by, ra, rb, 5, val);
    };
    const beam = [[0, 0], [-1, -4], [-3, -8], [-2, -11.5]].map(R);
    b.poly(beam, 0.7, 0.5, 5, 0.6);                       // batang utama
    tine([-1, -4], [2.2, -7], 0.55, 0.5, 0.7);             // cabang-cabang
    tine([-3, -8], [0.2, -11], 0.55, 0.5, 0.7);
    tine([-3, -8], [-6.2, -10], 0.55, 0.5, 0.5);
    tine([-0.5, -1.8], [1.8, -3.2], 0.5, 0.45, 0.75);
  }
  b.muzzle = nose;
  return b;
}
/** Gambar rusa dengan pojok kiri-atas di (ox, oy), skala s */
export function drawDeer(ox: number, oy: number, s: number, o: DeerOpts = {}, opt: DrawOpts = {}): DeerPoints {
  const b = buildDeer(s, o);
  b.draw(ox, oy, DEER_RAMPS, DEER_FLATS, opt);
  return { muzzle: b.world(ox, oy, b.muzzle[0], b.muzzle[1], opt.flip), back: b.world(ox, oy, 20, 16, opt.flip), w: b.w, h: b.h };
}


/** posisi y agar kuku rusa menapak di tanah gY */
export const deerOY = (gY: number, s: number): number => gY - ((43.5) * s - 0.5);         // posisi y agar kuku rusa di tanah gY
