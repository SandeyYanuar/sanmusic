-- sanmusic: izinkan file video di bucket `tracks`, selain mp3,
-- dan turunkan batas ukuran per file menjadi 20 MB (ditetapkan pemilik).
-- Aturan akses tidak berubah: tiap pengguna hanya menjangkau foldernya sendiri.

update storage.buckets
set file_size_limit = 20971520,
    allowed_mime_types = array[
      'audio/mpeg',
      'video/mp4',
      'video/mpeg',
      'video/x-matroska',
      'video/quicktime',
      'video/x-msvideo',
      'video/webm',
      'video/x-ms-wmv'
    ]
where id = 'tracks';
