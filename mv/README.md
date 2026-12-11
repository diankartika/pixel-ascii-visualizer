# Peta kode music video (TypeScript)

Setiap komponen ada di file sendiri, dan setiap file menyebut sendiri apa yang dipakainya lewat `import`. Bagian yang biasanya diubah ditandai ✏️ di komentar paling atas file.

```
mv/
├── index.html          halaman (kanvas, tombol, bar timeline)
├── style.css
└── src/
    ├── main.ts           ⚙️ aplikasi browser: tombol, keyboard, loop utama
    ├── timeline.ts       ⭐ pembagian waktu lagu → adegan
    ├── types.ts          tipe bersama: RGB, Light, Scene, Cue
    │
    ├── core/             mesin gambar (tanpa browser, bisa dipakai di Node)
    │   ├── canvas.ts       buffer 192×108, put() = gambar 1 pixel, jam (t, dt)
    │   ├── math.ts         interpolasi, dithering Bayer, angka acak
    │   ├── palette.ts      warna bersama (kupu-kupu, daun, kunang-kunang)
    │   ├── shapes.ts       gradasi, elips, daun, rumput, bunga kecil
    │   ├── lighting.ts     sumber cahaya + lightPass() untuk adegan gelap
    │   ├── effects.ts      fade hitam/putih, transisi dissolve
    │   └── particles.ts    percikan, kunang-kunang, riak air, not musik
    │
    ├── audio/
    │   ├── analysis.ts     sm.bass / sm.mid / sm.treble / sm.bands[], beat
    │   ├── player.ts       class AudioPlayer: play, pause, seek, time()
    │   └── demo-music.ts   musik demo bawaan
    │
    ├── characters/
    │   ├── sprite.ts       class SpriteBuf: sprite parametrik (skala bebas, pixel tetap)
    │   ├── princess.ts     buildPrincess / drawPrincess, tipe Pose
    │   ├── deer.ts         buildDeer / drawDeer, tipe DeerOpts
    │   ├── butterfly.ts
    │   ├── koi.ts
    │   └── note.ts
    │
    └── scenes/           satu file per adegan, masing-masing bertipe Scene
        ├── 01-intro.ts … 09-musicbox.ts
        └── converge.ts
```

## Alur satu frame

```
main.ts ─► AudioPlayer.readAnalyser() ─► timeline.audioStep(T) ─► timeline.renderAt(T)
            (isi freq & wave)              (beat → onBeat)           (adegan → characters → core)
```

Arah ketergantungannya satu arah: `core/` tidak tahu soal adegan, adegan tidak tahu soal tombol. Hanya `main.ts`, `audio/player.ts`, dan `audio/demo-music.ts` yang menyentuh browser. Karena itu `export/export-video.ts` bisa langsung meng-`import` timeline dan merender video di Node.

## Mau mengubah apa? Buka file mana?

| Ingin mengubah… | Buka |
|---|---|
| Waktu mulai/selesai adegan, urutan, transisi | `src/timeline.ts` |
| Isi satu adegan (pohon, posisi rusa, warna langit) | `src/scenes/0x-....ts` |
| Warna rambut/gaun/pita princess | `src/characters/princess.ts` → `PR_RAMPS` |
| Pose atau bentuk princess | `src/characters/princess.ts` → `buildPrincess()` |
| Warna atau tanduk rusa | `src/characters/deer.ts` |
| Bentuk sayap kupu-kupu | `src/characters/butterfly.ts` → `BF_SMALL` / `BF_BIG` |
| Warna kupu-kupu, kunang-kunang, daun | `src/core/palette.ts` |
| Kepekaan beat | `src/audio/analysis.ts` → `detectBeat()` |
| Musik demo | `src/audio/demo-music.ts` |
| Tombol / tampilan halaman | `src/main.ts`, `index.html`, `style.css` |
| Posisi crop video 1:1 | `export/crop.ts` → `CROP_X` |

## Menambah adegan baru

1. Buat `src/scenes/10-nama.ts`:

   ```ts
   import type { Scene } from '../types.ts';
   import { H } from '../core/canvas.ts';
   import { hex, smooth } from '../core/math.ts';
   import { vgrad } from '../core/shapes.ts';
   import { sm } from '../audio/analysis.ts';
   import { drawPrincess, princessOY } from '../characters/princess.ts';

   export const S_NAMA: Scene = {
     draw(lt: number) {                 // lt = detik sejak adegan mulai
       vgrad(0, H, ['#0b1a13', '#10261a'].map(hex));
       drawPrincess(78, princessOY(100, 1), 1, { arm: smooth(1, 3, lt) });
       // reaksi musik: sm.bass, sm.treble, sm.bands[i], beat
     },
     onBeat() { /* opsional: dipanggil tiap ketukan */ },
   };
   ```

2. Import dan pakai di `src/timeline.ts`:

   ```ts
   import { S_NAMA } from './scenes/10-nama.ts';
   // ...
   { id: 'nama', start: 120, end: 140, label: '10 · Adegan baru', in: 1.2,
     scene: S_NAMA, draw: lt => S_NAMA.draw(lt) },
   ```

Tidak perlu mendaftarkan file di tempat lain. Kalau ada yang salah ketik (misalnya `{ sitt: true }` atau lupa `draw`), editor dan `npm run typecheck` langsung menandainya.

## Aturan kecil

- Import antar-file **memakai ekstensi `.ts`**, misalnya `'../core/math.ts'`. Ini supaya Node bisa menjalankan file yang sama untuk ekspor.
- Tipe di-import dengan `import type { ... }`.
- Hindari `enum` dan `namespace`. Node menjalankan TypeScript dengan cara menghapus tipe saja, dan dua fitur itu tidak bisa dihapus begitu saja (`tsconfig.json` sudah memasang `erasableSyntaxOnly` untuk mengingatkan).
