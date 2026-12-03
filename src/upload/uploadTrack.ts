import { titleFromFilename, type MediaFormat } from './rules'

export type TrackTags = {
  title: string | null
  artist: string | null
  album: string | null
  durationSeconds: number | null
}

export type NewTrackRow = {
  id: string
  user_id: string
  title: string
  artist: string | null
  album: string | null
  duration_seconds: number | null
  size_bytes: number
  storage_path: string
}

export type UploadDeps = {
  newId: () => string
  readTags: (file: File, format: MediaFormat) => Promise<TrackTags>
  putFile: (
    path: string,
    file: File,
    onProgress: (fraction: number) => void,
    contentType: string,
  ) => Promise<void>
  removeFile: (path: string) => Promise<void>
  insertRow: (row: NewTrackRow) => Promise<void>
}

/** Galat yang pesannya aman ditampilkan apa adanya kepada pengguna. */
export class UploadError extends Error {}


/**
 * Mengunggah satu file lalu mencatatnya di koleksi.
 * File diunggah lebih dulu, baru barisnya dibuat. Kalau pencatatan gagal, file dihapus lagi
 * supaya tidak ada file tanpa baris. Baris tanpa file tidak pernah terjadi.
 */
export async function uploadTrack(
  file: File,
  userId: string,
  onProgress: (fraction: number) => void,
  deps: UploadDeps,
  format: MediaFormat = { kind: 'audio', ext: 'mp3', contentType: 'audio/mpeg' },
): Promise<NewTrackRow> {
  let tags: TrackTags
  try {
    tags = await deps.readTags(file, format)
  } catch {
    tags = { title: null, artist: null, album: null, durationSeconds: null }
  }

  const id = deps.newId()
  const path = `${userId}/${id}.${format.ext}`

  await deps.putFile(path, file, onProgress, format.contentType)

  const row: NewTrackRow = {
    id,
    user_id: userId,
    // Judul di dalam file video sering tidak berarti, jadi video selalu memakai nama filenya.
    title: (format.kind === 'audio' && tags.title?.trim()) || titleFromFilename(file.name),
    artist: (format.kind === 'audio' && tags.artist?.trim()) || null,
    album: (format.kind === 'audio' && tags.album?.trim()) || null,
    duration_seconds: tags.durationSeconds,
    size_bytes: file.size,
    storage_path: path,
  }

  try {
    await deps.insertRow(row)
  } catch {
    try {
      await deps.removeFile(path)
    } catch {
      // File tertinggal tanpa baris; pembersihan saat halaman Unggah dibuka akan menghapusnya.
    }
    throw new UploadError('File terunggah tetapi gagal dicatat di koleksi. Coba unggah lagi.')
  }

  return row
}
