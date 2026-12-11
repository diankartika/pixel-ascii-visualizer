// =====================================================================
//  ADEGAN
//  Setiap adegan = fungsi draw(lt) dengan lt = detik sejak adegan mulai.
//  Posisi karakter dihitung dari lt, jadi lagu bisa di-seek kapan saja.
// =====================================================================
let simulate = true;          // false saat merender adegan sebelumnya untuk transisi
const ripples = [], notes = [];
function resetEffects() { sparkles.length = 0; ripples.length = 0; notes.length = 0; }
const deerOY = (gY, s) => gY - ((43.5) * s - 0.5);         // posisi y agar kuku rusa di tanah gY
const princessOY = (gY, s) => gY - ((57.5) * s - 0.5);     // posisi y agar sepatu princess di tanah gY

function drawRipples(color, flat = 0.6) {
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    if (simulate) r.age += dt;
    if (r.age > r.life) { ripples.splice(i, 1); continue; }
    const rad = 2 + r.age * r.speed, a = 1 - r.age / r.life;
    for (let k = 0; k < 6.28; k += 0.6 / rad) {
      const x = r.x + Math.cos(k) * rad, y = r.y + Math.sin(k) * rad * flat;
      if (!r.mask || r.mask(x, y)) dput(x, y, color, a + 0.15);
    }
  }
}

