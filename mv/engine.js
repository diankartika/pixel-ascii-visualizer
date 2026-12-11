// =====================================================================
//  ENGINE: kanvas, alat gambar pixel, cahaya, efek, partikel
//  Semua adegan memakai kanvas 192x108 yang sama -> ukuran pixel konsisten.
// =====================================================================
const W = 192, H = 108;
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const img = ctx.createImageData(W, H);
const P = img.data;
const AMB = new Float32Array(W * H);   // terang dasar piksel di adegan gelap
const LGT = new Float32Array(W * H);   // kepekaan piksel terhadap cahaya

let t = 0, dt = 1 / 60;                // waktu global (untuk gerak ambient)

const BAYER = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]].map(r => r.map(v => (v + 0.5) / 16));
const bay = (x, y) => BAYER[y & 3][x & 3];
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const scalec = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];

function put(x, y, c, amb = 0.75, lgt = 1) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const k = y * W + x, i = k << 2;
  P[i] = c[0]; P[i + 1] = c[1]; P[i + 2] = c[2]; P[i + 3] = 255;
  AMB[k] = amb; LGT[k] = lgt;
}
// Transparansi ala pixel art: piksel digambar atau tidak sesuai pola Bayer
function dput(x, y, c, a, amb, lgt) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  if (a > bay(x, y)) put(x, y, c, amb, lgt);
}
// Cahaya tambahan lembut, bertingkat kecil (untuk sinar, kabut, bokeh)
function addLight(x, y, c, a) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const q = Math.floor(a * 8 + bay(x, y)) / 8;
  if (q <= 0) return;
  const i = (y * W + x) << 2;
  P[i] += c[0] * q; P[i + 1] += c[1] * q; P[i + 2] += c[2] * q;
}
function hash(x, y, z = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function rng(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let r = Math.imul(seed ^ seed >>> 15, 1 | seed);
    r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r;
    return ((r ^ r >>> 14) >>> 0) / 4294967296;
  };
}

// ---------- Bentuk dasar ----------
function vgrad(y0, y1, stops, amb = 0.8, lgt = 1) {
  const n = stops.length - 1;
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    const f = Math.min(n - 1e-6, (y - y0) / Math.max(1, y1 - y0 - 1) * n), i = f | 0, fr = f - i;
    for (let x = 0; x < W; x++) put(x, y, fr > bay(x, y) ? stops[i + 1] : stops[i], amb, lgt);
  }
}
function fillEllipse(cx, cy, rx, ry, colorFn, amb, lgt) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
      if (d <= 1) { const c = colorFn(x, y, dx, dy, d); if (c) put(x, y, c, amb, lgt); }
    }
}
// Ramp 3 warna (terang, dasar, gelap) dipilih dengan dithering dari nilai 0..1
function ramp3(r, v, x, y) {
  const lvl = clamp(Math.floor(v * 3 + bay(x, y) - 0.5), 0, 2);
  return r[2 - lvl];
}
// Daun "perahu": tulang daun terang, sisi kiri dan kanan beda gelap
function leaf(x0, y0, len, a, w, ramp, amb = 0.65, lgt = 1) {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let s = 0; s <= len; s += 0.5) {
    const hw = w * Math.sin(Math.PI * Math.min(1, s / len * 0.9 + 0.1));
    for (let o = -hw; o <= hw; o += 0.5) {
      const x = x0 + ca * s - sa * o, y = y0 + sa * s + ca * o;
      const c = Math.abs(o) < 0.5 && s < len * 0.85 ? ramp[0] : (o < 0 ? ramp[1] : ramp[2]);
      put(x, y, c, amb, lgt);
    }
  }
}
function blade(x, yBase, h, sway, cBase, cTip, amb = 0.6) {
  for (let k = 0; k < h; k++) put(x + sway * (k / h) * (k / h), yBase - k, k >= h - 1 ? cTip : cBase, amb);
}
function smallFlower(x, y, petal, center, amb = 0.7) {
  put(x, y, center, amb); put(x - 1, y, petal, amb); put(x + 1, y, petal, amb); put(x, y - 1, petal, amb); put(x, y + 1, petal, amb);
}

// ---------- Cahaya ----------
const lights = [];
// ambMix: 0 = gelap penuh (malam), 1 = siang (cahaya tidak berpengaruh)
// Tiap sumber cahaya hanya menyentuh kotak di sekitarnya (lebih cepat).
const LR = new Float32Array(W * H), LG = new Float32Array(W * H), LB = new Float32Array(W * H);
function lightPass(ambMix = 0) {
  LR.fill(0); LG.fill(0); LB.fill(0);
  for (const L of lights) {
    const rr = L.r * 3, r2 = L.r * L.r;
    const x0 = Math.max(0, Math.floor(L.x - rr)), x1 = Math.min(W - 1, Math.ceil(L.x + rr));
    const y0 = Math.max(0, Math.floor(L.y - rr)), y1 = Math.min(H - 1, Math.ceil(L.y + rr));
    const cr = L.i * L.c[0], cg = L.i * L.c[1], cb = L.i * L.c[2];
    for (let y = y0; y <= y1; y++) {
      const dy2 = (y - L.y) * (y - L.y);
      for (let x = x0; x <= x1; x++) {
        const d2 = (x - L.x) * (x - L.x) + dy2;
        if (d2 > r2 * 9) continue;
        const f = 1 / (1 + d2 / r2), k = y * W + x;
        LR[k] += f * cr; LG[k] += f * cg; LB[k] += f * cb;
      }
    }
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = y * W + x, i = k << 2;
      const lr = LR[k], lg = LG[k], lb = LB[k];
      const amb = AMB[k] + (1 - AMB[k]) * ambMix;
      const lum = (lr + lg + lb) / 765;
      const q = lum > 0 ? Math.min(1.6, Math.floor(lum * 6 + bay(x, y)) / 6) * LGT[k] * (1 - ambMix * 0.7) : 0;
      if (q <= 0) { P[i] *= amb; P[i + 1] *= amb; P[i + 2] *= amb; continue; }
      const s = 1 / (lum * 255);
      const kr = lr * s, kg = lg * s, kb = lb * s;
      P[i]     = P[i]     * (amb + q * kr * 1.7) + q * kr * 26;
      P[i + 1] = P[i + 1] * (amb + q * kg * 1.7) + q * kg * 26;
      P[i + 2] = P[i + 2] * (amb + q * kb * 1.7) + q * kb * 26;
    }
}

