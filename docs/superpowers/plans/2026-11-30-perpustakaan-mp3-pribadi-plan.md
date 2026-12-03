# Rencana Pembangunan: Perpustakaan MP3 Pribadi (sanmusic)

Tanggal: 2026-11-30
Rancangan acuan: `docs/superpowers/specs/2026-11-30-perpustakaan-mp3-pribadi-design.md` (disetujui pemilik 2026-11-30)

Setiap tahap berakhir dengan sesuatu yang bisa dicoba. Tahap 1 sampai 4 adalah inti yang diputuskan pemilik. Tahap 5 sampai 7 adalah usulan perancang dan boleh dipotong atau ditunda tanpa merusak inti.

## Yang diperlukan dari pemilik

| Kapan | Apa |
|---|---|
| Sebelum tahap 1 | Masuk ke konektor `supabase-mp3` (mulai ulang sesi, setujui konektor, `/mcp`, masuk). Kalau gagal, migrasi ditempel manual ke editor SQL di dasbor. |
| Sebelum tahap 1 | Kunci publik proyek `mp3` (dasbor Supabase, Project Settings, API Keys). Kunci ini memang untuk dipakai di browser. Kunci rahasia (`service_role`) jangan diberikan. |
| Tahap 1 | Membuat akun pemilik di dasbor (Authentication, Users, Add user) dengan email dan kata sandi pilihan sendiri. |
| Tahap 8 | Akun hosting (Vercel atau Netlify). |

## Tahap 0. Persiapan proyek

- `git init`, `.gitignore` (termasuk `.env`).
- Kerangka Vite + React + TypeScript, Tailwind CSS, `@supabase/supabase-js`, React Router, Vitest.
- `.env` berisi `VITE_SUPABASE_URL=https://odkkxxcdgpktroddelom.supabase.co` dan kunci publik; `.env.example` tanpa nilai kunci.
- Cek halaman harga Supabase untuk batas paket gratis saat ini (penyimpanan, ukuran file, lalu lintas data, penjedaan) dan catat angkanya di rancangan.

Selesai kalau: `npm run dev` menampilkan halaman kosong berjudul sanmusic, dan `npm test` berjalan.

## Tahap 1. Fondasi data dan akses

- Berkas migrasi di `supabase/migrations/`:
  - tabel `tracks`, `playlists`, `playlist_tracks` sesuai rancangan 5.3;
  - Row Level Security aktif di ketiganya, syarat `user_id = auth.uid()` (untuk `playlist_tracks`, lewat kepemilikan playlist);
  - bucket privat `tracks` dengan batas ukuran file dan jenis `audio/mpeg`;
  - kebijakan bucket: hanya folder bernama ID pengguna sendiri.
- Pendaftaran baru dimatikan di pengaturan Auth.
- Pemilik membuat akunnya di dasbor.

Selesai kalau uji akses lulus:
- tanpa masuk: tidak bisa membaca baris atau file;
- akun uji kedua (dibuat sementara lewat dasbor, dihapus setelah uji): tidak bisa membaca, memutar, atau menghapus milik pemilik, walaupun tahu alamat filenya;
- pendaftaran lewat API ditolak.

## Tahap 2. Masuk dan keluar

- Halaman masuk (email dan kata sandi), pesan galat berbahasa Indonesia.
- Semua halaman lain hanya terbuka setelah masuk; sesi bertahan saat halaman dimuat ulang.
- Tombol keluar di menu akun.
- Kerangka tata letak: bilah atas, sidebar, tempat bilah pemutar.

Selesai kalau: pemilik bisa masuk dan keluar, dan alamat halaman dalam tidak bisa dibuka tanpa masuk.

## Tahap 3. Unggah

- Layar Unggah: seret-dan-lepas atau pilih file, banyak sekaligus.
- Tolak sebelum mengunggah: bukan mp3, atau melebihi batas ukuran.
- Baca tag ID3 (`music-metadata`): judul, artis, album, durasi. Tanpa tag, judul dari nama file.
- Unggah ke `{user_id}/{track_id}.mp3` dengan penunjuk kemajuan per file, lalu buat baris `tracks`.
- Kegagalan tidak meninggalkan sisa (file tanpa baris atau baris tanpa file), dan file yang gagal disebutkan beserta alasannya.
- Tampilkan total ruang terpakai dibanding batas paket.

Selesai kalau: uji unggah lulus untuk file valid, file bukan mp3, file terlalu besar, dan unggahan yang diputus di tengah.

## Tahap 4. Koleksi dan pemutar

- Layar Koleksi: daftar lagu pemilik (judul, artis, album, durasi).
- Bilah pemutar yang tetap ada di semua halaman: putar/jeda, sebelumnya, berikutnya, geser posisi, volume.
- Pemutaran lewat alamat bertanda tangan sementara, diperbarui saat kedaluwarsa tanpa memutus lagu.
- Lanjut otomatis ke lagu berikutnya.

Selesai kalau: lagu yang diunggah di tahap 3 bisa diputar, tetap berputar saat berpindah halaman, dan lanjut ke lagu berikutnya saat habis. **Sampai di sini aplikasi sudah bisa dipakai.**

## Tahap 5. Mengelola koleksi

- Cari (judul, artis, album) dan urutkan.
- Ubah judul, artis, album.
- Hapus lagu: file, baris, dan keanggotaan playlist ikut terhapus, dengan konfirmasi.

## Tahap 6. Playlist

- Buat, ganti nama, hapus playlist.
- Tambah lagu dari Koleksi, keluarkan lagu, urutkan ulang.
- Memutar playlist mengikuti urutannya.

## Tahap 7. Pelengkap pemutar dan HP

- Acak dan ulang.
- Kontrol layar kunci dan tombol media (Media Session API).
- Tata letak HP: sidebar menjadi menu bawah atau laci.
- Manifest dan ikon PWA supaya bisa dipasang ke layar utama.
- Sampul album dari tag ID3, kalau tidak merepotkan.

## Tahap 8. Terbit

- Pasang ke hosting statis dengan variabel lingkungan yang sama.
- Daftarkan alamat situs di pengaturan Auth Supabase.
- Ulangi uji akses tahap 1 terhadap situs yang sudah terbit, lalu coba dari HP: masuk, unggah satu lagu, putar, kunci layar.
