# CGS 12.12 — Video Promo Stickman (Three.js)

Video promo vertikal **9:16 (`1080x1920`)** berdurasi ~**28–30 detik** bergaya **stickman / doodle 2D-3D** dengan Three.js, lengkap dengan subtitle di dalam canvas, voiceover (`vo.mp3`), dan fitur rekam langsung dari browser.

## Alur Scene (5 Scene)

1. **Bingung Catatan** — Pemilik usaha kewalahan mencatat penjualan di buku, stok berantakan, dan laporan telat.
2. **12.12 Meledak** — Pengumuman promo spesial 12.12 dari **Cipta Graha Software** dengan konfeti dan efek *camera shake*.
3. **Aplikasi Desktop** — Tampilan modul **Kasir**, **Stok**, dan **Laporan Penjualan** yang rapi dan otomatis.
4. **Diskon 26%** — Penawaran khusus 12.12 dengan animasi badge diskon dan hujan konfeti.
5. **Ajakan Hubungi** — Kartu logo, info kontak (WhatsApp, Instagram, Website), dan perayaan akhir.

---

## Struktur Folder

```text
.
├── README.md
└── p/
    ├── index.html
    ├── main.js
    ├── vo.mp3
    └── img/
        └── cgs logo putih.png
```

---

## Cara Menjalankan

> Jangan membuka `p/index.html` langsung lewat `file://` karena browser memblokir `import` ES module. Jalankan melalui server lokal.

### Opsi 1: Terminal (Python)
```powershell
cd p
python -m http.server 8000
```
Buka di **Chrome** atau **Edge**: `http://localhost:8000`  
*(Tekan `Ctrl + C` di terminal untuk menghentikan server.)*

### Opsi 2: VS Code Live Server
1. Pasang ekstensi **Live Server** di VS Code.
2. Klik kanan `p/index.html` → pilih **Open with Live Server**.

---

## Kustomisasi (`p/main.js`)

Seluruh pengaturan utama berada di objek `CONFIG` pada `p/main.js`:
- `duration`: durasi total video (detik), disesuaikan dengan panjang `vo.mp3` (saat ini `28.1` detik).
- `logo`: path logo CGS (`img/cgs logo putih.png`). Jika file tidak ditemukan, otomatis fallback ke logo teks `"CGS"`.
- `contact`: informasi WhatsApp, Instagram, dan Website.
- `discount`: teks persentase diskon (default `'26%'`).
- `bounds`: timestamp pergantian antar scene `[0, 5.8, 10.5, 18.7, 23.3, 28.1]`.
- `captions`: daftar subtitle `[mulai, selesai, teks]`.
- `hits`: momen efek *flash* putih dan getar kamera.
- `p/vo.mp3`: file voiceover (opsional; tanpa file ini video tetap berjalan tanpa suara).

Tips mencari timestamp yang pas: putar audio, geser slider waktu di panel kanan, lalu baca angka detik yang tampil. Di DevTools console juga tersedia `cgs.seek(12.5)`, `cgs.play()`, dan `cgs.pause()`.

---

## Rekam & Export ke MP4

1. Buka aplikasi di Chrome/Edge, klik **Rekam ke video** (atau tekan **`R`**).
2. Biarkan tab tetap terbuka dan aktif di depan sampai selesai (berpindah tab dapat membuat *frame* tersendat).
3. File **`cgs-1212.webm`** akan terunduh otomatis.
4. Konversi ke **MP4** (siap untuk TikTok, Instagram Reels, YouTube Shorts) menggunakan `ffmpeg`:

```powershell
ffmpeg -i cgs-1212.webm -c:v libx264 -crf 18 -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k cgs-1212.mp4
```

*(Jika `ffmpeg` belum ada di `PATH` Windows, bisa langsung memakai binary `ffmpeg` dari paket Python `imageio_ffmpeg`.)*

---

## Kontrol Interaktif

- **`Space`** : Play / Pause
- **Panah Kiri / Kanan** : Geser waktu ±1 detik
- **`R`** : Mulai rekam video
- **`O`** : Aktifkan/matikan kamera Orbit bebas (mode debug)
- **Klik kepala stickman** : Efek *poke* / colek

---

## Mode Offline

Secara default, `p/index.html` memuat Three.js dari CDN (`three@0.186.0`). Untuk menjalankan secara offline:

1. Install paket di dalam folder `p/`:
   ```powershell
   cd p
   npm i three@0.186.0
   ```
2. Ubah `importmap` di `p/index.html`:
   ```json
   {
     "imports": {
       "three": "./node_modules/three/build/three.module.js",
       "three/addons/": "./node_modules/three/examples/jsm/"
     }
   }
   ```

---

## Dokumentasi Prompt yang Digunakan

### Prompt 1 — Perencanaan Alur & Script Voiceover (ElevenLabs)
```text
/threejs-skills-main:threejs-animation /animation-skills:stick-figure
Tolong buatkan video berdurasi 30 detik yang sudah dilengkapi subtitle, dengan tema promo diskon 12.12 pada Cipta Graha Software (diskon spesial 26%).
Tuliskan alur ceritanya terlebih dahulu, lalu buatkan script voiceover untuk ElevenLabs.
```

### Prompt 2 — Pembuatan Kode Animasi Three.js Stickman
```text
/threejs-skills-main:threejs-asset-pipeline /threejs-skills-main:threejs-interaction /threejs-skills-main:threejs-textures /threejs-skills-main:threejs-animation /animation-skills:stick-figure
Buatkan kode lengkap yang bisa dirender sendiri di VS Code menggunakan Three.js dengan tekstur dan karakter bergaya stickman.
```

---

## Upload / Commit ke GitHub

```powershell
git init
git add .
git commit -m "Initial commit: CGS 12.12 stickman promo video (Three.js)"
git branch -M main
git remote add origin https://github.com/vibecoder-ahhacc/Animasi-Stickman-Claude.git
git push -u origin main
```
