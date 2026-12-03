# Rancangan: Perpustakaan MP3 Pribadi (sanmusic)

Tanggal: 2026-11-30
Status: menunggu persetujuan pemilik proyek

Keterangan tanda: **[Diputuskan pemilik]** berarti pemilik proyek yang memilihnya dalam percakapan. **[Usulan perancang]** berarti pilihan perancang yang belum dikonfirmasi pemilik dan boleh dikoreksi.

## 1. Maksud dan alasan

Sebuah aplikasi web tempat seseorang menyimpan koleksi mp3 miliknya dan memutarnya dari perangkat mana pun.

- **[Diputuskan pemilik]** Aplikasi ini hanya dipakai pemilik sendiri: satu akun, dan harus masuk untuk membukanya.
- **[Diputuskan pemilik]** Koleksinya muat di paket gratis untuk saat ini (di bawah sekitar 200 lagu).
- **[Diputuskan pemilik]** Lagu berasal dari file mp3 yang diunggah pengguna sendiri. Tidak ada pengambilan audio dari sumber luar.
- **[Diputuskan pemilik]** Lagu yang diunggah hanya bisa didengar oleh pengunggahnya. Ini perpustakaan pribadi, bukan layanan publik.

Alasan pemilik menginginkan aplikasi ini (dibanding memakai pemutar yang sudah ada) belum dinyatakan. Perancang menganggap tujuannya adalah punya koleksi sendiri yang bisa diputar di HP dan laptop tanpa memindahkan file secara manual.

## 2. Sasaran, bukan sasaran, dan kegagalan

### Sasaran versi pertama

1. Masuk dan keluar dengan satu akun milik pemilik.
2. Mengunggah satu atau banyak file mp3 sekaligus, dengan penunjuk kemajuan.
3. Melihat koleksi sendiri sebagai daftar, mencarinya, dan mengurutkannya.
4. Memutar lagu dengan kontrol dasar yang tetap terlihat saat berpindah halaman.
5. Mengubah judul, artis, dan album sebuah lagu, serta menghapus lagu.
6. Membuat playlist dan mengatur isinya.
7. Nyaman dipakai di layar HP dan laptop, dan bisa dipasang ke layar utama HP.

### Bukan sasaran (sengaja tidak dibuat)

- Pendaftaran akun dari dalam aplikasi, email konfirmasi, atur ulang kata sandi dari aplikasi, dan jatah ruang per pengguna.
- Berbagi lagu atau playlist dengan orang lain, halaman publik.
- Mengambil atau mengunduh audio dari YouTube atau sumber luar lain.
- Format selain mp3, dan konversi format di server.
- Memutar tanpa koneksi internet.
- Aplikasi native Android/iOS.
- Lirik, rekomendasi, statistik pemutaran.

### Kegagalan (walaupun aplikasinya "jalan")

- Orang yang tidak masuk sebagai pemilik bisa melihat, memutar, atau menghapus file, lewat antarmuka maupun dengan menebak alamat file.
- Orang lain bisa membuat akun sendiri di proyek ini.
- File yang sudah dilaporkan "berhasil diunggah" ternyata tidak tersimpan, atau tersimpan tanpa catatan di koleksi.
- Pemutaran terhenti saat pengguna berpindah halaman di dalam aplikasi.

## 3. Batasan

- Folder proyek masih kosong, belum menjadi repositori git, dan belum ada kode.
- Batas paket gratis Supabase, dicek ke dokumentasi Supabase pada 2026-11-30 lewat pencarian web (halaman harganya sendiri tidak dibuka langsung): penyimpanan file 1 GB per proyek (kira-kira 200 lagu), ukuran per file paling besar 50 MB, basis data 500 MB, dan proyek dijeda kalau aktivitas basis datanya terlalu sedikit selama seminggu. Lalu lintas data bulanan: sumbernya tidak sepakat, 5 GB atau 10 GB (5 GB ter-cache + 5 GB tidak). Anggap 5 GB, kira-kira 1.000 kali putar lagu per bulan.
- **[Usulan perancang]** Penjedaan proyek setelah lama tidak dipakai diterima untuk versi pertama: pemilik mengaktifkannya lagi dari dasbor Supabase. Tidak dibuat tugas penjaga supaya proyek tetap aktif.
- **[Diputuskan pemilik]** Proyek Supabase yang dipakai bernama `mp3`, beralamat `https://odkkxxcdgpktroddelom.supabase.co`. Kunci publiknya belum diberikan dan diperlukan saat membangun. Konektor Supabase untuk proyek ini didaftarkan di `.mcp.json` dengan nama `supabase-mp3` dan belum pernah tersambung; pemilik harus masuk ke akun Supabase satu kali untuk mengaktifkannya.
- Pemilik berbicara dalam bahasa Indonesia. **[Usulan perancang]** Seluruh teks antarmuka berbahasa Indonesia.

