import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Track } from '../lib/tracks'
import { PlayerContext, type PlayerState } from '../player/context'
import { UploadContext, type UploadState } from '../upload/context'
import { KoleksiPage } from './KoleksiPage'

const api = vi.hoisted(() => ({
  listTracks: vi.fn(),
  updateTrackDetails: vi.fn(),
  deleteTrack: vi.fn(),
}))
vi.mock('../lib/tracks', () => api)

function track(id: string, title: string, artist: string | null = null): Track {
  return {
    id,
    title,
    artist,
    album: null,
    duration_seconds: 60,
    size_bytes: 1,
    storage_path: `u/${id}.mp3`,
    created_at: `2026-01-0${id}T00:00:00Z`,
  }
}

const player: PlayerState = {
  current: null,
  playing: false,
  time: 0,
  duration: null,
  volume: 1,
  hasNext: false,
  shuffle: false,
  repeat: 'off',
  sound: { bands: [0, 0, 0, 0, 0], balance: 0, speed: 1 },
  setSound: vi.fn(),
  resetSound: vi.fn(),
  toggleShuffle: vi.fn(),
  cycleRepeat: vi.fn(),
  error: null,
  playFrom: vi.fn(),
  toggle: vi.fn(),
  next: vi.fn(),
  previous: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  removeTrack: vi.fn(),
  replaceTrack: vi.fn(),
}

const uploads: UploadState = {
  items: [],
  usedBytes: 0,
  completedCount: 0,
  addFiles: vi.fn(),
  clearFinished: vi.fn(),
}

function renderPage(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <UploadContext.Provider value={uploads}>
        <PlayerContext.Provider value={player}>
          <Routes>
            <Route path="/" element={<KoleksiPage />} />
            <Route path="/tonton/:id" element={<h1>Halaman tonton</h1>} />
            <Route path="/putar" element={<h1>Layar pemutar</h1>} />
          </Routes>
        </PlayerContext.Provider>
      </UploadContext.Provider>
    </MemoryRouter>,
  )
}

const titles = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[1].textContent)

beforeEach(() => {
  vi.clearAllMocks()
  api.listTracks.mockResolvedValue([
    track('3', 'Cublak Suweng'),
    track('2', 'Apuse'),
    track('1', 'Bengawan Solo', 'Gesang'),
  ])
  api.updateTrackDetails.mockResolvedValue(undefined)
  api.deleteTrack.mockResolvedValue(undefined)
})

test('mencari menyaring daftar, dan memutar memakai daftar yang terlihat sebagai antrean', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.type(await screen.findByLabelText('Cari di koleksi'), 'gesang')
  expect(titles()).toEqual(['Bengawan Solo'])

  await user.click(screen.getByRole('button', { name: 'Putar Bengawan Solo' }))
  expect(player.playFrom).toHaveBeenCalledWith([expect.objectContaining({ id: '1' })], 0)
})

test('pencarian tanpa hasil menyebutkan kata yang dicari', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.type(await screen.findByLabelText('Cari di koleksi'), 'keroncong')
  expect(screen.getByText('Tidak ada lagu yang cocok dengan “keroncong”.')).toBeInTheDocument()
})

test('mengklik judul kolom mengurutkan, klik kedua membalik urutan', async () => {
  const user = userEvent.setup()
  renderPage()
  await screen.findByText('Apuse')

  await user.click(screen.getByRole('button', { name: /Judul/ }))
  expect(titles()).toEqual(['Apuse', 'Bengawan Solo', 'Cublak Suweng'])

  await user.click(screen.getByRole('button', { name: /Judul/ }))
  expect(titles()).toEqual(['Cublak Suweng', 'Bengawan Solo', 'Apuse'])
})

test('mengubah keterangan menyimpan ke server dan memperbarui daftar serta pemutar', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.click(await screen.findByRole('button', { name: 'Ubah keterangan Apuse' }))
  const dialog = screen.getByRole('dialog', { name: 'Ubah keterangan lagu' })
  const title = within(dialog).getByLabelText('Judul')
  await user.clear(title)
  await user.type(title, 'Apuse (Papua)')
  await user.type(within(dialog).getByLabelText('Artis'), 'Anonim')
  await user.click(within(dialog).getByRole('button', { name: 'Simpan perubahan' }))

  expect(api.updateTrackDetails).toHaveBeenCalledWith('2', {
    title: 'Apuse (Papua)',
    artist: 'Anonim',
    album: null,
  })
  expect(await screen.findByText('Apuse (Papua)')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(player.replaceTrack).toHaveBeenCalledWith(expect.objectContaining({ id: '2', title: 'Apuse (Papua)' }))
})

