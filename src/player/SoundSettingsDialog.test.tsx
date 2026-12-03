import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { PlayerContext, type PlayerState } from './context'
import type { SoundSettings } from './sound'
import { SoundSettingsDialog } from './SoundSettingsDialog'

function setup(sound: Partial<SoundSettings> = {}) {
  const value = {
    sound: { bands: [0, 0, 0, 0, 0], balance: 0, speed: 1, ...sound },
    volume: 0.8,
    setSound: vi.fn(),
    resetSound: vi.fn(),
    setVolume: vi.fn(),
  }
  const onClose = vi.fn()
  render(
    <PlayerContext.Provider value={value as unknown as PlayerState}>
      <SoundSettingsDialog onClose={onClose} />
    </PlayerContext.Provider>,
  )
  return { ...value, onClose, user: userEvent.setup() }
}

test('memilih preset mengisi semua pita equalizer', async () => {
  const { setSound, user } = setup()

  expect(screen.getByRole('button', { name: 'Normal' })).toHaveAttribute('aria-pressed', 'true')
  await user.click(screen.getByRole('button', { name: 'Bass kuat' }))

  expect(setSound).toHaveBeenCalledWith({ bands: [8, 5, 0, 0, 0] })
})

test('menggeser satu pita hanya mengubah pita itu', () => {
  const { setSound } = setup({ bands: [8, 5, 0, 0, 0] })

  fireEvent.change(screen.getByRole('slider', { name: 'Treble' }), { target: { value: '6' } })

  expect(setSound).toHaveBeenCalledWith({ bands: [8, 5, 0, 0, 6] })
})

test('nilai tiap pengaturan ditampilkan, dan susunan di luar preset disebut diatur sendiri', () => {
  setup({ bands: [3, 0, 0, 0, -4], balance: -0.3, speed: 1.25 })

  expect(screen.getByText('+3 dB')).toBeInTheDocument()
  expect(screen.getByText('−4 dB')).toBeInTheDocument()
  expect(screen.getByText('Kiri 30%')).toBeInTheDocument()
  expect(screen.getByText('80%')).toBeInTheDocument()
  expect(screen.getByText('Equalizer diatur sendiri.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '1,25x' })).toHaveAttribute('aria-pressed', 'true')
  for (const name of ['Normal', 'Bass kuat']) {
    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false')
  }
})

test('volume, keseimbangan, dan kecepatan diteruskan ke pemutar', async () => {
  const { setSound, setVolume, user } = setup()

  fireEvent.change(screen.getByRole('slider', { name: 'Volume' }), { target: { value: '0.5' } })
  fireEvent.change(screen.getByRole('slider', { name: 'Keseimbangan kiri–kanan' }), {
    target: { value: '0.4' },
  })
  await user.click(screen.getByRole('button', { name: '1,5x' }))

  expect(setVolume).toHaveBeenCalledWith(0.5)
  expect(setSound).toHaveBeenCalledWith({ balance: 0.4 })
  expect(setSound).toHaveBeenCalledWith({ speed: 1.5 })
})

test('kembalikan ke bawaan dan selesai', async () => {
  const { resetSound, onClose, user } = setup({ bands: [8, 5, 0, 0, 0] })

  await user.click(screen.getByRole('button', { name: 'Kembalikan ke bawaan' }))
  expect(resetSound).toHaveBeenCalledOnce()
  expect(onClose).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Selesai' }))
  expect(onClose).toHaveBeenCalledOnce()
})