// ---------- Efek layar penuh (semuanya bertingkat + dithering) ----------
function darken(f) {
  if (f <= 0) return;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = Math.min(1, Math.floor(f * 6 + bay(x, y)) / 6), i = (y * W + x) << 2;
    P[i] *= 1 - q; P[i + 1] *= 1 - q; P[i + 2] *= 1 - q;
  }
}
function whiten(f, c = [255, 252, 235]) {
  if (f <= 0) return;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const q = Math.min(1, Math.floor(f * 6 + bay(x, y)) / 6), i = (y * W + x) << 2;
    P[i] += (c[0] - P[i]) * q; P[i + 1] += (c[1] - P[i + 1]) * q; P[i + 2] += (c[2] - P[i + 2]) * q;
  }
}
const BUF = new Uint8ClampedArray(W * H * 4);
function snapshot() { BUF.set(P); }
// Transisi "dissolve" bergaya pixel: piksel berganti mengikuti pola Bayer
function dissolveFrom(k) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (bay(x, y) >= k) {
      const i = (y * W + x) << 2;
      P[i] = BUF[i]; P[i + 1] = BUF[i + 1]; P[i + 2] = BUF[i + 2];
    }
  }
}

// ---------- Partikel ----------
const sparkles = [];
function spawnSparkles(x, y, n, col) {
  for (let k = 0; k < n; k++)
    sparkles.push({ x, y, vx: (Math.random() - 0.5) * 18, vy: -6 - Math.random() * 14, life: 1, col });
}
function drawSparkles() {
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const s = sparkles[i];
    if (simulate) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 6 * dt; s.life -= dt * 0.7; }
    if (s.life <= 0) { sparkles.splice(i, 1); continue; }
    dput(s.x, s.y, s.col || COL.sparkle, s.life + 0.2);
    if (s.life > 0.7) { dput(s.x - 1, s.y, COL.glow, s.life - 0.3); dput(s.x + 1, s.y, COL.glow, s.life - 0.3); }
  }
}
// Kunang-kunang: posisinya dihitung dari waktu, jadi tetap benar walau lagu di-seek
function makeFireflies(n, seed, x0, y0, x1, y1) {
  const R = rng(seed);
  return Array.from({ length: n }, () => ({
    x: x0 + R() * (x1 - x0), y: y0 + R() * (y1 - y0), ph: R() * 6.28,
    vx: (R() - 0.5) * 4, vy: (R() - 0.5) * 3, ax: 4 + R() * 8, box: [x0, y0, x1, y1],
  }));
}
function fireflyPos(f, lt) {
  const [x0, y0, x1, y1] = f.box, w = x1 - x0, h = y1 - y0;
  const x = x0 + ((((f.x - x0) + f.vx * lt + Math.sin(lt * 0.5 + f.ph) * f.ax) % w) + w) % w;
  const y = y0 + ((((f.y - y0) + f.vy * lt + Math.cos(lt * 0.4 + f.ph) * 4) % h) + h) % h;
  return [x, y];
}
function drawFirefly(x, y, b, col = COL.firefly) {
  if (b > 0.35) put(x, y, col);
  if (b > 0.9) { dput(x - 1, y, col, 0.6); dput(x + 1, y, col, 0.6); dput(x, y - 1, col, 0.6); dput(x, y + 1, col, 0.6); }
}

// ---------- Warna bersama (dipakai semua adegan supaya gaya konsisten) ----------
const COL = {
  sparkle: hex('#fff6d8'), glow: hex('#ffd98a'), firefly: hex('#e8ffa0'),
  wing: hex('#fff0b8'), wingEdge: hex('#ffc957'), bfBody: hex('#8a5a22'),
  blueWing: hex('#e8f6ff'), blueEdge: hex('#8fd0f0'),
  leafNight: ['#2e5e36', '#1e452a', '#12301d'].map(hex),
  leafDeep: ['#1d3f26', '#132e1b', '#0b1f12'].map(hex),
  leafMid: ['#6aa640', '#467f33', '#2c5e28'].map(hex),
  leafBright: ['#c4e05a', '#8cc43a', '#4f9a32'].map(hex),
  outline: hex('#1a1020'),
};
