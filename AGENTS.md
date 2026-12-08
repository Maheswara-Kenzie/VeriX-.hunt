# AGENTS.md

Panduan permanen untuk agent coding di proyek **VeriX .hunt** (game tebak kata sosial "Undercover", web, satu perangkat dioper bergiliran). Baca file ini di awal setiap sesi. Jika ada konflik dengan permintaan di chat, permintaan di chat menang, tapi tanyakan dulu jika ragu.

## Cara kerja (wajib)
- **Tanya dulu, jangan memutuskan sendiri** untuk hal desain, aturan main, tampilan, data, atau stack. Ajukan 2-3 opsi dengan trade-off singkat, tunggu pilihan pemilik proyek.
- **Hemat token:** jangan membaca seluruh codebase. Cari dengan Grep/Glob, baca hanya bagian relevan, jangan membaca ulang file yang sudah dibaca. Jawaban singkat, tanpa pengulangan.
- Perubahan sekecil dan serapi mungkin. Ikuti gaya kode dan penamaan yang sudah ada.
- Jangan menambah dependency, refactor di luar permintaan, atau commit tanpa izin. Pengecualian yang sudah disetujui: Tailwind CSS (build lokal) dan `playwright-core` hanya sebagai devDependency untuk uji browser.
- Jalankan build/lint/uji sekali di akhir pekerjaan, bukan di setiap langkah.
- Bahasa komunikasi dan teks antarmuka: **Indonesia**.

## Tentang game
Untuk 3-12 pemain, tatap muka. Tiap pemain diam-diam mendapat satu kata. Mayoritas (**Civilian**) mendapat kata yang sama, minoritas (**Undercover**) mendapat kata mirip tapi berbeda dan tidak tahu katanya berbeda. Opsional **Mr. White** tidak mendapat kata dan berpura-pura. Tiap ronde: pemain bergiliran memberi petunjuk (diucapkan lisan), lalu voting menyingkirkan satu pemain, sampai ada pihak menang.

## Referensi desain (prototipe Stitch)
- Folder `HTML-Fam/` berisi 8 layar prototipe HTML dari Stitch: beranda, kategori, setup-pemain, kartu-rahasia, diskusi-voting, papan-skor, aturan, history. Gunakan **hanya sebagai referensi tampilan** (tata letak, gaya, teks, komponen). Bukan sumber logika dan bukan struktur proyek final.
- Baca hanya file layar yang sedang dikerjakan. Jangan membaca semua sekaligus.
- Jangan menyalin mentah. Hal di prototipe yang WAJIB dibenahi saat porting:
  - Skrip tema, simpan-data, dan render diduplikasi di tiap halaman. Satukan menjadi modul bersama.
  - Nama merek di prototipe "SamarKata" (hampir semua layar). Ganti semuanya menjadi **VeriX .hunt**, termasuk judul halaman, teks, dan kunci penyimpanan.
  - Skema bank kata prototipe (`civilian/undercover` tetap, bank cadangan sendiri) diganti ke `bank-kata-undercover.json` (skema a/b) dengan penentuan kata Civilian diacak.
  - Layar prototipe memuat Tailwind lewat CDN runtime (sebagian lewat mirror sementara milik Stitch). Ganti dengan Tailwind build lokal.
  - Data demo (nama Raka, Nadia, dst.) di dalam skrip hanya contoh. Jangan dibawa ke produk.
  - Penyimpanan data prototipe tidak diberi nomor versi. Tambahkan sesuai aturan.
  - Prototipe hanya memakai satu breakpoint (`md:`). Desktop harus dirancang ulang sebagai bento grid (lihat Keputusan final).
- Prototipe memuat hal yang belum disetujui pemilik proyek (lihat daftar bertanda "usulan Stitch" di "Belum diputuskan"). Jangan anggap itu keputusan final.

