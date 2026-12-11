// =====================================================================
//  KARAKTER
//  Princess & rusa dibangun dari bentuk geometris (elips, kapsul) dalam
//  "koordinat desain". Karena itu sprite bisa dirender di skala 0.6, 1, 2
//  dst. dengan UKURAN PIXEL TETAP SAMA: skala besar = lebih banyak detail,
//  bukan pixel yang diperbesar. Ini yang menjaga close-up tetap konsisten.
// =====================================================================

class SpriteBuf {
  constructor(uw, vh, s) {
    this.s = s;
    this.w = Math.ceil(uw * s); this.h = Math.ceil(vh * s);
    this.m = new Int8Array(this.w * this.h);
    this.v = new Float32Array(this.w * this.h);
  }
  set(X, Y, m, v) {
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return;
    const i = Y * this.w + X; this.m[i] = m; this.v[i] = v;
  }
  toPx(u) { return (u + 0.5) * this.s - 0.5; }
  // Panggil fn untuk setiap pixel target di dalam kotak koordinat desain
  area(u0, v0, u1, v1, fn) {
    const s = this.s;
    const X0 = Math.max(0, Math.floor(this.toPx(u0))), X1 = Math.min(this.w - 1, Math.ceil(this.toPx(u1)));
    const Y0 = Math.max(0, Math.floor(this.toPx(v0))), Y1 = Math.min(this.h - 1, Math.ceil(this.toPx(v1)));
    for (let Y = Y0; Y <= Y1; Y++)
      for (let X = X0; X <= X1; X++) fn((X + 0.5) / s - 0.5, (Y + 0.5) / s - 0.5, X, Y);
  }
  cell(u, v, m, val = 0) {   // satu "pixel desain" (di skala 2 jadi 2x2)
    const s = this.s;
    const X0 = Math.round(this.toPx(u - 0.5) + 0.01), Y0 = Math.round(this.toPx(v - 0.5) + 0.01);
    const n = Math.max(1, Math.round(s));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) this.set(X0 + x, Y0 + y, m, val);
  }
  px(u, v, m, val = 0) { this.set(Math.round(this.toPx(u - 0.5) + 0.01), Math.round(this.toPx(v - 0.5) + 0.01), m, val); }
  ellipse(cx, cy, rx, ry, m, vf) {
    this.area(cx - rx, cy - ry, cx + rx, cy + ry, (u, v, X, Y) => {
      const dx = (u - cx) / rx, dy = (v - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.set(X, Y, m, typeof vf === 'function' ? vf(u, v, dx, dy) : vf);
    });
  }
  capsule(ax, ay, bx, by, ra, rb, m, vf) {
    const r = Math.max(ra, rb) + 1, s = this.s;
    this.area(Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r, (u, v, X, Y) => {
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
      const tt = clamp(((u - ax) * dx + (v - ay) * dy) / L);
      const px = ax + dx * tt - u, py = ay + dy * tt - v;
      const rr = Math.max(0.55 / s, ra + (rb - ra) * tt);
      if (px * px + py * py <= rr * rr) this.set(X, Y, m, typeof vf === 'function' ? vf(u, v, tt) : vf);
    });
  }
  poly(pts, ra, rb, m, vf) {
    for (let i = 0; i < pts.length - 1; i++) {
      const k0 = i / (pts.length - 1), k1 = (i + 1) / (pts.length - 1);
      this.capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], lerp(ra, rb, k0), lerp(ra, rb, k1), m, vf);
    }
  }
  // Tempel ke layar + outline otomatis (warna outline mengikuti material tetangga)
  draw(ox, oy, ramps, flats, { flip = false, amb = 0.88, lgt = 0.35, alpha = 1, clipY = H } = {}) {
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
  world(ox, oy, u, v, flip = false) {
    const X = this.toPx(u), Y = this.toPx(v);
    return [Math.round(ox) + (flip ? this.w - 1 - X : X), Math.round(oy) + Y];
  }
}

