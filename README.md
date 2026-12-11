# Pixel Music Visualizer

Visualizer musik bergaya **lukisan pixel art** yang bergerak mengikuti lagu. Dibuat dengan HTML, Canvas, dan Web Audio API, tanpa library dan tanpa proses build.

![Preview tema Malam dan Senja](docs/preview.png)

## Isi repo

| File | Isi |
|---|---|
| `index.html` | Visualizer utama: pemandangan kota di tepi danau (tema **Malam** dan **Senja**) |
| `mv/index.html` | **Music video** Princess & Rusa: 9 adegan + transisi, sinkron dengan lagu 04:28 |
| `forest.html` | **Fairy Forest**: princess di hutan malam dengan kupu-kupu bercahaya, demo musik dreamy |
| `ascii.html` | Versi sederhana: equalizer **ASCII** dan bar **pixel** |
| `docs/` | Gambar preview untuk README |

## Cara menjalankan

### Cara cepat
Klik dua kali `index.html` untuk membukanya di Chrome atau Firefox.

### Lewat local server (disarankan)
Beberapa browser membatasi fitur tertentu untuk halaman yang dibuka langsung dari `file://`. Kalau ada yang tidak jalan, buka lewat server lokal:

```bash
# Python 3
python3 -m http.server 8000

# atau Node.js
npx serve .
```

Lalu buka `http://localhost:8000` (atau alamat yang muncul di terminal).

### Kontrol
- **▶ Play / ⏸ Pause**: memutar demo beat bawaan, atau lagu yang sudah dipilih
- **📁 Pilih lagu**: memuat file audio dari komputer (mp3, wav, ogg, dll.)
- **Tema**: berganti antara Malam dan Senja
- **⛶ Layar penuh**: menampilkan kanvas dalam mode layar penuh

> Browser baru mengizinkan suara setelah pengguna berinteraksi, jadi audio baru mulai setelah tombol Play ditekan.

## Cara kerja

```
audio ──► AnalyserNode (FFT) ──► angka (spektrum, bass/mid/treble, beat) ──► lukisan pixel
```

1. **Analisis audio.** `AnalyserNode` memberi 1024 bin frekuensi dan bentuk gelombang setiap frame. Bin dikelompokkan jadi 32 pita dengan skala logaritmik agar mirip cara telinga mendengar.
2. **Deteksi beat.** Energi bass (sekitar 20–200 Hz) dibandingkan dengan rata-rata bergeraknya. Lonjakan sekitar 30% dianggap sebagai beat.
3. **Render pixel art.** Kanvas berukuran 160×90 piksel diperbesar dengan `image-rendering: pixelated`. Gradasi dan transparansi dibuat dengan *ordered dithering* (matriks Bayer 4×4), dengan palet warna terbatas.

### Elemen yang bereaksi terhadap musik

| Elemen | Dipengaruhi oleh |
|---|---|
| Jendela gedung | Energi pita frekuensi milik tiap gedung |
| Puncak gunung | Spektrum (equalizer tersamar) |
| Halo bulan / matahari | Bass |
| Aurora / awan | Frekuensi tengah (vokal, melodi) |
| Bintang, kilau air | Frekuensi tinggi |
| Kilatan langit, kunang-kunang, bintang jatuh | Beat |
| Riak pantulan danau | Bentuk gelombang suara |

## Fairy Forest (`forest.html`)

![Preview Fairy Forest](docs/forest-preview.png)

Princess, kupu-kupu, daun, dan jamur semuanya dibuat lewat kode (tanpa file gambar). Princess disusun dari bentuk dasar (elips, trapesium, garis) lalu diberi bayangan dan outline otomatis.

| Elemen | Dipengaruhi oleh |
|---|---|
| Kupu-kupu di tangan (cahaya utama) | Bass |
| Kepakan & terang kupu-kupu terbang | Pita frekuensi masing-masing |
| Jamur bercahaya | Frekuensi tinggi |
| Sinar cahaya & kabut | Frekuensi tengah |
| Kunang-kunang | Frekuensi tinggi |
| Percikan dari tiara & tangan, kilau permata | Beat |
| Ayunan rambut & rok | Bass + gerak pelan |

Pencahayaannya memakai *light pass*: tiap piksel dihitung jaraknya ke semua sumber cahaya, lalu cahayanya dibuat bertingkat dengan dithering supaya tetap terasa pixel art.

## Music video (`mv/`, TypeScript)

![Storyboard](docs/mv-storyboard.png)

Music video ditulis dengan TypeScript dan dijalankan lewat [Vite](https://vite.dev).

```bash
npm install      # sekali saja
npm run dev      # buka preview di browser (otomatis ke /mv/)
```

Di halaman itu klik **📁 Pilih lagu**, lalu **▶ Play**. Visual mengikuti waktu lagu, dan bar di bawah kanvas bisa diklik untuk loncat ke adegan mana pun. Setiap kali file disimpan, preview langsung diperbarui.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Preview live di browser |
| `npm run typecheck` | Cek tipe seluruh kode |
| `npm run export -- <lagu.mp3> <hasil.mp4>` | Ekspor video 1:1 (lihat [`export/README.md`](export/README.md)) |

| Waktu | Adegan |
|---|---|
| 00:00–00:17 | 1 · Princess muncul di tengah rumput (gelap) |
| 00:18–00:45 | 2 · Close-up princess menemukan kupu-kupu |
| 00:46–01:04 | 3 · Keluar hutan, bertemu rusa |
| 01:05–01:10 | Transisi · berjalan menuju cahaya |
| 01:11–01:23 | 4 · Menemukan sungai, rusa terlihat |
| 01:24–01:35 | 5 · Dari atas: rusa minum |
| 01:36–01:58 | 6 · Close-up air, ikan koi berputar |
| 01:59–02:20 | 7 · Rusa membawa princess pulang |
| 02:21–02:45 | 8 · Lewat batang kayu, jamur, kunang-kunang |
| 02:46–03:09 | Loop visualizer · tarian kunang-kunang |
| 03:10–03:30 | Loop · perjalanan malam |
| 03:31–03:36 | Transisi · kunang-kunang berkumpul jadi cahaya |
| 03:37–03:59 | 9 · Close-up kotak musik |
| 04:00–04:28 | Penutup · malam turun, fade out |

### Struktur kode

Setiap komponen (mesin gambar, audio, tiap karakter, tiap adegan) ada di file sendiri di `mv/src/`. Peta lengkapnya, plus panduan "mau mengubah apa, buka file mana", ada di [`mv/README.md`](mv/README.md).

### Konsistensi ukuran pixel

Semua adegan memakai kanvas yang sama (192×108). Princess dan rusa dibangun dari bentuk geometris dalam "koordinat desain", lalu dirender di skala yang dibutuhkan: 0,6 untuk shot jauh, 1 untuk shot biasa, 2 untuk close-up. Close-up jadi **lebih detail** (misalnya mata dapat kilau), bukan pixel yang diperbesar.

## Ide pengembangan

- Pemandangan baru (pantai, hutan, kamar lo-fi)
- Sprite buatan sendiri (misalnya dari Aseprite) yang bergerak mengikuti beat
- Input mikrofon
- Ekspor ke video (render offline dengan `librosa` + `ffmpeg`)