## Keputusan final (jangan diubah tanpa izin)
**Platform dan merek**
- Web, mobile-first, satu perangkat dioper bergiliran (utamanya HP). Tanpa server, akun, atau online. Logika sepenuhnya di klien.
- Setiap perpindahan layar, termasuk back/forward browser, mengatur scroll window dan elemen scroll dalam ke posisi paling atas secara instan; gunakan `history.scrollRestoration = 'manual'`.
- Nama game: **VeriX .hunt**.
- **Responsive:** HP dan desktop punya tata letak sendiri yang menyesuaikan perangkat (bukan sekadar layout HP yang diperlebar atau ditengahkan). Di desktop gunakan **bento grid layout**. Susunan kotak per layar dan breakpoint diusulkan agent per layar, lalu disetujui pemilik proyek.
- Tidak boleh ada scroll horizontal pada ukuran layar mana pun. Jangan gunakan `100vw` atau `-100vw` untuk menjulurkan elemen keluar viewport.
- Styling: **Tailwind CSS dengan build lokal** (bukan CDN runtime). Font (Plus Jakarta Sans) dan ikon (Material Symbols) tetap dimuat dari CDN.

**Pemain dan peran**
- 3-12 pemain. Input nama: tambah, hapus, ubah. Validasi: tidak kosong, tidak kembar, panjang dibatasi.
- Host mengatur jumlah Undercover dan Mr. White (toggle aktif/nonaktif: 0 atau 1) sebelum mulai. Jika Mr. White aktif, minimal 4 pemain agar Civilian tetap mayoritas.
- Saran otomatis jumlah Undercover: 3–5 pemain = 1 UC, 6–8 pemain = 2 UC, 9–12 pemain = 3 UC. Host boleh mengubah dalam batas adil (Civilian tetap mayoritas).

**Bank kata**
- Sumber: `bank-kata-undercover.json` (kategori, lalu pasangan a/b). Dipisah dari kode logika. Kata baru ditambah lewat data saja.
- Pasangan kata dari prototipe Stitch sudah **digabungkan ke JSON** (skema a/b, tanpa duplikat): Rendang/Semur, Warkop/Kafe, Koki/Barista, Bantal/Guling, Komik/Novel. Bank sekarang 67 pasangan. Jangan menggabungkan ulang dari prototipe.
- Host memilih satu kategori atau "Acak (semua kategori)" di layar `kategori.html` yang terpisah dari Setup.
- Tiap game: pilih satu pasangan acak, lalu **acak** mana yang jadi kata Civilian. Hindari pasangan berulang dalam satu sesi selama masih ada pilihan lain.
- Jika `bank-kata-undercover.json` gagal dimuat: tampilkan pesan error yang jelas beserta tombol "Coba lagi" (tanpa bank cadangan di kode).
- Tidak ada input kata manual oleh pemain.

**Layar kata rahasia dan keamanan state**
- Alur per pemain: layar "Serahkan ke [nama]", ketuk kartu untuk buka, ketuk lagi untuk tutup, lalu layar penyerahan ke pemain berikutnya.
- Kartu Mr. White berukuran dan berlayout sama dengan kartu lain agar tidak membocorkan peran.
- State game yang sedang berjalan **tetap disimpan di localStorage**, tapi data peran dan kata **disamarkan (dikodekan, bukan enkripsi sungguhan)** agar tidak terbaca sekilas di DevTools. Risiko pembacaan lewat DevTools diterima.
- Refresh atau tombol back **selalu menampilkan kartu dalam keadaan tertutup** ("Serahkan ke [nama]"). Kata/peran hanya tampil setelah pemain mengetuk kartu. Tidak boleh ada layar yang menampilkan kata/peran pemain lain karena back, refresh, atau riwayat navigasi (gunakan `history.replaceState` saat berpindah dari kartu rahasia).
- Di tengah game tersedia tombol keluar ke Beranda (dengan konfirmasi). Refresh di layar selain kartu rahasia memulihkan fase game yang sedang aktif.

**Penyimpanan data**
- Semua kunci localStorage berawalan **`verix_`** (bukan `samarkata_`). Tanpa migrasi karena belum ada pengguna lama.
- Semua data tersimpan diberi nomor versi dan aman jika localStorage tidak tersedia atau datanya rusak (game tetap jalan tanpa crash).

