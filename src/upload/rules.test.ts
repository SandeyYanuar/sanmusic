// @vitest-environment node
import { expect, test } from 'vitest'
import {
  MAX_FILE_BYTES,
  extensionOf,
  kindOfPath,
  mediaFormat,
  rejectionReason,
  titleFromFilename,
} from './rules'

const ID3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00])
const FRAME = new Uint8Array([0xff, 0xfb, 0x90, 0x00])

function file(bytes: Uint8Array<ArrayBuffer>, name: string, type = 'audio/mpeg') {
  return new File([bytes], name, { type })
}

test('mp3 bertag ID3 diterima', async () => {
  expect(await rejectionReason(file(ID3, 'lagu.mp3'))).toBeNull()
})

test('mp3 tanpa tag (langsung bingkai audio) diterima', async () => {
  expect(await rejectionReason(file(FRAME, 'lagu.mp3'))).toBeNull()
})

test('mp3 yang jenisnya tidak dilaporkan browser tetap diterima lewat nama file', async () => {
  expect(await rejectionReason(file(ID3, 'LAGU.MP3', ''))).toBeNull()
})

test('file kosong ditolak', async () => {
  expect(await rejectionReason(file(new Uint8Array(), 'lagu.mp3'))).toBe('File kosong.')
})

test('file bukan mp3 ditolak', async () => {
  expect(await rejectionReason(file(ID3, 'foto.png', 'image/png'))).toBe('Bukan file mp3.')
})

test('file bernama .mp3 tetapi isinya bukan mp3 ditolak', async () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
  expect(await rejectionReason(file(png, 'palsu.mp3'))).toBe('Isi file bukan mp3.')
})

test('file tepat di batas ukuran diterima, satu byte di atasnya ditolak', async () => {
  const atLimit = new Uint8Array(MAX_FILE_BYTES)
  atLimit.set(ID3)
  expect(await rejectionReason(file(atLimit, 'besar.mp3'))).toBeNull()

  const overLimit = new Uint8Array(MAX_FILE_BYTES + 1)
  overLimit.set(ID3)
  expect(await rejectionReason(file(overLimit, 'besar.mp3'))).toBe('Ukuran melebihi 20 MB.')
})

test('judul diambil dari nama file tanpa ekstensi', () => {
  expect(titleFromFilename('Lagu_Kesukaan.mp3')).toBe('Lagu Kesukaan')
  expect(titleFromFilename('.mp3')).toBe('Tanpa judul')
})

const MP4 = new Uint8Array([0, 0, 0, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d])
const MKV = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0])
const AVI = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x41, 0x56, 0x49, 0x20])
const WMV = new Uint8Array([0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11, 0, 0, 0, 0])
const MPEG = new Uint8Array([0, 0, 1, 0xba, 0, 0, 0, 0, 0, 0, 0, 0])

test('ketujuh format video yang diizinkan diterima', async () => {
  const samples: [Uint8Array<ArrayBuffer>, string][] = [
    [MP4, 'a.mp4'],
    [MP4, 'a.MOV'],
    [MKV, 'a.mkv'],
    [MKV, 'a.webm'],
    [AVI, 'a.avi'],
    [WMV, 'a.wmv'],
    [MPEG, 'a.mpeg'],
  ]
  for (const [bytes, name] of samples) {
    expect(await rejectionReason(file(bytes, name, ''), 'video'), name).toBeNull()
  }
})

test('format video di luar daftar ditolak dan daftar yang diizinkan disebutkan', async () => {
  expect(await rejectionReason(file(MP4, 'a.flv', ''), 'video')).toBe(
    'Bukan format video yang diizinkan (mp4, mpeg, mkv, mov, avi, webm, wmv).',
  )
})

test('mp3 ditolak saat pilihan unggahnya video, dan video ditolak saat pilihannya mp3', async () => {
  expect(await rejectionReason(file(ID3, 'lagu.mp3'), 'video')).toMatch(/^Bukan format video/)
  expect(await rejectionReason(file(MP4, 'klip.mp4', 'video/mp4'), 'audio')).toBe('Bukan file mp3.')
})

test('file berekstensi video tetapi isinya bukan video ditolak', async () => {
  const text = new Uint8Array(12).fill(0x61)
  expect(await rejectionReason(file(text, 'palsu.mp4', ''), 'video')).toBe(
    'Isi file bukan video yang dikenali.',
  )
})

test('video di atas 20 MB ditolak', async () => {
  const big = new Uint8Array(MAX_FILE_BYTES + 1)
  big.set(MP4)
  expect(await rejectionReason(file(big, 'besar.mp4', ''), 'video')).toBe('Ukuran melebihi 20 MB.')
})

test('ekstensi, jenis isi, dan jenis media ditentukan dari nama file', () => {
  expect(extensionOf('Klip.Liburan.MP4')).toBe('mp4')
  expect(extensionOf('tanpa-ekstensi')).toBe('')
  expect(mediaFormat(file(MKV, 'a.MKV', ''), 'video')).toEqual({
    kind: 'video',
    ext: 'mkv',
    contentType: 'video/x-matroska',
  })
  expect(mediaFormat(file(ID3, 'a.mp3'), 'audio')).toEqual({
    kind: 'audio',
    ext: 'mp3',
    contentType: 'audio/mpeg',
  })
  expect(kindOfPath('u/1.mp3')).toBe('audio')
  expect(kindOfPath('u/2.webm')).toBe('video')
})
