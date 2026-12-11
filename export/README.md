# Ekspor music video ke MP4 (1:1)

Script `export-video.js` merender music video di folder `mv/` frame demi frame, meng-crop jadi persegi 1:1, lalu menggabungkannya dengan lagumu menjadi file MP4. Hasilnya cocok untuk Instagram dan TikTok.

Script ini **tidak mengubah file lain** di repo. Ia hanya membaca kode di `mv/`, jadi kalau adegannya kamu ubah, hasil ekspornya ikut berubah.

## 1. Pasang Node.js dan ffmpeg (sekali saja)

Di Mac, lewat [Homebrew](https://brew.sh):

```bash
brew install node ffmpeg
```

Cek dengan `node --version` (minimal v18) dan `ffmpeg -version`.

## 2. Ekspor

Jalankan dari folder utama repo (`pixel-music-visualizer`):

```bash
node export/export-video.js ~/Music/lagu-ku.mp3 music-video.mp4
```

Hasilnya `music-video.mp4`, ukuran 1080×1080, 30 fps, dengan lagu. Lama prosesnya kira-kira sepanjang lagu atau lebih cepat. Progresnya tampil di Terminal.

### Tes potongan pendek dulu

Sebelum ekspor penuh, coba potongan pendek untuk mengecek framing dan sinkronisasi:

```bash
# 10 detik mulai dari 01:36 (adegan koi)
node export/export-video.js ~/Music/lagu-ku.mp3 tes.mp4 --start 96 --duration 10
```

### Opsi

| Opsi | Default | Keterangan |
|---|---|---|
| `--size` | `1080` | Sisi video. Paling tajam di kelipatan 108: `540`, `1080`, `2160` |
| `--fps` | `30` | Frame per detik (`24`, `30`, `60`) |
| `--start` | `0` | Mulai dari detik ke- |
| `--duration` | sampai lagu habis | Lama ekspor (detik) |
| `--crop` | `auto` | `auto` = posisi crop mengikuti adegan, `center` = selalu di tengah |

## Mengatur posisi crop

Kanvas aslinya 192×108 (16:9). Untuk 1:1, script mengambil potongan 108×108. Posisi kirinya per adegan diatur di `CROP_X` dalam `export-video.js`:

```js
const CROP_X = {
  intro: 42, closeup: 50, walk: 38, toLight: 40, river: 52, drink: 26, koi: 46,
  ride: 38, log: 43, logViz: 43, rideNight: 38, converge: 42, mbox: 46, outro: 46,
};
```

`0` = paling kiri, `84` = paling kanan, `42` = tengah. Saat ganti adegan, posisi crop bergeser halus selama 1,2 detik.

## Kenapa tidak direkam dari browser?

Merekam layar sambil diputar sering menghasilkan frame yang tersendat. Script ini merender setiap frame tepat pada waktunya, jadi hasilnya mulus dan selalu sinkron dengan lagu. Gambarnya juga diperbesar tanpa blur (nearest neighbor), jadi pixel-nya tetap tajam.