**Layar History**
- Layar History **dipertahankan** (keputusan awal "tanpa riwayat permanen" dicabut).
- Riwayat menyimpan **7 sesi terakhir** di perangkat. Sesi terlama otomatis terhapus saat melewati batas.
- Dua tombol terpisah, masing-masing dengan konfirmasi sebelum dijalankan:
  1. **Hapus riwayat**: hanya mengosongkan daftar riwayat sesi. Skor sesi, game aktif, nama pemain tersimpan, dan tema tidak disentuh.
  2. **Reset semua data**: menghapus riwayat, skor sesi, game aktif, nama pemain tersimpan, dan tema (kembali ke awal).

**Layar Aturan & Peran**
- Dipertahankan sebagai **halaman sendiri**, diakses dari navigasi seperti di prototipe.

**Ronde dan voting**
- Pembicara pertama tiap ronde dipilih acak, **bukan Mr. White** pada ronde 1, lalu berlanjut searah jarum jam.
- Petunjuk **diucapkan lisan**, aplikasi tidak menerima ketikan petunjuk. Aplikasi hanya menampilkan urutan giliran bicara (pemain tersingkir dilewati).
- Voting dipilih host di awal: **Mode A** rahasia bergiliran di HP (hasil dihitung otomatis), **Mode B** diskusi lisan lalu satu orang menunjuk yang tersingkir dengan konfirmasi.
- Jika hasil voting seri: tidak ada pemain yang gugur, game berlanjut ke ronde berikutnya.

**Saat tersingkir**
- Peran langsung diungkap. Kata pemain tersingkir **tidak** ditampilkan sampai akhir game.
- Jika yang tersingkir Mr. White, ia punya satu kesempatan menebak kata Civilian dengan **mengetik di kolom tebakan teks** (normalisasi kapitalisasi & spasi): benar berarti Mr. White menang, salah berarti game lanjut.

**Syarat menang (standar & kasus tepi)**
- Civilian menang jika semua Undercover dan Mr. White tersingkir.
- Penyusup (Undercover + Mr. White) menang bersama jika jumlah mereka yang hidup >= Civilian yang tersisa (termasuk kasus 3 pemain: 1 Civilian + 1 Undercover + 1 Mr. White). Jika tersisa 2 Civilian + 1 penyusup, game tetap lanjut.
- Mr. White menang jika menebak kata Civilian dengan benar.
- Akhir game menampilkan: pemenang, peran semua pemain, kedua kata.

**Papan skor sesi**
- Aturan poin pemenang: Civilian = 2, Undercover = 4, Mr. White = 6, ditambah **+1** untuk pemain di pihak pemenang yang masih hidup di akhir game.

**Gaya visual, teks, dan bento grid desktop**
- Tema terang & gelap dengan tombol ganti tema tersimpan di `localStorage`, font Plus Jakarta Sans, ikon Material Symbols, palet warna Koral & Hijau Teal, serta wordmark teks `VeriX .hunt`.
- Teks antarmuka mengikuti prototipe `HTML-Fam/` apa adanya dengan mengganti semua penyebutan `SamarKata` menjadi `VeriX .hunt`.
- Bento grid desktop (`lg: 1024px+`, `max-w-6xl`):
  1. Beranda (`index.html`): bento 2×2 (hero & CTA di kiri, ringkasan aturan di kanan atas, akses Riwayat/Aturan/Tema di kanan bawah).
  2. Kategori (`kategori.html`): 3 kolom (kartu Acak + grid kategori di kiri/tengah, panel ringkasan & Lanjut *sticky* di kanan).
  3. Setup (`setup-pemain.html`): 2 kolom 7:5 (daftar pemain di kiri, peran & voting + mulai di kanan).
  4. Kartu Rahasia (`kartu-rahasia.html`): 2 kolom 5:7 (status giliran & keluar di kiri, kartu `max-w-sm` di kanan).
  5. Diskusi & Voting (`diskusi-voting.html`): 2 kolom 7:5 (daftar pemain & urutan bicara di kiri, panel aksi voting/tebakan/hasil & info ronde di kanan).
  6. Papan Skor (`papan-skor.html`): 2 kolom 5:7 (banner pemenang, kedua kata & aksi di kiri, papan skor & daftar peran di kanan).
  7. Aturan (`aturan.html`): 3 kartu peran di baris atas + 2:1 (alur bermain vs syarat menang & voting) di baris bawah.
  8. History (`history.html`): 2 kolom 8:4 (daftar 7 sesi di kiri, statistik & tombol Hapus Riwayat / Reset Semua Data di kanan).

