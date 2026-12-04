# sanmusic — Perpustakaan Musik Pribadi

**Demo: [sanmusic.vercel.app](https://sanmusic.vercel.app)** (butuh akun untuk masuk)

Aplikasi web untuk menyimpan koleksi MP3 dan video milik sendiri, lalu memutarnya dari HP atau laptop. Setiap pengguna hanya bisa melihat dan memutar berkas yang ia unggah sendiri.

## Tangkapan layar

| Halaman masuk | Unggah | Pengaturan suara |
|---|---|---|
| ![Halaman masuk](screenshots/masuk.jpg) | ![Halaman unggah MP3 dan video](screenshots/unggah.jpg) | ![Pengaturan suara: preset, equalizer, dan kecepatan putar](screenshots/suara.jpg) |

## Fitur

- Masuk dan keluar dengan Supabase Auth; semua halaman butuh login.
- Unggah banyak berkas sekaligus dengan antrean, penunjuk kemajuan, dan pemeriksaan jenis serta ukuran berkas (maksimal 20 MB per berkas).
- Judul, artis, dan album dibaca otomatis dari metadata MP3.
- Halaman Koleksi dengan bagian MP3 dan Video: cari, urutkan, ubah keterangan, dan hapus.
- Pemutar musik yang tetap tampil saat berpindah halaman, layar pemutar penuh, antrean putar, dan pengaturan suara.
- Halaman tonton untuk video.
- Aturan akses per pengguna (Row Level Security) untuk data dan berkas di penyimpanan.

## Teknologi

React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Supabase (Postgres, Auth, Storage), Vitest, Testing Library, oxlint.

## Menjalankan di komputer lokal

Butuh Node.js 20+ dan sebuah proyek Supabase.

```bash
npm install
cp .env.example .env    # isi alamat proyek dan kunci publik Supabase
npm run dev
```

Skema basis data dan aturan aksesnya ada di `supabase/migrations/`.

## Pengujian

```bash
npm test             # uji unit dan komponen
npm run lint
npm run uji:akses    # uji aturan akses terhadap proyek Supabase asli (butuh akun uji di .env)
```

## Struktur

```
src/pages/     halaman: Login, Koleksi, Unggah, pemutar penuh, tonton video
src/player/    pemutar, antrean putar, dan pengaturan suara
src/upload/    antrean unggah, aturan berkas, dan penyimpanan
src/auth/      sesi login dan penjaga rute
supabase/      migrasi skema dan aturan akses
docs/          rancangan dan rencana pembangunan
```

## Batasan

Tidak ada pendaftaran akun dari dalam aplikasi (akun dibuat lewat skrip), tidak ada berbagi ke pengguna lain, dan tidak mengambil audio dari sumber luar.
