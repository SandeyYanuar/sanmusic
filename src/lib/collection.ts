import type { Track } from './tracks'

export type SortKey = 'created_at' | 'title' | 'artist' | 'album' | 'duration_seconds'
export type SortDirection = 'asc' | 'desc'

/** Lagu yang judul, artis, atau albumnya memuat kata pencarian (huruf besar-kecil diabaikan). */
export function filterTracks(tracks: Track[], query: string): Track[] {
  const needle = query.trim().toLocaleLowerCase('id')
  if (!needle) return tracks
  return tracks.filter((track) =>
    [track.title, track.artist, track.album].some((field) =>
      field?.toLocaleLowerCase('id').includes(needle),
    ),
  )
}

/** Mengurutkan tanpa mengubah larik asal. Nilai kosong selalu di bawah. */
export function sortTracks(tracks: Track[], key: SortKey, direction: SortDirection): Track[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...tracks].sort((a, b) => {
    const x = a[key]
    const y = b[key]
    if (x === null && y === null) return 0
    if (x === null) return 1
    if (y === null) return -1
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * sign
    return String(x).localeCompare(String(y), 'id', { sensitivity: 'base', numeric: true }) * sign
  })
}
