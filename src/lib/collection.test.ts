import { expect, test } from 'vitest'
import { filterTracks, sortTracks } from './collection'
import type { Track } from './tracks'

function track(id: string, fields: Partial<Track>): Track {
  return {
    id,
    title: id,
    artist: null,
    album: null,
    duration_seconds: null,
    size_bytes: 1,
    storage_path: `u/${id}.mp3`,
    created_at: '2026-01-01T00:00:00Z',
    ...fields,
  }
}

const tracks = [
  track('a', { title: 'Bengawan Solo', artist: 'Gesang', duration_seconds: 200 }),
  track('b', { title: 'apuse', album: 'Lagu Daerah', duration_seconds: 90 }),
  track('c', { title: 'Cublak Suweng', artist: 'anonim' }),
]

const ids = (list: Track[]) => list.map((t) => t.id)

test('pencarian kosong mengembalikan semua lagu', () => {
  expect(ids(filterTracks(tracks, '  '))).toEqual(['a', 'b', 'c'])
})

test('pencarian mencocokkan judul, artis, dan album tanpa membedakan huruf besar-kecil', () => {
  expect(ids(filterTracks(tracks, 'SOLO'))).toEqual(['a'])
  expect(ids(filterTracks(tracks, 'gesang'))).toEqual(['a'])
  expect(ids(filterTracks(tracks, 'daerah'))).toEqual(['b'])
  expect(ids(filterTracks(tracks, 'tidak ada'))).toEqual([])
})

test('urut judul mengabaikan huruf besar-kecil, dan bisa dibalik', () => {
  expect(ids(sortTracks(tracks, 'title', 'asc'))).toEqual(['b', 'a', 'c'])
  expect(ids(sortTracks(tracks, 'title', 'desc'))).toEqual(['c', 'a', 'b'])
})

test('nilai kosong selalu di bawah, apa pun arahnya', () => {
  expect(ids(sortTracks(tracks, 'duration_seconds', 'asc'))).toEqual(['b', 'a', 'c'])
  expect(ids(sortTracks(tracks, 'duration_seconds', 'desc'))).toEqual(['a', 'b', 'c'])
  expect(ids(sortTracks(tracks, 'artist', 'asc'))).toEqual(['c', 'a', 'b'])
})

test('mengurutkan tidak mengubah larik asal', () => {
  sortTracks(tracks, 'title', 'desc')
  expect(ids(tracks)).toEqual(['a', 'b', 'c'])
})
