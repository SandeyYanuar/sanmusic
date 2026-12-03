import { supabase, supabasePublishableKey, supabaseUrl } from '../lib/supabase'
import type { MediaFormat } from './rules'
import { UploadError, type NewTrackRow, type TrackTags, type UploadDeps } from './uploadTrack'

const BUCKET = 'tracks'
/** File tanpa baris baru dihapus setelah selama ini, supaya unggahan yang masih berjalan di tab lain tidak ikut terhapus. */
const ORPHAN_MIN_AGE_MS = 60 * 60 * 1000

async function readTags(file: File, media: MediaFormat): Promise<TrackTags> {
  const { parseBlob } = await import('music-metadata')
  const { common, format } = await parseBlob(file, {
    // Menghitung durasi mp3 tanpa kepala perlu membaca seluruh file; untuk video cukup kepalanya.
    duration: media.kind === 'audio',
    skipCovers: true,
  })
  return {
    title: common.title ?? null,
    artist: common.artist ?? null,
    album: common.album ?? null,
    durationSeconds: typeof format.duration === 'number' ? format.duration : null,
  }
}

/** Mengunggah lewat XMLHttpRequest karena supabase-js tidak melaporkan kemajuan unggahan. */
async function putFile(
  path: string,
  file: File,
  onProgress: (fraction: number) => void,
  contentType: string,
) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new UploadError('Sesi berakhir. Masuk lagi lalu ulangi unggahan.')

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${supabaseUrl}/storage/v1/object/${BUCKET}/${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.setRequestHeader('apikey', supabasePublishableKey)
    xhr.setRequestHeader('Content-Type', contentType)
    xhr.setRequestHeader('x-upsert', 'false')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      if (xhr.status === 413) return reject(new UploadError('Ukuran melebihi batas server.'))
      if (/mime type .* is not supported/i.test(xhr.responseText)) {
        return reject(
          new UploadError('Penyimpanan belum mengizinkan jenis file ini. Jalankan dulu migrasi video di Supabase.'),
        )
      }
      if (xhr.status === 401 || xhr.status === 403) {
        return reject(new UploadError('Server menolak unggahan. Masuk lagi lalu ulangi.'))
      }
      reject(new UploadError(`Server menolak unggahan (kode ${xhr.status}).`))
    }
    xhr.onerror = () => reject(new UploadError('Koneksi terputus saat mengunggah.'))
    xhr.onabort = () => reject(new UploadError('Unggahan dibatalkan.'))
    xhr.send(file)
  })
}

async function removeFile(path: string) {
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  if (error) throw error
}

async function insertRow(row: NewTrackRow) {
  const { error } = await supabase.from('tracks').insert(row)
  if (error) throw error
}

export const uploadDeps: UploadDeps = {
  newId: () => crypto.randomUUID(),
  readTags,
  putFile,
  removeFile,
  insertRow,
}

/** Jumlah byte yang sudah dipakai koleksi pengguna yang sedang masuk. */
export async function usedBytes(): Promise<number> {
  const { data, error } = await supabase.from('tracks').select('size_bytes')
  if (error) throw error
  return data.reduce((sum, row) => sum + Number(row.size_bytes), 0)
}

/**
 * Menghapus file di folder pengguna yang tidak punya baris di `tracks`,
 * misalnya sisa unggahan yang tabnya ditutup sebelum sempat dicatat.
 * Mengembalikan jumlah file yang dihapus.
 */
export async function removeOrphanFiles(userId: string, now: number = Date.now()): Promise<number> {
  const { data: rows, error: rowsError } = await supabase.from('tracks').select('storage_path')
  if (rowsError) throw rowsError
  const known = new Set(rows.map((row) => row.storage_path as string))

  const orphans: string[] = []
  const pageSize = 100
  for (let offset = 0; ; offset += pageSize) {
    const { data: files, error } = await supabase.storage
      .from(BUCKET)
      .list(userId, { limit: pageSize, offset, sortBy: { column: 'name', order: 'asc' } })
    if (error) throw error
    for (const file of files) {
      const path = `${userId}/${file.name}`
      const createdAt = file.created_at ? Date.parse(file.created_at) : Number.NaN
      const oldEnough = Number.isFinite(createdAt) && now - createdAt > ORPHAN_MIN_AGE_MS
      if (!known.has(path) && oldEnough) orphans.push(path)
    }
    if (files.length < pageSize) break
  }

  if (orphans.length > 0) {
    const { error } = await supabase.storage.from(BUCKET).remove(orphans)
    if (error) throw error
  }
  return orphans.length
}