**Fitur tambahan yang disetujui**
1. Kategori kata + pilihan kategori.
2. Nama pemain terakhir tersimpan di localStorage (tunduk pada aturan "Penyimpanan data").
3. Papan skor antar game dalam satu sesi, dengan tombol "Main lagi, pemain sama".
4. Layar History dan Aturan & Peran (lihat di atas).

**Tidak termasuk (jangan dibuat)**
Timer diskusi, audio/musik, getar, mode online, akun/login, input kata manual, riwayat di server atau lintas perangkat.

## Belum diputuskan (tanyakan, jangan diputuskan sendiri)
_Semua poin Fase 0 telah diputuskan._

## Stack dan struktur (isi setelah diputuskan)
- Styling: Tailwind CSS build lokal (`src/css/input.css` → `dist/styles.css`). Font (Plus Jakarta Sans) & ikon (Material Symbols) via CDN.
- Struktur proyek: Halaman HTML terpisah (MPA, 8 halaman di root) + modul ES bersama (`src/js/`).
- Perintah: install `npm install` | dev `npm run dev` | build `npm run build` | lint `npm run lint` | uji logika `npm test` | uji layout `npm run uji:layout` | uji navigasi `npm run uji:navigasi`

## Standar kode
- Logika game (pembagian peran, voting, syarat menang) **dipisah dari tampilan** supaya mudah diuji.
- Tulis uji sederhana untuk logika inti (pembagian peran, penentuan pemenang, kasus tepi) jika stack memungkinkan, tanpa dependency berat.
- State game satu sumber kebenaran. Bersihkan timer dan listener saat pindah layar.
- Seluruh akses localStorage lewat satu modul penyimpanan (kunci `verix_`, nomor versi, penanganan error, penyamaran data peran/kata). Tidak ada akses langsung tersebar di tiap layar.
- Responsive berbasis perangkat: pakai breakpoint dan satuan relatif (rem, %, clamp, minmax) agar ukuran kartu, tombol, font, dan jarak menyesuaikan HP, tablet, dan desktop. Hindari ukuran piksel tetap yang merusak di layar lain.
- Verifikasi minimal di 360 px, 430 px, 1280 px, dan 1440 px. Tidak ada overflow, teks terpotong, atau elemen tumpang tindih. Target sentuh di HP tetap nyaman (tidak mengecil).
- Layar kata rahasia wajib aman dan nyaman di semua ukuran: kartu tidak boleh terlalu kecil di desktop atau terlalu besar sampai kata terbaca dari samping.
- Setelah transisi layar, tidak boleh ada overlay atau `pointer-events`/`inert` yang tertinggal sehingga tombol tidak bisa diklik.

## Definisi selesai
- Satu game penuh bisa dimainkan: input nama sampai pemenang dan papan skor, untuk 3 dan 12 pemain, dengan dan tanpa Mr. White, kedua mode voting.
- Refresh dan back di setiap tahap tidak pernah menampilkan kata/peran pemain lain, dan kartu selalu kembali tertutup.
- Data peran/kata di localStorage tidak terbaca polos.
- History menyimpan paling banyak 7 sesi, tombol "Hapus riwayat" dan "Reset semua data" bekerja sesuai cakupan masing-masing dan meminta konfirmasi.
- Tidak ada sisa nama "SamarKata" atau kunci `samarkata_` di kode, teks, maupun judul halaman.
- Kasus tepi syarat menang sesuai aturan yang disetujui.
- Tampilan sesuai perangkat di 360, 430, 1280, dan 1440 px untuk semua layar (beranda, kategori, setup, kartu rahasia, ronde/voting, tersingkir, akhir game, papan skor, aturan, history), desktop berupa bento grid.
- Tidak ada error console. Build dan lint (jika ada) lulus.

## Format laporan
Setelah tiap tahap, maksimal 5 baris: (1) apa yang berubah, (2) file yang disentuh, (3) cara menguji secara manual, (4) hal yang butuh keputusan pemilik proyek.
