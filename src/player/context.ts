import { createContext, useContext } from 'react'
import type { Track } from '../lib/tracks'
import type { RepeatMode } from './queue'
import type { SoundSettings } from './sound'

export type PlayerState = {
  current: Track | null
  playing: boolean
  /** Detik yang sudah berjalan di lagu ini. */
  time: number
  /** Panjang lagu dalam detik, atau null kalau belum diketahui. */
  duration: number | null
  /** 0 sampai 1. */
  volume: number
  hasNext: boolean
  shuffle: boolean
  repeat: RepeatMode
  sound: SoundSettings
  error: string | null
  /** Memutar `tracks[index]`, dengan `tracks` sebagai antrean. */
  playFrom: (tracks: Track[], index: number) => void
  toggle: () => void
  next: () => void
  previous: () => void
  seek: (seconds: number) => void
  setVolume: (volume: number) => void
  /** Mengubah sebagian pengaturan suara; langsung terdengar dan tersimpan di perangkat. */
  setSound: (change: Partial<SoundSettings>) => void
  /** Mengembalikan equalizer, keseimbangan, dan kecepatan ke bawaan. */
  resetSound: () => void
  toggleShuffle: () => void
  /** Mati, ulang semua, ulang satu lagu, lalu mati lagi. */
  cycleRepeat: () => void
  /** Mengeluarkan lagu dari antrean; kalau sedang diputar, pemutaran berhenti. */
  removeTrack: (id: string) => void
  /** Memperbarui keterangan lagu yang ada di antrean. */
  replaceTrack: (track: Track) => void
}

export const PlayerContext = createContext<PlayerState | null>(null)

export function usePlayer(): PlayerState {
  const value = useContext(PlayerContext)
  if (!value) throw new Error('usePlayer harus dipakai di dalam PlayerProvider')
  return value
}
