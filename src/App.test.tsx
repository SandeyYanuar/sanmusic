import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import App from './App'

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('./lib/supabase', () => {
  const empty = { data: [], error: null }
  const query = {
    select: () => query,
    order: () => query,
    then: (resolve: (value: typeof empty) => unknown) => Promise.resolve(empty).then(resolve),
  }
  const bucket = { list: async () => empty, remove: async () => empty }
  return { supabase: { auth, from: () => query, storage: { from: () => bucket } } }
})

const session = { user: { id: 'u1', email: 'pemilik@contoh.test' } }
let notify: (event: string, next: unknown) => void = () => {}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.getSession.mockResolvedValue({ data: { session: null } })
  auth.onAuthStateChange.mockImplementation((callback) => {
    notify = callback
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  auth.signOut.mockImplementation(async () => {
    notify('SIGNED_OUT', null)
    return { error: null }
  })
})

test('tanpa sesi, halaman dalam dialihkan ke halaman masuk', async () => {
  renderAt('/unggah')

  expect(await screen.findByRole('button', { name: 'Masuk' })).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Unggah' })).not.toBeInTheDocument()
})

test('dengan sesi, halaman dalam terbuka dan menampilkan email pemilik', async () => {
  auth.getSession.mockResolvedValue({ data: { session } })
  renderAt('/')

  expect(await screen.findByRole('heading', { name: 'Koleksi' })).toBeInTheDocument()
  expect(screen.getByText('pemilik@contoh.test')).toBeInTheDocument()
  expect(await screen.findByText(/Belum ada mp3 di koleksimu/)).toBeInTheDocument()
  expect(screen.getByText('Belum ada lagu yang diputar.')).toBeInTheDocument()
})

test('kata sandi salah menampilkan pesan galat dan tetap di halaman masuk', async () => {
  auth.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials' } })
  const user = userEvent.setup()
  renderAt('/masuk')

  await user.type(await screen.findByLabelText('Email'), 'pemilik@contoh.test')
  await user.type(screen.getByLabelText('Kata sandi'), 'salah')
  await user.click(screen.getByRole('button', { name: 'Masuk' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Email atau kata sandi salah.')
  expect(auth.signInWithPassword).toHaveBeenCalledWith({
    email: 'pemilik@contoh.test',
    password: 'salah',
  })
})

test('masuk berhasil membuka koleksi', async () => {
  auth.signInWithPassword.mockImplementation(async () => {
    notify('SIGNED_IN', session)
    return { error: null }
  })
  const user = userEvent.setup()
  renderAt('/masuk')

  await user.type(await screen.findByLabelText('Email'), 'pemilik@contoh.test')
  await user.type(screen.getByLabelText('Kata sandi'), 'benar')
  await user.click(screen.getByRole('button', { name: 'Masuk' }))

  expect(await screen.findByRole('heading', { name: 'Koleksi' })).toBeInTheDocument()
})

test('keluar mengembalikan ke halaman masuk', async () => {
  auth.getSession.mockResolvedValue({ data: { session } })
  const user = userEvent.setup()
  renderAt('/')

  await user.click(await screen.findByRole('button', { name: 'Keluar' }))

  expect(await screen.findByRole('button', { name: 'Masuk' })).toBeInTheDocument()
  expect(auth.signOut).toHaveBeenCalledOnce()
})
