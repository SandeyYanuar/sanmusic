import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { PlayerContext, type PlayerState } from '../player/context'
import { WatchPage } from './WatchPage'

const api = vi.hoisted(() => ({ getTrack: vi.fn(), signedFileUrl: vi.fn() }))
vi.mock('../lib/tracks', () => api)

const toggle = vi.fn()

function renderPage(playing = false) {
  return render(
    <MemoryRouter initialEntries={['/tonton/v1']}>
      <PlayerContext.Provider value={{ playing, toggle } as unknown as PlayerState}>
        <Routes>
          <Route path="/tonton/:id" element={<WatchPage />} />
        </Routes>
      </PlayerContext.Provider>
    </MemoryRouter>,
  )
}

function video(ext: string) {
  return {
    id: 'v1',
    title: 'Liburan Bali',
    artist: null,
    album: null,
    duration_seconds: null,
    size_bytes: 5 * 1024 * 1024,
    storage_path: `u/v1.${ext}`,
    created_at: '2026-01-01T00:00:00Z',
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  api.signedFileUrl.mockImplementation(async (_path: string, _seconds: number, downloadAs?: string) =>
    downloadAs ? `https://contoh.test/unduh?nama=${downloadAs}` : 'https://contoh.test/putar',
  )
})

test('video ditampilkan dengan pemutar dan tautan unduh bernama judulnya', async () => {
  api.getTrack.mockResolvedValue(video('mp4'))
  renderPage()

  expect(await screen.findByRole('heading', { name: 'Liburan Bali' })).toBeInTheDocument()
  expect(screen.getByLabelText('Liburan Bali')).toHaveAttribute('src', 'https://contoh.test/putar')
  expect(screen.getByRole('link', { name: 'Unduh file' })).toHaveAttribute(
    'href',
    'https://contoh.test/unduh?nama=Liburan Bali.mp4',
  )
  expect(screen.queryByText(/sering tidak bisa diputar/)).not.toBeInTheDocument()
})

test('format yang jarang didukung browser diberi peringatan sejak awal', async () => {
  api.getTrack.mockResolvedValue(video('avi'))
  renderPage()

  expect(await screen.findByText(/Format AVI sering tidak bisa diputar di browser/)).toBeInTheDocument()
})

test('kalau browser gagal memutar, pemutar diganti penjelasan dan unduhan tetap ada', async () => {
  api.getTrack.mockResolvedValue(video('wmv'))
  renderPage()

  fireEvent.error(await screen.findByLabelText('Liburan Bali'))

  expect(screen.getByRole('alert')).toHaveTextContent('Browser ini tidak bisa memutar video WMV ini.')
  expect(screen.getByRole('link', { name: 'Unduh file' })).toBeInTheDocument()
})

test('musik yang sedang berputar dijeda saat video dibuka', async () => {
  api.getTrack.mockResolvedValue(video('mp4'))
  renderPage(true)

  await screen.findByRole('heading', { name: 'Liburan Bali' })
  expect(toggle).toHaveBeenCalledOnce()
})

test('video yang tidak ada atau milik orang lain dilaporkan tidak ditemukan', async () => {
  api.getTrack.mockResolvedValue(null)
  renderPage()

  expect(await screen.findByRole('heading', { name: 'Video tidak ditemukan' })).toBeInTheDocument()
})