// ---------------------------------------------------------------------
//  PRINCESS (desain 36 x 58 unit)
// ---------------------------------------------------------------------
const PR_RAMPS = {
  1: ['#f8d585', '#dc9d48', '#a8652e', '#4e2618'].map(hex),   // rambut
  2: ['#ffe2c8', '#f4bf98', '#d48c6c', '#6e3628'].map(hex),   // kulit
  3: ['#fff0fb', '#f2c8e6', '#c993cf', '#552a5e'].map(hex),   // gaun
  4: ['#ff9ec4', '#e45c98', '#a83470', '#4e1030'].map(hex),   // pita
  5: ['#fff4a8', '#ffd34e', '#c8902a', '#5e3a10'].map(hex),   // tiara
};
const PR_FLATS = { 6: hex('#ff5fa8'), 7: hex('#ffffff'), 8: hex('#ffd76a'), 9: hex('#3a1e2e'),
                   10: hex('#ff9aa8'), 11: hex('#c8566e'), 12: hex('#6a3a7a'), outline: hex('#3a1e2e') };
const PR_CX = 18;

// pose: { arm: 0..1 (tangan kiri terangkat), walk: fase langkah | undefined, sit: bool }
function buildPrincess(s, pose = {}) {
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
function drawPrincess(ox, oy, s, pose = {}, opt = {}) {
  const b = buildPrincess(s, pose);
  b.draw(ox, oy, PR_RAMPS, PR_FLATS, opt);
  return {
    hand: b.world(ox, oy, PR_CX - 12.8, 23.4, opt.flip),
    gem: b.world(ox, oy, PR_CX, 4, opt.flip),
    w: b.w, h: b.h,
  };
}

// ---------------------------------------------------------------------
//  RUSA (desain 48 x 46 unit, menghadap kanan; tanah di v = 43)
// ---------------------------------------------------------------------
const DEER_RAMPS = {
  1: ['#eab47a', '#c07a42', '#8a4c26', '#3a1c0c'].map(hex),   // bulu
  5: ['#eedcb4', '#c4a072', '#86643e', '#3a2614'].map(hex),   // tanduk
};
const DEER_FLATS = { 2: hex('#f1d7b0'), 3: hex('#f8e8cc'), 4: hex('#2a140a'), 6: hex('#fbf3e6'), outline: hex('#3a1c0c') };

// o: { walk: fase | undefined, drink: 0..1, antlers: bool }
function buildDeer(s, o = {}) {
  const b = new SpriteBuf(48, 46, s);
  const ph = o.walk, drink = o.drink || 0, ant = o.antlers !== false;

  function leg(hx, hy, off, far) {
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
  const at = (k, j) => [hc[0] + dir[0] * k + up[0] * j, hc[1] + dir[1] * k + up[1] * j];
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
    const R = ([dx, dy]) => [base[0] + dx * Math.cos(rot) - dy * Math.sin(rot), base[1] + dx * Math.sin(rot) + dy * Math.cos(rot)];
    const beam = [[0, 0], [-1, -4], [-3, -8], [-2, -11.5]].map(R);
    b.poly(beam, 0.7, 0.5, 5, 0.6);
    b.capsule(...R([-1, -4]), ...R([2.2, -7]), 0.55, 0.5, 5, 0.7);
    b.capsule(...R([-3, -8]), ...R([0.2, -11]), 0.55, 0.5, 5, 0.7);
    b.capsule(...R([-3, -8]), ...R([-6.2, -10]), 0.55, 0.5, 5, 0.5);
    b.capsule(...R([-0.5, -1.8]), ...R([1.8, -3.2]), 0.5, 0.45, 5, 0.75);
  }
  b.muzzle = nose;
  return b;
}
function drawDeer(ox, oy, s, o = {}, opt = {}) {
  const b = buildDeer(s, o);
  b.draw(ox, oy, DEER_RAMPS, DEER_FLATS, opt);
  return { muzzle: b.world(ox, oy, b.muzzle[0], b.muzzle[1], opt.flip), back: b.world(ox, oy, 20, 16, opt.flip), w: b.w, h: b.h };
}

// ---------------------------------------------------------------------
//  KUPU-KUPU (sprite pixel tetap; versi kecil & besar untuk close-up)
// ---------------------------------------------------------------------
const BF_SMALL = [
  ['ee...ee', 'eww.wwe', '.wwbww.', '.ew.we.', '..e.e..'],
  ['.......', '.ew.we.', '.wwbww.', '..wbw..', '.......'],
  ['.......', '...w...', '..wbw..', '...b...', '.......'],
];
const BF_BIG = [
  ['ee.......ee', 'ewwe...ewwe', 'ewwwe.ewwwe', '.ewwwbwwwe.', '..eewbwee..', '..ewwbwwe..', '..ewe.ewe..', '...e...e...'],
  ['...........', '..ee...ee..', '..ewe.ewe..', '..ewwbwwe..', '...ewbwe...', '...ewbwe...', '....e.e....', '...........'],
  ['...........', '...........', '....ebe....', '....wbw....', '....ebe....', '.....b.....', '...........', '...........'],
];
const BF_SEQ = [0, 1, 2, 1];
function drawButterfly(x, y, frame, glow = 1, big = false, blue = false) {
  const set = big ? BF_BIG : BF_SMALL, rows = set[BF_SEQ[((frame % 4) + 4) % 4]];
  const wing = scalec(blue ? COL.blueWing : COL.wing, glow), edge = scalec(blue ? COL.blueEdge : COL.wingEdge, glow);
  const hw = rows[0].length >> 1, hh = rows.length >> 1;
  for (let ry = 0; ry < rows.length; ry++)
    for (let rx = 0; rx < rows[ry].length; rx++) {
      const ch = rows[ry][rx];
      if (ch !== '.') put(x - hw + rx, y - hh + ry, ch === 'w' ? wing : ch === 'e' ? edge : COL.bfBody);
    }
}

// ---------------------------------------------------------------------
//  IKAN KOI (dilihat dari atas): rantai lingkaran mengikuti lintasan melingkar
// ---------------------------------------------------------------------
const KOI_COL = { o: hex('#f08038'), w: hex('#f6eee2'), r: hex('#d8442a'), fin: hex('#ffb070') };
function drawKoi(cx, cy, R, ang, dirSign, pattern, shadow = false) {
  const segs = 9;
  for (let k = segs - 1; k >= 0; k--) {
    const a = ang - dirSign * k * 0.11;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.75;
    const r = k === segs - 1 ? 0.6 : 2.3 - k * 0.2;
    const col = shadow ? hex('#1a5a62') : KOI_COL[pattern[k % pattern.length]];
    const ox = shadow ? 2 : 0, oy = shadow ? 3 : 0;
    for (let yy = Math.floor(y - r); yy <= y + r; yy++)
      for (let xx = Math.floor(x - r); xx <= x + r; xx++)
        if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r + 0.3) put(xx + ox, yy + oy, col, 0.9);
    if (!shadow && (k === 2 || k === segs - 1)) {      // sirip & ekor
      const tx = -Math.sin(a), ty = Math.cos(a) * 0.75, sp = k === 2 ? 3 : 2;
      put(x + tx * sp, y + ty * sp, KOI_COL.fin, 0.9); put(x - tx * sp, y - ty * sp, KOI_COL.fin, 0.9);
    }
  }
  if (!shadow) {                                        // mata
    const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R * 0.75;
    put(x + Math.cos(ang + dirSign * 1.6) * 1.2, y + Math.sin(ang + dirSign * 1.6), hex('#2a1a14'), 0.9);
  }
}

// ---------------------------------------------------------------------
//  NOT MUSIK (untuk kotak musik)
// ---------------------------------------------------------------------
const NOTE = ['..##.', '..#.#', '..#..', '..#..', '###..', '###..', '.#...'];
function drawNote(x, y, col, alpha = 1) {
  for (let ry = 0; ry < NOTE.length; ry++)
    for (let rx = 0; rx < NOTE[ry].length; rx++)
      if (NOTE[ry][rx] === '#') dput(x + rx, y + ry, col, alpha);
}