## 4. Pendekatan yang dipertimbangkan

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Aplikasi web + Supabase** | Akun, basis data, dan penyimpanan file sudah tersedia. Tidak ada server yang dirawat. Aturan "hanya pemilik" bisa dikunci di tingkat data. | Kapasitas gratis kecil. Bergantung pada satu penyedia. |
| B. Server sendiri (sewaan atau komputer rumah) | Kapasitas sebesar disk. Kendali penuh. | Sekitar $5/bulan. Pemilik harus mengurus server, cadangan, dan keamanan. |
| C. Perangkat lunak jadi (Navidrome, Jellyfin) | Paling cepat untuk sekadar punya pemutar pribadi. | Tetap butuh server sendiri. Tampilan dan fitur tidak bisa dibentuk bebas. |
| Tanpa server (file hanya di perangkat) | Tidak ada biaya. | Dicoret: akun tidak berarti dan koleksi tidak ikut pindah antar-perangkat. |

**[Diputuskan pemilik]** Pendekatan A. Alasan yang disampaikan perancang dan diterima pemilik: paling cepat jadi, tanpa server yang harus dirawat, dan pembatasan akses bisa dikunci di tingkat penyimpanan.

## 5. Rancangan

Semua isi bagian ini adalah **[Usulan perancang]**, kecuali yang ditandai lain.

### 5.1 Teknologi

- Aplikasi satu halaman: React + TypeScript, dibangun dengan Vite, gaya dengan Tailwind CSS. Tidak ada server buatan sendiri, karena Supabase sudah menangani akun, data, dan file. Ini alasan memilih Vite dibanding kerangka yang membawa server sendiri.
- Supabase: Auth (email dan kata sandi), Postgres, Storage.
- Pustaka `music-metadata` di browser untuk membaca tag ID3 saat mengunggah.
- Dipasang sebagai PWA (manifest dan ikon) supaya bisa ditaruh di layar utama HP. Tidak ada penyimpanan lagu untuk mode luring.
- Hosting statis gratis (Vercel atau Netlify).

### 5.2 Layar

```
┌──────────────────────────────────────────────────┐
│ sanmusic        [ Cari di koleksi…    ]   [Akun ▾]│
├───────────┬──────────────────────────────────────┤
│ Koleksi   │  Judul            Artis      Durasi  │
│ Unggah    │  ▶ Lagu satu      Artis A    3:42    │
│           │    Lagu dua       Artis B    4:10    │
│ PLAYLIST  │    Lagu tiga      Artis A    2:58    │
│ + Baru    │                                      │
│ Santai    │                                      │
│ Kerja     │                                      │
├───────────┴──────────────────────────────────────┤
│ ⏮ ⏯ ⏭  Lagu satu — Artis A   ━━━●─────  1:20/3:42 │
└──────────────────────────────────────────────────┘
```

- **Masuk:** email dan kata sandi. Tidak ada halaman daftar atau lupa kata sandi.
- **Koleksi:** daftar semua lagu pengguna. Bisa dicari (judul, artis, album) dan diurutkan. Tiap baris punya menu: ubah keterangan, tambahkan ke playlist, hapus.
- **Unggah:** seret-dan-lepas atau pilih file, boleh banyak sekaligus. Tiap file menampilkan kemajuan dan hasil (berhasil atau alasan gagal). Juga menampilkan total ruang yang sudah terpakai dibanding batas paket gratis, supaya pemilik tahu kapan hampir penuh.
- **Playlist:** daftar lagu dalam playlist, bisa diurutkan ulang, lagu bisa dikeluarkan, playlist bisa diganti nama atau dihapus.
- **Bilah pemutar** di bawah, selalu ada: putar/jeda, sebelumnya, berikutnya, geser posisi, volume, acak, ulang. Di HP, sidebar menjadi menu bawah atau laci.
- Kontrol di layar kunci dan tombol media perangkat lewat Media Session API.

