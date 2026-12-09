<div align="center">

<img width="100%" src="banner.svg" alt="VeriX .hunt — game tebak kata sosial">

![Platform](https://img.shields.io/badge/Platform-Web-0F766E?style=flat-square)
![Pemain](https://img.shields.io/badge/Pemain-3%E2%80%9312-FF6B57?style=flat-square)
![Backend](https://img.shields.io/badge/Backend-Tanpa%20server-162024?style=flat-square)
![Deploy](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square)

**VeriX .hunt** adalah game tebak kata sosial untuk dimainkan bersama, bergiliran memakai satu perangkat.

[Fitur](#fitur) · [Alur permainan](#alur-permainan) · [Mulai cepat](#mulai-cepat) · [Deploy ke Vercel](#deploy-ke-vercel) · [Struktur proyek](#struktur-proyek)

</div>

---

## Fitur

| Fitur | Keterangan |
| --- | --- |
| 3–12 pemain | Tambah nama pemain, lalu bagikan perangkat untuk melihat kata rahasia. |
| Peran rahasia | Civilian, Undercover, dan Mr. White opsional. |
| Kategori kata | Pilih kategori atau acak dari bank kata lokal. |
| Amplop rahasia | Gesek garis sobekan untuk membuka surat berisi peran dan kata pemain. |
| Diskusi dan voting | Petunjuk disampaikan lisan. Pilih voting rahasia bergiliran atau voting terbuka oleh host. |
| Skor dan riwayat | Simpan skor sesi dan hingga tujuh sesi terakhir di browser. |
| Tema terang dan gelap | Pilihan tema tersimpan di perangkat. |

## Alur permainan

1. Tambahkan 3–12 pemain dan pilih kategori kata.
2. Atur jumlah Undercover, Mr. White, dan mode voting.
3. Oper perangkat. Setiap pemain membuka amplop rahasianya sendiri.
4. Beri petunjuk secara lisan, lalu lakukan voting untuk menyingkirkan pemain.
5. Lanjutkan ronde sampai Civilian atau pihak penyusup menang.
6. Lihat hasil dan skor sesi. Riwayat permainan tersimpan di perangkat.

Jika voting seri, tidak ada pemain yang tersingkir pada ronde itu. Mr. White dapat menebak kata Civilian setelah tersingkir; tebakan benar membuat Mr. White menang.

## Mulai cepat

**Persyaratan:** Node.js, npm, dan Python 3 untuk menjalankan server lokal.

Pasang dependensi dan buat hasil build:

```bash
npm install
npm run build
```

Jalankan hasil build di server lokal:

```bash
python -m http.server 8000 -d dist
```

Buka `http://localhost:8000`.

Untuk mengembangkan stylesheet, jalankan `npm run dev` di terminal pertama dan `python -m http.server 8000` dari folder proyek di terminal kedua.

## Deploy ke Vercel

1. Push proyek ke GitHub, lalu import repository di Vercel.
2. Pilih **Other** sebagai Framework Preset dan `./` sebagai Root Directory.
3. Isi Build Command `npm run build` dan Output Directory `dist`.
4. Gunakan Install Command `npm install`, lalu pilih **Deploy**.

VeriX .hunt berjalan sebagai situs statis. Server, akun, dan environment variable tidak diperlukan.

## Struktur proyek

```text
VeriX-.hunt/
├── banner.svg                   # Banner README
├── index.html                   # Beranda
├── public/
│   ├── avatar.png
│   └── bank-kata-undercover.json
├── src/
│   ├── components/              # Komponen bersama
│   ├── js/                      # Penyimpanan, tema, bank kata
│   ├── logic/                   # Logika permainan
│   ├── screens/                 # Layar permainan
│   └── styles/input.css         # Sumber stylesheet Tailwind
├── scripts/                     # Build dan pemeriksaan proyek
└── dist/                        # Hasil build untuk deploy
```