// ---------------------------------------------------------------------
// 1. Princess muncul di tengah rumput (gelap)
// ---------------------------------------------------------------------
const S_INTRO = (() => {
  const R = rng(101);
  const leaves = [];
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
    draw(lt) {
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

// ---------------------------------------------------------------------
// 2. Close-up princess menemukan kupu-kupu
// ---------------------------------------------------------------------
const S_CLOSE = (() => {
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
    draw(lt) {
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

// ---------------------------------------------------------------------
// 3. Jalan keluar hutan, bertemu rusa (gelap -> terang)
// ---------------------------------------------------------------------
const S_WALK = (() => {
  const R = rng(303);
  const far = Array.from({ length: 14 }, () => ({ x: R() * 300, w: 4 + R() * 4 }));
  const mid = Array.from({ length: 9 }, () => ({ x: R() * 420, w: 8 + R() * 6 }));
  const near = Array.from({ length: 4 }, (_, i) => ({ x: 150 + i * 260 + R() * 80, w: 16 + R() * 8 }));
  const bush = Array.from({ length: 46 }, () => ({ x: R() * 800, len: 6 + R() * 9, a: -Math.PI / 2 + (R() - 0.5) * 1.6, w: 2 + R() * 1.5, ph: R() * 6 }));
  const grassB = Array.from({ length: 140 }, () => ({ x: R() * 600, h: 2 + R() * 5, ph: R() * 6 }));
  const NIGHT = { sky: ['#07120d', '#0b1a13', '#0f2318'].map(hex), far: hex('#10221c'), mid: hex('#0c1813'), rim: hex('#1a3a2e'), near: hex('#060d09'), ground: hex('#10261a') };
  const DAY = { sky: ['#f6e8bc', '#d6dfa2', '#a6c882'].map(hex), far: hex('#c2cb9e'), mid: hex('#86966a'), rim: hex('#d8d49a'), near: hex('#3a3824'), ground: hex('#6aa83a') };
  function trunks(list, par, camX, col, rim, y1, wrap) {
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
    draw(lt) {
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

// ---------------------------------------------------------------------
// 4. Menemukan sungai (siang, rusa terlihat di tepi sungai)
// ---------------------------------------------------------------------
const S_RIVER = (() => {
  const R = rng(404);
  const clouds = [{ x: 130, y: 12, s: 1 }, { x: 50, y: 20, s: 0.7 }, { x: 200, y: 30, s: 0.55 }];
  const strokes = Array.from({ length: 220 }, () => ({ x: R() * 192, y: 64 + R() * 44, l: 2 + Math.floor(R() * 3), d: R() < 0.5 }));
  const daisies = [{ x: 22, y: 100, h: 20, r: 4, ph: 0 }, { x: 38, y: 104, h: 14, r: 3, ph: 1 }, { x: 10, y: 106, h: 28, r: 3, ph: 2 },
    { x: 168, y: 104, h: 24, r: 4, ph: 3 }, { x: 182, y: 106, h: 16, r: 3, ph: 4 }];
  const purple = Array.from({ length: 16 }, () => ({ x: R() < 0.5 ? 40 + R() * 40 : 120 + R() * 40, y: 92 + R() * 14, ph: R() * 6 }));
  const canopy = Array.from({ length: 26 }, () => ({ x: -10 + R() * 58, y: -8 + R() * 36, r: 5 + R() * 8 }));
  const CLOUD = hex('#ffffff'), CLOUD2 = hex('#d4ecf7'), TREES = hex('#5d9f87'), TREES2 = hex('#7fbea2');
  const LEAF = ['#c4e26a', '#86c24a', '#4f9a3a', '#2c6a2e'].map(hex);
  function cloud(cx, cy, s) {
    for (const [ox, oy, rx, ry] of [[0, 0, 11, 5], [9, -3, 9, 6], [18, 0, 10, 5], [-8, 1, 6, 4]])
      fillEllipse(cx + ox * s, cy + oy * s, rx * s, ry * s, (x, y, dx, dy) => dy > 0.35 ? CLOUD2 : CLOUD, 1);
  }
  function daisy(x, y, r, petal, center) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= r + 0.3) put(x + dx, y + dy, d <= r * 0.4 ? center : (dy > 0 ? scalec(petal, 0.88) : petal), 1);
    }
  }
  return {
    draw(lt) {
      vgrad(0, 47, ['#5fb4e2', '#8acdec', '#bfe6f3'].map(hex), 1);
      for (const c of clouds) cloud(((c.x + t * 1.2 * c.s) % 250) - 30, c.y, c.s);
      for (let x = 0; x < W; x++) {
        const top = Math.round(45 - (Math.sin(x * 0.15) * 1.2 + Math.sin(x * 0.05 + 1) * 1.8 + hash(x >> 1, 1, 3) * 1.5));
        for (let y = top; y < 50; y++) put(x, y, y === top ? TREES2 : TREES, 1);
      }
      for (let y = 49; y < 63; y++) {
        const base = mixc(hex('#58aee2'), hex('#2f78c4'), (y - 49) / 14);
        for (let x = 0; x < W; x++) {
          const n = Math.sin(x * 0.3 + t * 1.5 + y * 2.1) + Math.sin(x * 0.11 - t * 0.8 + y);
          put(x, y, n > 1.45 - sm.treble * 0.8 ? hex('#d8f4ff') : n > 1.0 ? hex('#88ccf0') : base, 1);
        }
      }
      vgrad(62, 108, ['#e2e57a', '#b8d85a', '#7fbf48', '#4f9a3a'].map(hex), 1);
      for (const s of strokes) for (let k = 0; k < s.l; k++) put(s.x + k, s.y - (s.d ? k * 0.5 : 0), s.d ? hex('#6aa83e') : hex('#d8e870'), 1);
      // rusa & princess di tepi sungai
      const drink = smooth(3, 6, lt);
      drawDeer(136, deerOY(66, 0.78), 0.78, { drink, antlers: false }, { amb: 1, lgt: 0 });
      drawDeer(92 + lt * 1.2, deerOY(68, 0.85), 0.85, { walk: lt * 2 }, { amb: 1, lgt: 0 });
      drawPrincess(58, princessOY(70, 0.6), 0.6, { arm: smooth(6, 9, lt) * 0.8 }, { amb: 1, lgt: 0 });
      // pohon kiri atas
      const sw = Math.sin(t * 0.6) * 1.5 + sm.bass * 1.5;
      for (const c of canopy)
        fillEllipse(c.x + sw * (1 - c.y / 30), c.y, c.r, c.r * 0.8, (x, y, dx, dy, d) => hash(x, y, 9) < 0.12 ? LEAF[3] : ramp3(LEAF, 0.9 - (dy + 1) * 0.35 - d * 0.2, x, y), 1);
      // bunga latar depan
      for (const p of purple) {
        const s2 = Math.sin(t * 1.4 + p.ph) * 1 + sm.bass;
        blade(p.x, 108, 108 - p.y, s2, hex('#4f8a3a'), hex('#4f8a3a'), 1);
        smallFlower(p.x + s2, p.y - 1, hex('#c8a0e8'), hex('#f0e0ff'), 1);
      }
      for (const d of daisies) {
        const s2 = Math.sin(t * 1.1 + d.ph) * 1.5 + sm.bass * 2;
        for (let k = 0; k < d.h; k++) put(d.x + s2 * (k / d.h) ** 2, d.y - k, hex('#3f7a32'), 1);
        daisy(Math.round(d.x + s2), d.y - d.h, d.r, hex('#ffffff'), hex('#f2b234'));
      }
      drawButterfly(90 + Math.sin(t * 0.5) * 30, 40 + Math.sin(t * 0.8) * 6, Math.floor(t * 8), 1);
      drawButterfly(150 + Math.sin(t * 0.4 + 2) * 20, 78 + Math.sin(t * 0.9) * 5, Math.floor(t * 7 + 2), 1, false, true);
    },
  };
})();

// ---------------------------------------------------------------------
// 5. Dari atas: rusa minum di sungai
// ---------------------------------------------------------------------
const S_DRINK = (() => {
  const R = rng(505);
  const shore = x => 60 + x * 0.3 + Math.sin(x * 0.09) * 4;
  const clumps = Array.from({ length: 80 }, () => ({ x: R() * 192, y: R() * 108, r: 1.5 + R() * 2.5 }));
  const flowers = Array.from({ length: 22 }, () => ({ x: 30 + R() * 160, y: R() * 100 }));
  const bushes = [{ x: 176, y: 92, r: 12 }, { x: 150, y: 14, r: 9 }, { x: 12, y: 30, r: 10 }];
  const berries = bushes.map(b => Array.from({ length: 7 }, () => [b.x + (R() - 0.5) * b.r * 1.4, b.y + (R() - 0.5) * b.r * 1.2]));
  const logs = [{ x: 30, y: 4, w: 34, h: 10, a: 0.35 }, { x: 118, y: 0, w: 40, h: 11, a: -0.25 }];
  const G = ['#5cae48', '#3f8f3a', '#2f7032'].map(hex), WOOD = ['#b0703e', '#8a4e2e', '#5e321c'].map(hex);
  let muzzle = [62, 80];
  return {
    draw(lt) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const n = hash(x >> 2, y >> 2, 8) + hash(x >> 1, y >> 1, 9) * 0.3;
        put(x, y, n < 0.35 ? G[2] : n > 1.0 ? G[0] : G[1], 1);
      }
      for (const c of clumps) fillEllipse(c.x, c.y, c.r, c.r * 0.8, (x, y, dx, dy) => dy < -0.2 ? hex('#78c250') : G[0], 1);
      for (const L of logs) {
        const ca = Math.cos(L.a), sa = Math.sin(L.a);
        for (let s = 0; s < L.w; s += 0.5) for (let o = -L.h / 2; o <= L.h / 2; o += 0.5) {
          const x = L.x + ca * s - sa * o, y = L.y + sa * s + ca * o, v = 0.9 - (o / L.h + 0.5) * 0.9;
          put(x, y, hash(Math.round(s), Math.round(o * 2), 3) < 0.2 ? WOOD[2] : ramp3(WOOD, v, Math.round(x), Math.round(y)), 1);
        }
      }
      bushes.forEach((b, i) => {
        fillEllipse(b.x, b.y, b.r, b.r * 0.85, (x, y, dx, dy, d) => ramp3(COL.leafMid, 0.9 - (dy + 1) * 0.3 - d * 0.3, x, y), 1);
        for (const [bx, by] of berries[i]) { put(bx, by, hex('#d83a4a'), 1); put(bx + 1, by, hex('#a8243a'), 1); }
      });
      for (const f of flowers) smallFlower(f.x, f.y, hex('#ffffff'), hex('#f2c040'), 1);
      // air
      for (let x = 0; x < W; x++) {
        const s0 = shore(x);
        for (let y = Math.floor(s0) - 1; y < H; y++) {
          if (y < 0) continue;
          const d = y - s0 + bay(x, y) * 2;
          let c;
          if (d < 0) c = hex('#6a5232');
          else if (d < 1.5) c = hex('#c8f6ff');
          else if (d < 7) c = hex('#38c0dc');
          else if (d < 16) c = hex('#2496c8');
          else c = hex('#1a6aa8');
          put(x, y, c, 1);
        }
      }
      // kilau air berputar di sekitar moncong rusa
      for (let k = 0; k < 4; k++) {
        const rr = 6 + k * 5;
        for (let a = 0; a < 6.28; a += 0.5 / rr) {
          const x = muzzle[0] + Math.cos(a) * rr, y = muzzle[1] + Math.sin(a) * rr * 0.6;
          if (y > shore(x) + 2 && Math.sin(a * 2 + t * (0.8 + k * 0.2) + k) > 0.6 - sm.bands[6 + k * 5] * 0.6) put(x, y, hex('#9ee8f6'), 1);
        }
      }
      drawRipples(hex('#e0faff'));
      const d = drawDeer(51, 26, 1.4, { drink: 1 }, { flip: true, amb: 1, lgt: 0 });
      muzzle = d.muzzle;
      drawButterfly(120 + Math.sin(t * 0.6) * 30, 30 + Math.sin(t * 0.9) * 8, Math.floor(t * 8), 1);
      drawButterfly(150 + Math.sin(t * 0.5 + 1) * 20, 70 + Math.sin(t * 1.1) * 6, Math.floor(t * 7 + 1), 1);
      // bintik cahaya matahari menembus daun
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const n = Math.sin(x * 0.06 + t * 0.15) + Math.sin(y * 0.08 - t * 0.1 + x * 0.02);
        if (n > 1.3) addLight(x, y, [70, 60, 20], (n - 1.3) * (0.6 + sm.mid));
      }
      if (simulate && Math.random() < dt / 1.4) this.onBeat();
    },
    onBeat() { ripples.push({ x: muzzle[0], y: muzzle[1] + 1, age: 0, life: 2.2, speed: 9, mask: (x, y) => y > shore(x) + 1.5 }); },
  };
})();

// ---------------------------------------------------------------------
// 6. Close-up air: ikan koi berputar
// ---------------------------------------------------------------------
const S_KOI = (() => {
  const R = rng(606);
  const C0 = [100, 58];
  const pads = Array.from({ length: 8 }, () => ({ x: R() * 192, y: 18 + R() * 82, r: 5 + R() * 4, a: R() * 6.28, ph: R() * 6 }));
  const lotus = [1, 5];
  const fish = [
    { R: 12, sp: 0.55, dir: 1, ph: 0, pat: 'owowrooww' }, { R: 21, sp: 0.4, dir: 1, ph: 2, pat: 'ooroowwoo' },
    { R: 30, sp: 0.32, dir: -1, ph: 4, pat: 'wwrrwwoow' }, { R: 38, sp: 0.26, dir: 1, ph: 1, pat: 'rwrwoooww' },
    { R: 25, sp: 0.36, dir: 1, ph: 4.8, pat: 'oooowwooo' }];
  const rocks = [];
  for (let x = -6; x < 200; x += 9 + R() * 8) rocks.push({ x, y: 2 + R() * 6, r: 6 + R() * 5 });
  rocks.push({ x: 8, y: 104, r: 12 }, { x: 26, y: 108, r: 9 }, { x: 186, y: 102, r: 13 }, { x: 168, y: 108, r: 8 });
  const reeds = Array.from({ length: 9 }, () => ({ x: 150 + R() * 30, h: 10 + R() * 16, ph: R() * 6 }));
  const ROCK = ['#dcd6c8', '#b4aea0', '#8a8478'].map(hex), PAD = ['#9ed65a', '#6ab83e', '#3f8a32'].map(hex);
  const WATER = ['#5ac2b8', '#3fa8a6', '#2e8e94', '#227280'].map(hex);
  return {
    draw(lt) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot(x - C0[0], (y - C0[1]) * 1.3) / 110 + hash(x >> 3, y >> 3, 6) * 0.12;
        put(x, y, WATER[clamp(Math.floor(d * 4 + bay(x, y) * 0.8), 0, 3)], 1);
      }
      for (let k = 0; k < 7; k++) {
        const rr = 5 + k * 6;
        for (let a = 0; a < 6.28; a += 0.5 / rr) {
          const v = Math.sin(a * 2 + t * (0.5 + k * 0.08) * (k % 2 ? 1 : -1) + k);
          if (v > 0.6 - sm.bands[3 + k * 4] * 0.6) put(C0[0] + Math.cos(a) * rr, C0[1] + Math.sin(a) * rr * 0.75, hex('#93e2d8'), 1);
        }
      }
      const fpos = fish.map(f => ({ f, a: f.ph + t * f.sp * f.dir * (1 + sm.energy * 0.6) }));
      for (const o of fpos) drawKoi(C0[0], C0[1], o.f.R, o.a, o.f.dir, o.f.pat, true);
      for (const o of fpos) drawKoi(C0[0], C0[1], o.f.R, o.a, o.f.dir, o.f.pat);
      drawRipples(hex('#c8f4ee'), 0.75);
      pads.forEach((p, i) => {
        const x = p.x + Math.sin(t * 0.2 + p.ph) * 2, y = p.y + Math.cos(t * 0.17 + p.ph) * 1.5;
        fillEllipse(x, y, p.r, p.r * 0.75, (xx, yy, dx, dy, d) => {
          let ang = Math.atan2(dy, dx) - p.a; ang = Math.atan2(Math.sin(ang), Math.cos(ang));
          if (Math.abs(ang) < 0.3 && d > 0.1) return null;
          return d > 0.75 ? PAD[2] : ramp3(PAD, 0.9 - dy * 0.3 - d * 0.3, xx, yy);
        }, 1);
        if (lotus.includes(i)) {
          const g = 1 + sm.bands[20] * 0.3, pk = scalec(hex('#ff9ec8'), g), pk2 = hex('#e86aa8');
          fillEllipse(x, y - 2, 3, 2.2, (xx, yy, dx, dy) => dy < 0 ? pk : pk2, 1);
          put(x, y - 5, pk, 1); put(x - 2, y - 4, pk, 1); put(x + 2, y - 4, pk, 1); put(x, y - 2, hex('#ffe070'), 1);
        }
      });
      for (const r of rocks) fillEllipse(r.x, r.y, r.r, r.r * 0.8, (x, y, dx, dy, d) =>
        hash(x >> 1, y >> 1, 4) < 0.1 ? hex('#6aa060') : ramp3(ROCK, 0.95 - (dy + 1) * 0.35 - d * 0.15, x, y), 1);
      for (const rd of reeds) {
        const s2 = Math.sin(t * 1.1 + rd.ph) * 1.2 + sm.bass;
        for (let k = 0; k < rd.h; k++) put(rd.x + s2 * (k / rd.h) ** 2, 104 - k, k > rd.h - 3 ? hex('#9ad85a') : hex('#4f9a3a'), 1);
      }
      drawButterfly(60 + Math.sin(t * 0.45) * 40, 26 + Math.sin(t * 0.9) * 8, Math.floor(t * 8), 1);
    },
    onBeat() {
      const a = Math.random() * 6.28, r = 10 + Math.random() * 40;
      ripples.push({ x: C0[0] + Math.cos(a) * r, y: C0[1] + Math.sin(a) * r * 0.7, age: 0, life: 1.8, speed: 10 });
    },
  };
})();

// ---------------------------------------------------------------------
// 7. Rusa membawa princess pulang (siang) / 11. versi malam
// ---------------------------------------------------------------------
function makeRide(night) {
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
    draw(lt) {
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
const S_RIDE = makeRide(false), S_RIDE_NIGHT = makeRide(true);

// ---------------------------------------------------------------------
// 8. Batang kayu, jamur, kunang-kunang (lewat) / 10. versi visualizer
// ---------------------------------------------------------------------
const S_LOG = (() => {
  const R = rng(808);
  const backHills = [{ x: 20, y: 84, rx: 52, ry: 16 }, { x: 100, y: 80, rx: 60, ry: 12 }, { x: 178, y: 82, rx: 46, ry: 16 }];
  const frontHills = [{ x: 30, y: 104, rx: 62, ry: 18 }, { x: 120, y: 108, rx: 70, ry: 18 }, { x: 186, y: 100, rx: 40, ry: 18 }];
  const tufts = Array.from({ length: 70 }, () => ({ x: R() * 192, y: 76 + R() * 32, h: 3 + R() * 5, n: 2 + Math.floor(R() * 3), ph: R() * 6 }));
  const logTufts = Array.from({ length: 16 }, (_, i) => ({ x: 46 + i * 6.5 + R() * 3, band: 2 + i * 1.8 | 0 }));
  const wf = Array.from({ length: 14 }, () => ({ x: R() * 192, y: 84 + R() * 22 }));
  const ff = makeFireflies(36, 88, 0, 4, 192, 104);
  const MOSS = ['#d2e65a', '#94c83e', '#5a9e34'].map(hex), BARK = ['#8a6a48', '#6a4a30', '#4a3220'].map(hex);
  const MUSH = hex('#e2382e'), MUSH2 = hex('#b02420'), STEM = hex('#f2e8d8');
  function hill(h) {
    fillEllipse(h.x, h.y, h.rx, h.ry, (x, y, dx, dy, d) => {
      const stroke = hash(x >> 1, y, 6) < 0.18;
      return stroke ? MOSS[2] : ramp3(MOSS, 0.95 - (dy + 1) * 0.3 - d * 0.35, x, y);
    }, 0.6);
  }
  function tuft(x, y, h, n, ph) {
    for (let k = 0; k < n; k++) blade(x + k * 2 - n, y, h - k % 2, (k - n / 2) * 0.8 + Math.sin(t * 1.3 + ph) * 0.8 + sm.bass * 0.8, MOSS[1], MOSS[0], 0.6);
  }
  function drawLog() {
    for (let x = 38; x <= 150; x++) for (let y = 54; y <= 78; y++) {
      const v = 1 - (y - 54) / 24 * 1.1;
      let c = ramp3(BARK, v, x, y);
      if (hash(x >> 2, y, 5) < 0.22) c = scalec(c, 0.75);
      if (y < 57 && hash(x, y, 2) < 0.55) c = MOSS[1];
      put(x, y, c, 0.65);
    }
    fillEllipse(150, 66, 6, 12, (x, y, dx, dy, d) => d > 0.82 ? BARK[2] : (Math.floor(Math.sqrt(d) * 5) % 2 ? hex('#a07a52') : hex('#7a5a3a')), 0.65);
    for (let x = 122; x <= 131; x++) for (let y = 46; y <= 56; y++) put(x, y, ramp3(BARK, 0.9 - (x - 122) / 10, x, y), 0.65);
    fillEllipse(126.5, 46, 4.5, 1.6, (x, y, dx, dy, d) => d > 0.6 ? hex('#7a5a3a') : hex('#a07a52'), 0.65);
  }
  function mushrooms() {
    fillEllipse(92, 50, 6, 4, (x, y, dx, dy) => dy > 0.2 ? null : (dy < -0.5 ? hex('#ff6a50') : MUSH), 0.85);
    for (let y = 50; y <= 54; y++) put(92, y, STEM, 0.85);
    fillEllipse(107, 51, 6, 4, (x, y, dx, dy) => dy > 0.25 ? null : (hash(x, y, 8) < 0.25 ? STEM : MUSH), 0.85);
    for (let y = 51; y <= 55; y++) put(107, y, STEM, 0.85);
  }
  return {
    draw(lt, viz) {
      vgrad(0, 76, ['#0a2c28', '#0e3c34', '#155040'].map(hex), 0.8);
      for (const h of backHills) hill(h);
      if (!viz) {   // rusa + princess lewat di belakang batang kayu
        const x = -70 + lt * 14;
        if (x > -60 && x < W + 10) {
          const s = 1.1, oy = deerOY(74, s), wk = lt * 3;
          drawDeer(x, oy, s, { walk: wk }, { amb: 0.75, lgt: 0.6 });
          drawPrincess(x + 8, oy - 11 + Math.round(Math.abs(Math.sin(wk))), 0.8, { sit: true }, { amb: 0.8, lgt: 0.5 });
        }
      }
      drawLog();
      for (const lt2 of logTufts) {
        const h = viz ? 2 + sm.bands[lt2.band] * 14 : 3 + Math.sin(lt2.x) * 1.5;
        tuft(lt2.x, 55, h, 3, lt2.x);
      }
      mushrooms();
      for (const h of frontHills) hill(h);
      for (const tf of tufts) tuft(tf.x, tf.y, tf.h, tf.n, tf.ph);
      for (const f of wf) { put(f.x, f.y, hex('#f4f0e0'), 0.6); put(f.x + 2, f.y + 1, hex('#f4f0e0'), 0.6); }
      // kunang-kunang: berkeliaran (mode lewat) / mengorbit & meledak tiap beat (mode visualizer)
      const pos = ff.map((f, i) => {
        if (!viz) return fireflyPos(f, lt);
        const a = f.ph + t * (0.25 + (i % 3) * 0.1) * (i % 2 ? 1 : -1) * (1 + sm.energy);
        const r = (18 + (i % 6) * 9 + Math.sin(t * 0.7 + f.ph) * 6) * (1 + beat * 0.45 + sm.bass * 0.25);
        return [96 + Math.cos(a) * r * 1.5, 52 + Math.sin(a) * r * 0.6];
      });
      for (const [x, y] of pos) lights.push({ x, y, r: 3.5, i: 0.25 + sm.treble * 0.6, c: COL.firefly });
      lights.push({ x: 99, y: 48, r: 12, i: 0.3 + sm.bands[26] * 0.8, c: hex('#ff8a60') });
      lightPass(0);
      pos.forEach(([x, y], i) => drawFirefly(x, y, (0.5 + 0.5 * Math.sin(t * 2.4 + i)) * (0.65 + sm.treble * 1.2 + beat * 0.5), hex('#fff27a')));
      drawSparkles();
    },
    onBeat() { spawnSparkles(92 + Math.random() * 16, 48, 3, hex('#ffd0a0')); },
  };
})();

// ---------------------------------------------------------------------
// 12. Transisi: kunang-kunang berkumpul jadi cahaya
// ---------------------------------------------------------------------
const S_CONVERGE = (() => {
  const R = rng(1212);
  const pts = Array.from({ length: 48 }, () => ({ x: R() * 192, y: R() * 108, a: R() * 6.28 }));
  return {
    draw(lt) {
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

// ---------------------------------------------------------------------
// 9. Close-up kotak musik  / 14. penutup (perlahan malam, lalu gelap)
// ---------------------------------------------------------------------
const S_MBOX = (() => {
  const R = rng(909);
  const tufts = Array.from({ length: 70 }, () => ({ x: R() * 192, y: R() * 108 }));
  const clovers = Array.from({ length: 16 }, () => ({ x: R() * 192, y: R() * 108 }));
  const flowers = Array.from({ length: 8 }, () => ({ x: R() * 192, y: R() * 108, c: R() < 0.5 }));
  const ff = makeFireflies(30, 99, 0, 0, 192, 108);
  const O = [100, 30], I = 52, J = 36, K = 8;
  const iso = (i, j, k) => [O[0] + (i - j), O[1] + (i + j) * 0.5 - k];
  const G = ['#a8d85a', '#8cc84a', '#74b03e'].map(hex);
  const NOTE_COL = ['#ffffff', '#ffe68a', '#ffc0e0'].map(hex);
  let recC = iso(22, 18, K);
  return {
    draw(lt, night = 0) {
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
      const lid = (i, s) => iso(i, -s * 0.25, K + s * 0.97);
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
      if (simulate && Math.random() < dt / 1.6) this.onBeat();
    },
    onBeat() {
      notes.push({ x: recC[0] - 3 + (Math.random() - 0.5) * 16, y: recC[1] - 10, age: 0, ph: Math.random() * 6, col: NOTE_COL[Math.floor(Math.random() * 3)] });
    },
  };
})();