### 5.3 Data

Tabel (semua baris dimiliki satu pengguna):

- `tracks`: `id`, `user_id`, `title`, `artist`, `album`, `duration_seconds`, `size_bytes`, `storage_path`, `created_at`
- `playlists`: `id`, `user_id`, `name`, `created_at`
- `playlist_tracks`: `playlist_id`, `track_id`, `position`

File:

- Satu bucket privat. Alamat file: `{user_id}/{track_id}.mp3`.
- Pemutaran memakai alamat bertanda tangan yang berlaku sementara dan diperbarui saat kedaluwarsa. Tidak ada alamat publik.

### 5.4 Aturan akses

- **[Diputuskan pemilik]** Hanya pemilik yang bisa mengakses lagunya.
- Diterapkan di basis data dan penyimpanan, bukan hanya di antarmuka: setiap tabel memakai Row Level Security dengan syarat `user_id` sama dengan pengguna yang masuk, dan kebijakan bucket hanya mengizinkan akses ke folder bernama ID pengguna itu sendiri.

### 5.5 Alur unggah

1. Browser menolak file yang bukan mp3 atau melebihi batas ukuran, sebelum mengunggah.
2. Browser membaca tag ID3 untuk judul, artis, album, dan durasi. Kalau tag kosong, judul diambil dari nama file.
3. File diunggah ke bucket, lalu baris `tracks` dibuat.
4. Kalau salah satu langkah gagal, tidak boleh ada sisa: file tanpa baris atau baris tanpa file harus dibersihkan, dan pengguna diberi tahu file mana yang gagal.

Menghapus lagu menghapus file, baris `tracks`, dan keanggotaannya di semua playlist.

### 5.6 Akun

- **[Diputuskan pemilik]** Hanya pemilik yang memakai aplikasi ini.
- **[Usulan perancang]** Akun pemilik dibuat satu kali secara manual di dasbor Supabase. Pendaftaran baru dimatikan di pengaturan Auth Supabase, sehingga tidak ada orang lain yang bisa membuat akun walaupun mengetahui alamat proyeknya. Kata sandi diganti lewat dasbor.
- **[Usulan perancang]** Kolom `user_id` dan aturan akses per pemilik di 5.3 dan 5.4 tetap dipakai walaupun penggunanya satu. Aturan itulah yang menutup akses bagi orang yang tidak masuk, dan membuat penambahan pengguna di kemudian hari tidak perlu merombak data.
- Tidak ada jatah per pengguna. Batasnya adalah kapasitas paket gratis, yang ditampilkan di layar Unggah.

### 5.7 Pengujian

- Uji akses: pengunjung yang tidak masuk, dan akun uji kedua yang dibuat sementara, tidak bisa membaca baris, memutar file, atau menghapus milik pemilik, termasuk saat alamat filenya diketahui. Pendaftaran akun baru lewat API ditolak.
- Uji alur unggah: file valid, file bukan mp3, file terlalu besar, unggahan terputus di tengah.
- Uji pemutar: lagu tetap berputar saat berpindah halaman, dan lanjut ke lagu berikutnya saat selesai.

### 5.8 Akses ke Supabase dan urutan pengerjaan