test('judul kosong ditolak tanpa menghubungi server', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.click(await screen.findByRole('button', { name: 'Ubah keterangan Apuse' }))
  await user.clear(screen.getByLabelText('Judul'))
  await user.click(screen.getByRole('button', { name: 'Simpan perubahan' }))

  expect(screen.getByRole('alert')).toHaveTextContent('Judul tidak boleh kosong.')
  expect(api.updateTrackDetails).not.toHaveBeenCalled()
})

test('menghapus meminta konfirmasi, lalu lagu hilang dari daftar dan dari pemutar', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.click(await screen.findByRole('button', { name: 'Hapus Apuse' }))
  expect(api.deleteTrack).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Hapus lagu' }))

  expect(api.deleteTrack).toHaveBeenCalledWith(expect.objectContaining({ id: '2' }))
  expect(player.removeTrack).toHaveBeenCalledWith('2')
  expect(titles()).toEqual(['Cublak Suweng', 'Bengawan Solo'])
})

test('membatalkan penghapusan tidak menghapus apa pun', async () => {
  const user = userEvent.setup()
  renderPage()

  await user.click(await screen.findByRole('button', { name: 'Hapus Apuse' }))
  await user.click(screen.getByRole('button', { name: 'Batal' }))

  expect(api.deleteTrack).not.toHaveBeenCalled()
  expect(screen.getByText('Apuse')).toBeInTheDocument()
})

test('penghapusan yang gagal memberi tahu pengguna dan lagu tetap ada', async () => {
  api.deleteTrack.mockRejectedValue(new Error('jaringan'))
  const user = userEvent.setup()
  renderPage()

  await user.click(await screen.findByRole('button', { name: 'Hapus Apuse' }))
  await user.click(screen.getByRole('button', { name: 'Hapus lagu' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Lagu tidak terhapus.')
  expect(player.removeTrack).not.toHaveBeenCalled()
  expect(screen.getAllByText('Apuse').length).toBeGreaterThan(0)
})

function video(id: string, title: string, ext: string): Track {
  return { ...track(id, title), storage_path: `u/${id}.${ext}` }
}

test('mp3 dan video tampil di bagian terpisah, masing-masing dengan jumlahnya', async () => {
  api.listTracks.mockResolvedValue([
    track('1', 'Bengawan Solo', 'Gesang'),
    video('2', 'Liburan Bali', 'mp4'),
    video('3', 'Wisuda', 'mkv'),
  ])
  const user = userEvent.setup()
  renderPage()

  expect(await screen.findByRole('tab', { name: /^MP3\s*1$/ })).toHaveAttribute('aria-selected', 'true')
  expect(titles()).toEqual(['Bengawan Solo'])

  await user.click(screen.getByRole('tab', { name: /^Video\s*2$/ }))

  expect(screen.getByRole('tab', { name: /^Video\s*2$/ })).toHaveAttribute('aria-selected', 'true')
  expect(titles()).toEqual(['Wisuda', 'Liburan Bali'])
  expect(screen.queryByRole('button', { name: /Artis/ })).not.toBeInTheDocument()
})

test('menekan putar pada video membuka halaman tonton, bukan pemutar musik', async () => {
  api.listTracks.mockResolvedValue([video('2', 'Liburan Bali', 'mp4')])
  const user = userEvent.setup()
  renderPage('/?jenis=video')

  await user.click(await screen.findByRole('button', { name: 'Tonton Liburan Bali' }))

  expect(screen.getByRole('heading', { name: 'Halaman tonton' })).toBeInTheDocument()
  expect(player.playFrom).not.toHaveBeenCalled()
})

test('bagian video yang kosong mengajak mengunggah video', async () => {
  renderPage('/?jenis=video')

  expect(await screen.findByText(/Belum ada video di koleksimu/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Unggah video pertamamu' })).toBeInTheDocument()
})
