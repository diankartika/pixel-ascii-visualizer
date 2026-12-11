// =====================================================================
//  SPRITEBUF: MESIN SPRITE PARAMETRIK
//  Karakter digambar dari bentuk geometris dalam "koordinat desain", lalu dirender
//  di skala apa pun (0.6, 1, 2...) dengan ukuran pixel tetap sama.
//  Skala besar = lebih banyak detail, bukan pixel yang diperbesar.
// =====================================================================
import { H, put } from '../core/canvas.ts';
import { clamp, hash, lerp } from '../core/math.ts';
import { COL } from '../core/palette.ts';
import { ramp3 } from '../core/shapes.ts';
import type { RGB, Ramp } from '../types.ts';

/** Nilai terang 0..1 untuk sebuah bentuk: angka tetap, atau fungsi per pixel */
export type Val = number | ((u: number, v: number, a: number, b: number) => number);
/** Material bernomor -> ramp warna (terang, dasar, gelap, outline) */
export type Ramps = Record<number, Ramp>;
/** Material bernomor -> satu warna tetap (mata, permata, dll.) */
export interface Flats { [m: number]: RGB; outline?: RGB }
export interface DrawOpts {
  /** cerminkan horizontal (menghadap kiri) */
  flip?: boolean;
  amb?: number;
  lgt?: number;
  /** 0..1, untuk efek muncul perlahan */
  alpha?: number;
  clipY?: number;
}

export class SpriteBuf {
  /** skala: 1 = ukuran desain, 2 = close-up (dua kali lebih detail) */
  s: number;
  w: number; h: number;
  /** material tiap pixel (0 = kosong) */
  m: Int8Array;
  /** nilai terang tiap pixel (0..1) */
  v: Float32Array;
  /** posisi moncong (khusus rusa), koordinat desain */
  muzzle: number[] = [0, 0];

  constructor(uw: number, vh: number, s: number) {
    this.s = s;
    this.w = Math.ceil(uw * s); this.h = Math.ceil(vh * s);
    this.m = new Int8Array(this.w * this.h);
    this.v = new Float32Array(this.w * this.h);
  }
  set(X: number, Y: number, m: number, v: number): void {
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return;
    const i = Y * this.w + X; this.m[i] = m; this.v[i] = v;
  }
  toPx(u: number): number { return (u + 0.5) * this.s - 0.5; }
  // Panggil fn untuk setiap pixel target di dalam kotak koordinat desain
  area(u0: number, v0: number, u1: number, v1: number, fn: (u: number, v: number, X: number, Y: number) => void): void {
    const s = this.s;
    const X0 = Math.max(0, Math.floor(this.toPx(u0))), X1 = Math.min(this.w - 1, Math.ceil(this.toPx(u1)));
    const Y0 = Math.max(0, Math.floor(this.toPx(v0))), Y1 = Math.min(this.h - 1, Math.ceil(this.toPx(v1)));
    for (let Y = Y0; Y <= Y1; Y++)
      for (let X = X0; X <= X1; X++) fn((X + 0.5) / s - 0.5, (Y + 0.5) / s - 0.5, X, Y);
  }
  cell(u: number, v: number, m: number, val = 0): void {   // satu "pixel desain" (di skala 2 jadi 2x2)
    const s = this.s;
    const X0 = Math.round(this.toPx(u - 0.5) + 0.01), Y0 = Math.round(this.toPx(v - 0.5) + 0.01);
    const n = Math.max(1, Math.round(s));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.set(X0 + x, Y0 + y, m, val);
  }
  px(u: number, v: number, m: number, val = 0): void { this.set(Math.round(this.toPx(u - 0.5) + 0.01), Math.round(this.toPx(v - 0.5) + 0.01), m, val); }
  ellipse(cx: number, cy: number, rx: number, ry: number, m: number, vf: Val): void {
    this.area(cx - rx, cy - ry, cx + rx, cy + ry, (u, v, X, Y) => {
      const dx = (u - cx) / rx, dy = (v - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.set(X, Y, m, typeof vf === 'function' ? vf(u, v, dx, dy) : vf);
    });
  }
  /** garis tebal dari (ax,ay) ke (bx,by), tebal ra -> rb */
  capsule(ax: number, ay: number, bx: number, by: number, ra: number, rb: number, m: number, vf: Val): void {
    const r = Math.max(ra, rb) + 1, s = this.s;
    this.area(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, (u, v, X, Y) => {
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      const tt = clamp(((u - ax) * dx + (v - ay) * dy) / L);
      const px = ax + dx * tt - u, py = ay + dy * tt - v;
      const rr = Math.max(0.55 / s, ra + (rb - ra) * tt);
      if (px * px + py * py <= rr * rr) this.set(X, Y, m, typeof vf === 'function' ? vf(u, v, tt, 0) : vf);
    });
  }
  poly(pts: number[][], ra: number, rb: number, m: number, vf: Val): void {
    for (let i = 0; i < pts.length - 1; i++) {
      const k0 = i / (pts.length - 1), k1 = (i + 1) / (pts.length - 1);
      this.capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], lerp(ra, rb, k0), lerp(ra, rb, k1), m, vf);
    }
  }
  // Tempel ke layar + outline otomatis (warna outline mengikuti material tetangga)
  draw(ox: number, oy: number, ramps: Ramps, flats: Flats, { flip = false, amb = 0.88, lgt = 0.35, alpha = 1, clipY = H }: DrawOpts = {}): void {
    ox = Math.round(ox); oy = Math.round(oy);
    for (let Y = 0; Y < this.h; Y++) {
      if (oy + Y >= clipY) break;
      for (let X = 0; X < this.w; X++) {
        const i = Y * this.w + X, m = this.m[i];
        const wx = ox + (flip ? this.w - 1 - X : X), wy = oy + Y;
        if (alpha < 1 && hash(X, Y, 77) > alpha) continue;
        if (m) {
          const c = flats[m] || ramp3(ramps[m], this.v[i], wx, wy);
          put(wx, wy, c, amb, lgt);
          continue;
        }
        let nm = 0;
        if (X > 0 && this.m[i - 1]) nm = this.m[i - 1];
        else if (X < this.w - 1 && this.m[i + 1]) nm = this.m[i + 1];
        else if (Y > 0 && this.m[i - this.w]) nm = this.m[i - this.w];
        else if (Y < this.h - 1 && this.m[i + this.w]) nm = this.m[i + this.w];
        if (nm) put(wx, wy, ramps[nm] ? ramps[nm][3] : (flats.outline || COL.outline), amb, lgt);
      }
    }
  }
  // koordinat desain -> koordinat layar
  world(ox: number, oy: number, u: number, v: number, flip = false): [number, number] {
    const X = this.toPx(u), Y = this.toPx(v);
    return [Math.round(ox) + (flip ? this.w - 1 - X : X), Math.round(oy) + Y];
  }
}
