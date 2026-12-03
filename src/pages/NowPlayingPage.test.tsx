import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, test, vi } from 'vitest'
import { PlayerContext, type PlayerState } from '../player/context'
import { NowPlayingPage } from './NowPlayingPage'

function player(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    current: {
      id: 't1',
      title: 'Bengawan Solo',
      artist: 'Gesang',
      album: 'Keroncong',
      duration_seconds: 214,
      size_bytes: 1,
      storage_path: 'u/t1.mp3',
      created_at: '2026-01-01T00:00:00Z',
    },
    playing: true,
    time: 140,
    duration: 214,
    volume: 1,
    hasNext: true,
    shuffle: false,
    repeat: 'off',
    sound: { bands: [0, 0, 0, 0, 0], balance: 0, speed: 1 },
    setSound: vi.fn(),
    resetSound: vi.fn(),
    error: null,
    playFrom: vi.fn(),
    toggle: vi.fn(),
    next: vi.fn(),
    previous: vi.fn(),
    seek: vi.fn(),
    setVolume: vi.fn(),
    toggleShuffle: vi.fn(),
    cycleRepeat: vi.fn(),
    removeTrack: vi.fn(),
    replaceTrack: vi.fn(),
    ...overrides,
  }
}

function renderPage(value: PlayerState) {
  return render(
    <MemoryRouter initialEntries={['/', '/putar']}>
      <PlayerContext.Provider value={value}>
        <Routes>
          <Route path="/" element={<h1>Koleksi</h1>} />
          <Route path="/putar" element={<NowPlayingPage />} />
        </Routes>
      </PlayerContext.Provider>
    </MemoryRouter>,
  )
}

test('menampilkan lagu, waktu berjalan, dan sisa waktu', () => {
  renderPage(player())

  expect(screen.getByRole('heading', { name: 'Bengawan Solo' })).toBeInTheDocument()
  expect(screen.getByText('Gesang')).toBeInTheDocument()
  expect(screen.getByText('Keroncong')).toBeInTheDocument()
  expect(screen.getByText('2:20')).toBeInTheDocument()
  expect(screen.getByText('-1:14')).toBeInTheDocument()
})

test('tombol-tombolnya menggerakkan pemutar', async () => {
  const value = player()
  const user = userEvent.setup()
  renderPage(value)

  await user.click(screen.getByRole('button', { name: 'Jeda' }))
  await user.click(screen.getByRole('button', { name: 'Berikutnya' }))
  await user.click(screen.getByRole('button', { name: 'Sebelumnya' }))
  await user.click(screen.getByRole('button', { name: 'Acak' }))
  await user.click(screen.getByRole('button', { name: 'Ulang: mati' }))

  expect(value.toggle).toHaveBeenCalledOnce()
  expect(value.next).toHaveBeenCalledOnce()
  expect(value.previous).toHaveBeenCalledOnce()
  expect(value.toggleShuffle).toHaveBeenCalledOnce()
  expect(value.cycleRepeat).toHaveBeenCalledOnce()
})

test('keadaan acak dan ulang terbaca dari tombolnya', () => {
  renderPage(player({ shuffle: true, repeat: 'one', playing: false }))

  expect(screen.getByRole('button', { name: 'Acak' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'Ulang: lagu ini' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Putar' })).toBeInTheDocument()
})

test('tombol kembali membawa ke halaman sebelumnya', async () => {
  const user = userEvent.setup()
  renderPage(player())

  await user.click(screen.getByRole('button', { name: 'Kembali ke koleksi' }))

  expect(screen.getByRole('heading', { name: 'Koleksi' })).toBeInTheDocument()
})

test('tanpa lagu, layar pemutar mengalihkan ke koleksi', () => {
  renderPage(player({ current: null }))

  expect(screen.getByRole('heading', { name: 'Koleksi' })).toBeInTheDocument()
})
