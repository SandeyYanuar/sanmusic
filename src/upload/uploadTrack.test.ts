// @vitest-environment node
import { expect, test, vi } from 'vitest'
import { UploadError, uploadTrack, type UploadDeps } from './uploadTrack'

const mp3 = new File([new Uint8Array([0x49, 0x44, 0x33])], 'Nama_File.mp3', { type: 'audio/mpeg' })

function deps(overrides: Partial<UploadDeps> = {}): UploadDeps {
  return {
    newId: () => 'track-1',
    readTags: vi.fn(async () => ({
      title: 'Judul Tag',
      artist: 'Artis',
      album: 'Album',
      durationSeconds: 201.5,
    })),
    putFile: vi.fn(async () => {}),
    removeFile: vi.fn(async () => {}),
    insertRow: vi.fn(async () => {}),
    ...overrides,
  }
}

test('file diunggah ke folder pemilik lalu dicatat dengan keterangan dari tag', async () => {
  const d = deps()
  const row = await uploadTrack(mp3, 'user-1', () => {}, d)

  expect(d.putFile).toHaveBeenCalledWith(
    'user-1/track-1.mp3',
    mp3,
    expect.any(Function),
    'audio/mpeg',
  )
  expect(d.insertRow).toHaveBeenCalledWith(row)
  expect(row).toEqual({
    id: 'track-1',
    user_id: 'user-1',
    title: 'Judul Tag',
    artist: 'Artis',
    album: 'Album',
    duration_seconds: 201.5,
    size_bytes: 3,
    storage_path: 'user-1/track-1.mp3',
  })
})

test('tanpa tag, judul diambil dari nama file', async () => {
  const d = deps({
    readTags: async () => ({ title: '  ', artist: null, album: null, durationSeconds: null }),
  })
  const row = await uploadTrack(mp3, 'user-1', () => {}, d)

  expect(row.title).toBe('Nama File')
  expect(row.artist).toBeNull()
})

test('tag yang tidak terbaca tidak menggagalkan unggahan', async () => {
  const d = deps({
    readTags: async () => {
      throw new Error('tag rusak')
    },
  })
  const row = await uploadTrack(mp3, 'user-1', () => {}, d)

  expect(row.title).toBe('Nama File')
  expect(d.insertRow).toHaveBeenCalledOnce()
})

test('unggahan yang terputus tidak membuat baris', async () => {
  const d = deps({
    putFile: async () => {
      throw new UploadError('Koneksi terputus saat mengunggah.')
    },
  })

  await expect(uploadTrack(mp3, 'user-1', () => {}, d)).rejects.toThrow('Koneksi terputus')
  expect(d.insertRow).not.toHaveBeenCalled()
})

test('kalau pencatatan gagal, file yang sudah terunggah dihapus lagi', async () => {
  const d = deps({
    insertRow: async () => {
      throw new Error('basis data menolak')
    },
  })

  await expect(uploadTrack(mp3, 'user-1', () => {}, d)).rejects.toBeInstanceOf(UploadError)
  expect(d.removeFile).toHaveBeenCalledWith('user-1/track-1.mp3')
})

test('video disimpan dengan ekstensi dan jenis isinya sendiri, dan judulnya dari nama file', async () => {
  const d = deps()
  const video = new File([new Uint8Array(12)], 'Liburan_Bali.MKV', { type: '' })
  const row = await uploadTrack(video, 'user-1', () => {}, d, {
    kind: 'video',
    ext: 'mkv',
    contentType: 'video/x-matroska',
  })

  expect(d.putFile).toHaveBeenCalledWith(
    'user-1/track-1.mkv',
    video,
    expect.any(Function),
    'video/x-matroska',
  )
  expect(row).toMatchObject({
    title: 'Liburan Bali',
    artist: null,
    album: null,
    duration_seconds: 201.5,
    storage_path: 'user-1/track-1.mkv',
  })
})
