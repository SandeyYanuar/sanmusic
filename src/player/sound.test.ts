import { expect, test } from 'vitest'
import {
  DEFAULT_SOUND,
  PRESETS,
  balanceLabel,
  gainLabel,
  loadSound,
  matchingPreset,
  needsAudioGraph,
  normalizeSound,
  saveSound,
  speedLabel,
} from './sound'

test('pengaturan kosong atau rusak menjadi bawaan', () => {
  expect(normalizeSound(null)).toEqual(DEFAULT_SOUND)
  expect(normalizeSound('rusak')).toEqual(DEFAULT_SOUND)
  expect(normalizeSound({ bands: ['a', null], balance: 'x', speed: Number.NaN })).toEqual(DEFAULT_SOUND)
})

test('nilai di luar batas dipotong ke batasnya', () => {
  expect(normalizeSound({ bands: [40, -40, 3.6, 0, 0], balance: 5, speed: 9 })).toEqual({
    bands: [12, -12, 4, 0, 0],
    balance: 1,
    speed: 2,
  })
  expect(normalizeSound({ balance: -3, speed: 0.1 })).toMatchObject({ balance: -1, speed: 0.5 })
})

test('preset dikenali dari susunan pitanya; susunan lain berarti diatur sendiri', () => {
  for (const preset of PRESETS) expect(matchingPreset(preset.bands)).toBe(preset.id)
  expect(matchingPreset([1, 0, 0, 0, 0])).toBeNull()
})

test('pengolahan suara hanya dibutuhkan kalau equalizer atau keseimbangan diubah', () => {
  expect(needsAudioGraph(DEFAULT_SOUND)).toBe(false)
  expect(needsAudioGraph({ ...DEFAULT_SOUND, speed: 1.5 })).toBe(false)
  expect(needsAudioGraph({ ...DEFAULT_SOUND, balance: 0.3 })).toBe(true)
  expect(needsAudioGraph({ ...DEFAULT_SOUND, bands: [0, 0, 0, 0, 2] })).toBe(true)
})

test('pengaturan tersimpan dan terbaca kembali; isi penyimpanan yang rusak diabaikan', () => {
  const data = new Map<string, string>()
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
  const settings = { bands: [8, 5, 0, 0, 0], balance: -0.4, speed: 1.25 }

  saveSound(settings, storage)
  expect(loadSound(storage)).toEqual(settings)

  data.set('sanmusic.suara', '{bukan json')
  expect(loadSound(storage)).toEqual(DEFAULT_SOUND)
})

test('label ditulis untuk dibaca orang', () => {
  expect(balanceLabel(0)).toBe('Tengah')
  expect(balanceLabel(-0.3)).toBe('Kiri 30%')
  expect(balanceLabel(1)).toBe('Kanan 100%')
  expect(gainLabel(8)).toBe('+8 dB')
  expect(gainLabel(-2)).toBe('−2 dB')
  expect(gainLabel(0)).toBe('0 dB')
  expect(speedLabel(1.25)).toBe('1,25x')
})
