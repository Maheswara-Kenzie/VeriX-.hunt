<div align="center">

<img width="100%" src="banner.svg" alt="VeriX .hunt — game tebak kata sosial">

![Platform](https://img.shields.io/badge/Platform-Web-0F766E?style=flat-square)
![Pemain](https://img.shields.io/badge/Pemain-3%E2%80%9312-FF6B57?style=flat-square)
![Backend](https://img.shields.io/badge/Backend-Tanpa%20server-162024?style=flat-square)
![Deploy](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square)

**VeriX .hunt** adalah game tebak kata sosial untuk dimainkan bersama, bergiliran memakai satu perangkat.

[Fitur](#key-features) · [Tech stack](#tech-stack) · [Mulai](#getting-started) · [Contoh](#usage-example) · [Lisensi](#license-acknowledgments)

</div>

---

<a id="key-features"></a>
## ✨ Key Features

| | Fitur | Keterangan |
| :-: | --- | --- |
| 👥 | **3–12 pemain** | Tambah nama pemain, lalu bagikan perangkat untuk melihat kata rahasia. |
| 🎭 | **Peran rahasia** | Civilian, Undercover, dan Mr. White opsional. |
| 🗂️ | **Kategori kata** | Pilih kategori atau acak dari bank kata lokal. |
| ✉️ | **Amplop rahasia** | Gesek garis sobekan untuk membuka surat berisi peran dan kata pemain. |
| 🗣️ | **Diskusi lisan** | Pemain memberi petunjuk tanpa mengetiknya di aplikasi. |
| 🗳️ | **Dua mode voting** | Voting rahasia bergiliran atau voting terbuka oleh host. |
| 🏆 | **Skor dan riwayat** | Skor sesi dan hingga tujuh sesi terakhir tersimpan di browser. |
| 🌗 | **Tema terang dan gelap** | Pilihan tema tersimpan di perangkat. |

<a id="tech-stack"></a>
## 🧰 Tech Stack

| Teknologi | Penggunaan |
| --- | --- |
| HTML, CSS, JavaScript | Antarmuka web dan logika game di sisi klien. |
| Tailwind CSS 3 | Styling dengan build lokal. |
| JSON | Bank kata kategori di `public/bank-kata-undercover.json`. |
| localStorage | Menyimpan game aktif, nama, tema, skor, dan riwayat di perangkat. |
| Vercel | Hosting statis opsional. |

## 🖥️ System Prerequisites

- Node.js dan npm untuk memasang dependensi serta build.
- Python 3 jika ingin menyajikan hasil build secara lokal lewat `http.server`.
- Browser modern untuk memainkan game.

## 🔐 Environment Variables

Tidak ada environment variable yang diperlukan. Aplikasi berjalan tanpa backend, akun, atau API key.

<a id="getting-started"></a>
## 🚀 Getting Started

Pasang dependensi dan build situs:

```bash
npm install
npm run build
```

Jalankan hasil build secara lokal:

```bash
python -m http.server 8000 -d dist
```

Buka `http://localhost:8000`.

Untuk pengembangan stylesheet, jalankan `npm run dev` di terminal pertama dan `python -m http.server 8000` dari folder proyek di terminal kedua.

### Deploy ke Vercel

1. Push proyek ke GitHub, lalu import repository di Vercel.
2. Pilih **Other** sebagai Framework Preset dan `./` sebagai Root Directory.
3. Atur Build Command ke `npm run build` dan Output Directory ke `dist`.
4. Gunakan Install Command `npm install`, lalu pilih **Deploy**.

<a id="usage-example"></a>
## 🎮 Usage Example

1. Buka aplikasi dan pilih kategori kata.
2. Tambahkan minimal tiga nama pemain, lalu atur peran dan mode voting.
3. Oper perangkat. Tiap pemain membuka amplop rahasia sendiri.
4. Beri petunjuk secara lisan, lalu pilih pemain untuk dikeluarkan lewat voting.
5. Ulangi ronde sampai ada pemenang. Hasil akhir dan skor tampil setelah game selesai.

Jika voting seri, tidak ada pemain yang tersingkir pada ronde itu. Mr. White dapat menebak kata Civilian setelah tersingkir; tebakan benar membuat Mr. White menang.

## 🔑 Demo Credentials

Tidak ada kredensial demo atau proses login. Buka aplikasi untuk mulai bermain.

<a id="license-acknowledgments"></a>
## 📄 License & Acknowledgments

**Lisensi:** repositori belum menyertakan file `LICENSE`, jadi ketentuan penggunaan dan redistribusi belum dinyatakan.

**Acknowledgments:** Tailwind CSS; Plus Jakarta Sans dan Material Symbols melalui Google Fonts.

## 📁 Struktur Proyek

```text
VeriX-.hunt/
├── README.md
├── banner.svg
├── index.html
├── public/
│   ├── avatar.png
│   └── bank-kata-undercover.json
├── src/
│   ├── components/              # Komponen bersama
│   ├── js/                      # Penyimpanan, tema, dan bank kata
│   ├── logic/                   # Logika permainan
│   ├── screens/                 # Layar permainan
│   └── styles/input.css         # Sumber stylesheet Tailwind
├── scripts/                     # Build dan pemeriksaan proyek
└── dist/                        # Hasil build untuk deploy
```