- Tabel, kebijakan akses, dan bucket dibuat lewat berkas migrasi bernomor versi yang disimpan di proyek dan dijalankan dengan Supabase CLI. Pemilik perlu membuat proyek Supabase dan masuk ke CLI satu kali. Kalau itu tidak memungkinkan, migrasi yang sama ditempel pemilik ke editor SQL di dasbor.
- "Tanpa server buatan sendiri" di 5.1 berarti tidak ada server terpisah yang dirawat. Pemicu basis data, fungsi basis data, dan Edge Function di dalam Supabase boleh dipakai, karena pembersihan sisa unggahan yang terputus tidak bisa dijamin dari browser saja.
- Urutan pengerjaan: inti dulu (masuk, unggah, pemutaran pribadi dengan uji akses), lalu pengelolaan koleksi, lalu playlist, lalu acak/ulang, kontrol layar kunci, dan pemasangan PWA. Dengan begitu bagian yang sudah diputuskan pemilik selesai lebih dulu, dan usulan perancang bisa dipotong tanpa merusak inti.

## 6. Yang diserahkan ke pembangun

- Susunan komponen dan pengelolaan state di dalam aplikasi.
- Rincian visual (warna, tipografi, ikon), selama mengikuti susunan layar di 5.2.
- Cara membersihkan sisa unggahan yang terputus di tengah.
- Masa berlaku alamat bertanda tangan dan cara memperbaruinya tanpa memutus lagu.
- Apakah sampul album dari tag ID3 ditampilkan. Ini fitur pertama yang boleh dibuang kalau merepotkan.
- Pilihan antara Vercel dan Netlify.

## 7. Keputusan 2026-12-03: tetap pakai login, tiga pengguna

**[Diputuskan pemilik]** Aplikasi tetap dikunci dengan login. Jumlah pengguna menjadi tiga (pemilik dan dua orang lain), masing-masing dengan koleksinya sendiri yang tidak terlihat pengguna lain. Ini mengubah butir "satu akun" di bagian 1 dan 5.6; aturan akses per pengguna di 5.3 dan 5.4 tidak berubah.

- Akun dibuat oleh pemilik (pendaftaran dari aplikasi tetap dimatikan). Email dan kata sandinya dicatat di `.env` atas permintaan pemilik.
- **[Usulan perancang]** Belum ada jatah per pengguna: ketiganya berbagi ruang 1 GB, dan penunjuk ruang di layar Unggah hanya menghitung pemakaian pengguna yang sedang masuk.

## 8. Tidak dipilih: katalog umum tanpa login

Usulan ini dibahas pada 2026-12-03 dan tidak dipilih pemilik, karena lagu yang ditampilkan tanpa login bisa diputar siapa saja di internet. Dicatat sebagai bahan kalau nanti dibuka lagi.

**[Diputuskan pemilik]** Pengunjung tidak perlu login apa pun untuk mendengarkan. Login Google dan unggahan oleh orang lain ditunda.

**[Usulan perancang]**

- Pengunjung membuka sanmusic dan langsung melihat daftar lagu umum. Mereka bisa memutar, memakai layar pemutar penuh, dan pengaturan suara. Mereka tidak bisa mengunggah, mengubah, atau menghapus.
- Pemilik tetap punya akun yang sekarang. Halaman masuknya (`/masuk`) tidak ditautkan dari mana pun. Setelah masuk, pemilik melihat semua lagunya, bisa mengunggah, mengubah, menghapus, dan menentukan lagu mana yang tampil untuk umum.
- Lagu baru menjadi umum kalau pemilik menandainya. Lagu yang sudah ada tetap pribadi sampai ditandai. Alasannya: yang tampil untuk umum bisa diputar siapa saja di internet, jadi harus pilihan sadar per lagu, dan hanya lagu yang pemilik berhak bagikan.
- Data: kolom `is_public` (bawaan `false`) di `tracks`. Aturan akses baru: siapa pun boleh membaca baris dan file lagu yang `is_public`. Menulis tetap hanya pemilik.
- Pemutaran oleh pengunjung memakai jatah lalu lintas data paket gratis (sekitar 5 GB per bulan).

Pendekatan yang dipertimbangkan:

| Pendekatan | Catatan |
|---|---|
| **Tanda umum per lagu** (dipilih) | Tidak ada lagu yang menjadi umum tanpa keputusan pemilik. |
| Semua lagu otomatis umum | Paling sederhana, tetapi lagu berhak cipta yang sudah diunggah langsung tersiar ke umum. |
| Tempat file umum terpisah | File harus dipindah saat statusnya berubah; lebih rumit tanpa manfaat di skala ini. |
