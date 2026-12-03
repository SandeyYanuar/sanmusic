import { expect, test } from 'vitest'
import {
  indexAfterEnd,
  indexForNext,
  nextIndex,
  nextRepeatMode,
  previousAction,
  removeFromQueue,
  shuffledQueue,
} from './queue'

test('berikutnya maju satu lagu dan berhenti di lagu terakhir', () => {
  expect(nextIndex(3, 0)).toBe(1)
  expect(nextIndex(3, 1)).toBe(2)
  expect(nextIndex(3, 2)).toBeNull()
  expect(nextIndex(3, null)).toBeNull()
})

test('sebelumnya pindah ke lagu sebelumnya kalau lagu baru saja mulai', () => {
  expect(previousAction(2, 1)).toEqual({ type: 'goto', index: 1 })
})

test('sebelumnya mengulang lagu kalau sudah berjalan lebih dari 3 detik', () => {
  expect(previousAction(2, 3.5)).toEqual({ type: 'restart' })
})

test('sebelumnya di lagu pertama mengulang lagu itu', () => {
  expect(previousAction(0, 0)).toEqual({ type: 'restart' })
})

test('sebelumnya tidak melakukan apa-apa kalau belum ada lagu', () => {
  expect(previousAction(null, 0)).toBeNull()
})

const q = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

test('mengeluarkan lagu sebelum lagu aktif menggeser indeks aktif', () => {
  expect(removeFromQueue(q, 2, 'a')).toEqual({
    queue: [{ id: 'b' }, { id: 'c' }],
    index: 1,
    removedCurrent: false,
  })
})

test('mengeluarkan lagu setelah lagu aktif tidak mengubah indeks aktif', () => {
  expect(removeFromQueue(q, 0, 'c').index).toBe(0)
})

test('mengeluarkan lagu aktif mengosongkan lagu aktif', () => {
  expect(removeFromQueue(q, 1, 'b')).toEqual({
    queue: [{ id: 'a' }, { id: 'c' }],
    index: null,
    removedCurrent: true,
  })
})

test('mengeluarkan lagu yang tidak ada di antrean tidak mengubah apa pun', () => {
  expect(removeFromQueue(q, 1, 'x')).toEqual({ queue: q, index: 1, removedCurrent: false })
})

test('tombol ulang berputar: mati, semua, satu, mati', () => {
  expect(nextRepeatMode('off')).toBe('all')
  expect(nextRepeatMode('all')).toBe('one')
  expect(nextRepeatMode('one')).toBe('off')
})

test('lagu habis tanpa ulang: lanjut, dan berhenti di lagu terakhir', () => {
  expect(indexAfterEnd(3, 0, 'off')).toBe(1)
  expect(indexAfterEnd(3, 2, 'off')).toBeNull()
})

test('lagu habis dengan ulang semua: lagu terakhir kembali ke lagu pertama', () => {
  expect(indexAfterEnd(3, 2, 'all')).toBe(0)
  expect(indexAfterEnd(1, 0, 'all')).toBe(0)
})

test('lagu habis dengan ulang satu: lagu yang sama diputar lagi', () => {
  expect(indexAfterEnd(3, 1, 'one')).toBe(1)
})

test('tombol berikutnya di lagu terakhir: berhenti tanpa ulang, kembali ke awal dengan ulang', () => {
  expect(indexForNext(3, 2, 'off')).toBeNull()
  expect(indexForNext(3, 2, 'all')).toBe(0)
  expect(indexForNext(3, 1, 'one')).toBe(2)
  expect(indexForNext(0, null, 'all')).toBeNull()
})

test('antrean acak: lagu pilihan tetap pertama, semua lagu tetap ada, larik asal utuh', () => {
  const tracks = ['a', 'b', 'c', 'd', 'e']
  const result = shuffledQueue(tracks, 2, () => 0)

  expect(result[0]).toBe('c')
  expect([...result].sort()).toEqual(['a', 'b', 'c', 'd', 'e'])
  expect(result.slice(1)).not.toEqual(['a', 'b', 'd', 'e'])
  expect(tracks).toEqual(['a', 'b', 'c', 'd', 'e'])
})
