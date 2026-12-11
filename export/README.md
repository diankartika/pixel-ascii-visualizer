# Ekspor music video ke MP4 (1:1)

Script ini merender music video di `mv/` frame demi frame, meng-crop jadi persegi 1:1, lalu menggabungkannya dengan lagumu menjadi MP4. Hasilnya cocok untuk Instagram dan TikTok.

Kodenya meng-`import` adegan yang sama persis dengan versi browser (`mv/src/timeline.ts`), jadi apa pun yang kamu ubah di adegan otomatis ikut ke video.

| File | Isi |
|---|---|
| `export-video.ts` | Program utama: baca argumen, decode lagu, render, kirim ke ffmpeg |
| `analyser.ts` | Analisis audio yang meniru AnalyserNode browser (FFT) |
| `crop.ts` | ✏️ Posisi crop 1:1 per adegan (`CROP_X`) |

## 1. Persiapan (sekali saja)

```bash
brew install node ffmpeg   # Node minimal v22.18
npm install                # dari folder utama repo
```

## 2. Ekspor

Dari folder utama repo:

```bash
npm run export -- export/Music/unfold.mp3 music-video.mp4
```

atau langsung:

```bash
node export/export-video.ts export/Music/unfold.mp3 music-video.mp4
```

Hasilnya MP4 1080×1080, 30 fps, dengan lagu.

### Tes potongan pendek dulu

```bash
npm run export -- export/Music/unfold.mp3 tes.mp4 --start 96 --duration 10
```

### Opsi

| Opsi | Default | Keterangan |
|---|---|---|
| `--size` | `1080` | Sisi video. Paling tajam di kelipatan 108: `540`, `1080`, `2160` |
| `--fps` | `30` | Frame per detik (`24`, `30`, `60`) |
| `--start` | `0` | Mulai dari detik ke- |
| `--duration` | sampai lagu habis | Lama ekspor (detik) |
| `--crop` | `auto` | `auto` = mengikuti adegan, `center` = selalu di tengah |

## Mengatur posisi crop

Di `crop.ts`, `CROP_X` mengatur posisi kiri potongan 108×108 untuk setiap `id` adegan: `0` = paling kiri, `42` = tengah, `84` = paling kanan. Saat ganti adegan, posisinya bergeser halus selama 1,2 detik.
