import { supabase } from './supabase'

export type Track = {
  id: string
  title: string
  artist: string | null
  album: string | null
  duration_seconds: number | null
  size_bytes: number
  storage_path: string
  created_at: string
}

export async function listTracks(): Promise<Track[]> {
  const { data, error } = await supabase
    .from('tracks')
    .select('id, title, artist, album, duration_seconds, size_bytes, storage_path, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map((row) => ({
    ...row,
    duration_seconds: row.duration_seconds === null ? null : Number(row.duration_seconds),
    size_bytes: Number(row.size_bytes),
  }))
}

export type TrackDetails = { title: string; artist: string | null; album: string | null }

export async function updateTrackDetails(id: string, details: TrackDetails): Promise<void> {
  const { error } = await supabase.from('tracks').update(details).eq('id', id)
  if (error) throw error
}

/**
 * Menghapus lagu dari koleksi. Baris dihapus lebih dulu (keanggotaan playlist ikut terhapus),
 * baru filenya. Kalau penghapusan file gagal, yang tertinggal hanya file tanpa baris,
 * dan itu dibersihkan otomatis saat aplikasi dibuka berikutnya.
 */
export async function deleteTrack(track: Track): Promise<void> {
  const { error } = await supabase.from('tracks').delete().eq('id', track.id)
  if (error) throw error
  await supabase.storage.from('tracks').remove([track.storage_path])
}

export async function getTrack(id: string): Promise<Track | null> {
  const { data, error } = await supabase
    .from('tracks')
    .select('id, title, artist, album, duration_seconds, size_bytes, storage_path, created_at')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    ...data,
    duration_seconds: data.duration_seconds === null ? null : Number(data.duration_seconds),
    size_bytes: Number(data.size_bytes),
  }
}

/** Alamat sementara untuk memutar atau mengunduh file; `downloadAs` memaksa browser mengunduhnya. */
export async function signedFileUrl(
  path: string,
  seconds: number,
  downloadAs?: string,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from('tracks')
    .createSignedUrl(path, seconds, downloadAs ? { download: downloadAs } : undefined)
  if (error) throw error
  return data.signedUrl
}
