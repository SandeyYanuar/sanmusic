import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import type { Track } from '../lib/tracks'
import { PlayerContext, type PlayerState } from './context'
import { DEFAULT_SOUND, loadSound, normalizeSound, saveSound, type SoundSettings } from './sound'
import { applySound, resumeSound, soundPeak } from './soundEngine'
import {
  indexAfterEnd,
  indexForNext,
  nextRepeatMode,
  previousAction,
  removeFromQueue,
  shuffledQueue,
  type RepeatMode,
} from './queue'

const SIGNED_URL_SECONDS = 60 * 60
const VOLUME_KEY = 'sanmusic.volume'

function storedVolume(): number {
  const raw = Number(localStorage.getItem(VOLUME_KEY))
  return localStorage.getItem(VOLUME_KEY) !== null && raw >= 0 && raw <= 1 ? raw : 1
}

let audioElement: HTMLAudioElement | null = null

/** Satu-satunya elemen audio aplikasi, dibuat saat pertama kali dibutuhkan. */
function sharedAudio(): HTMLAudioElement {
  if (!audioElement) {
    audioElement = new Audio()
    audioElement.preload = 'auto'
    // Wajib sebelum lagu dimuat: tanpa ini equalizer (Web Audio) hanya menghasilkan senyap
    // untuk file dari alamat lain. Penyimpanan Supabase mengizinkan permintaan lintas asal.
    audioElement.crossOrigin = 'anonymous'
    audioElement.defaultPlaybackRate = loadSound().speed
    audioElement.volume = storedVolume()
  }
  return audioElement
}

async function signedUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('tracks').createSignedUrl(path, SIGNED_URL_SECONDS)
  if (error) throw error
  return data.signedUrl
}

/**
 * Satu elemen audio untuk seluruh aplikasi. Ditaruh di atas halaman supaya lagu
 * tetap berputar saat pengguna berpindah halaman.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {

  const [queue, setQueue] = useState<Track[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [mediaDuration, setMediaDuration] = useState<number | null>(null)
  const [volume, setVolumeState] = useState(() => sharedAudio().volume)
  const [error, setError] = useState<string | null>(null)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState<RepeatMode>('off')
  const [sound, setSoundState] = useState<SoundSettings>(() => loadSound())

  // Salinan terbaru untuk dipakai penangan peristiwa sharedAudio().
  const queueRef = useRef<Track[]>([])
  const indexRef = useRef<number | null>(null)
  const shuffleRef = useRef(false)
  const repeatRef = useRef<RepeatMode>('off')
  const soundRef = useRef<SoundSettings | null>(null)
  /** Urutan asli antrean, untuk dikembalikan saat acak dimatikan. */
  const originalRef = useRef<Track[]>([])
  /** Bertambah setiap kali lagu dimuat, supaya hasil permintaan lama diabaikan. */
  const loadSeq = useRef(0)
  /** Lagu yang alamatnya sudah pernah diperbarui sekali setelah galat, supaya tidak berulang tanpa henti. */
  const retriedFor = useRef<string | null>(null)

  const load = useCallback(
    async (tracks: Track[], at: number, resumeAt = 0) => {
      const track = tracks[at]
      if (!track) return
      const seq = ++loadSeq.current

      queueRef.current = tracks
      indexRef.current = at
      setQueue(tracks)
      setIndex(at)
      setError(null)
      setTime(resumeAt)
      setMediaDuration(null)

      try {
        const url = await signedUrl(track.storage_path)
        if (seq !== loadSeq.current) return
        sharedAudio().src = url
        if (resumeAt > 0) {
          sharedAudio().addEventListener(
            'loadedmetadata',
            () => {
              if (seq === loadSeq.current) sharedAudio().currentTime = resumeAt
            },
            { once: true },
          )
        }
        await sharedAudio().play()
      } catch (cause) {
        if (seq !== loadSeq.current) return
        // Permintaan putar yang disela oleh lagu berikutnya bukan kegagalan.
        if (cause instanceof DOMException && cause.name === 'AbortError') return
        setPlaying(false)
        setError('Lagu tidak bisa diputar. Periksa koneksi internet lalu coba lagi.')
      }
    },
    [],
  )

  useEffect(() => {
    const onTime = () => setTime(sharedAudio().currentTime)
    const onDuration = () => setMediaDuration(Number.isFinite(sharedAudio().duration) ? sharedAudio().duration : null)
    const onPlay = () => {
      resumeSound()
      setPlaying(true)
    }
    const onPause = () => setPlaying(false)
    const onEnded = () => {
      const next = indexAfterEnd(queueRef.current.length, indexRef.current, repeatRef.current)
      if (next === null) {
        setPlaying(false)
      } else if (next === indexRef.current) {
        // Lagu yang sama diulang: tidak perlu meminta alamat baru.
        sharedAudio().currentTime = 0
        void sharedAudio().play().catch(() => {})
      } else {
        void load(queueRef.current, next)
      }
    }
    const onError = () => {
      // Penyebab paling umum: alamat bertanda tangan kedaluwarsa di tengah lagu.
      // Minta alamat baru satu kali dan lanjutkan dari posisi terakhir.
      const at = indexRef.current
      const track = at === null ? undefined : queueRef.current[at]
      if (at === null || !track) return
      if (retriedFor.current === track.id) {
        setPlaying(false)
        setError('Lagu tidak bisa diputar. Periksa koneksi internet lalu coba lagi.')
        return
      }
      retriedFor.current = track.id
      void load(queueRef.current, at, sharedAudio().currentTime)
    }
    const onPlaying = () => {
      // Lagu benar-benar berjalan: percobaan ulang boleh dipakai lagi nanti.
      retriedFor.current = null
    }

    sharedAudio().addEventListener('timeupdate', onTime)
    sharedAudio().addEventListener('durationchange', onDuration)
    sharedAudio().addEventListener('play', onPlay)
    sharedAudio().addEventListener('pause', onPause)
    sharedAudio().addEventListener('ended', onEnded)
    sharedAudio().addEventListener('error', onError)
    sharedAudio().addEventListener('playing', onPlaying)
    return () => {
      sharedAudio().removeEventListener('timeupdate', onTime)
      sharedAudio().removeEventListener('durationchange', onDuration)
      sharedAudio().removeEventListener('play', onPlay)
      sharedAudio().removeEventListener('pause', onPause)
      sharedAudio().removeEventListener('ended', onEnded)
      sharedAudio().removeEventListener('error', onError)
      sharedAudio().removeEventListener('playing', onPlaying)
    }
  }, [load])

  // Saat pemutar dilepas (pengguna keluar), hentikan suara.
  useEffect(() => {
    return () => {
      loadSeq.current += 1
      if (!sharedAudio().paused) sharedAudio().pause()
      sharedAudio().removeAttribute('src')
    }
  }, [])

  // Hanya saat pengembangan: memungkinkan skrip uji memeriksa bahwa suara yang diolah tidak senyap.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const host = window as unknown as { __sanmusicPuncak?: () => number | null }
    host.__sanmusicPuncak = soundPeak
    return () => {
      delete host.__sanmusicPuncak
    }
  }, [])

  const current = index === null ? null : (queue[index] ?? null)

  const value = useMemo<PlayerState>(
    () => ({
      current,
      playing,
      time,
      duration: mediaDuration ?? current?.duration_seconds ?? null,
      volume,
      hasNext: indexForNext(queue.length, index, repeat) !== null,
      shuffle,
      repeat,
      sound,
      error,
      playFrom(tracks, at) {
        retriedFor.current = null
        // Masih di dalam tindakan pengguna: saat yang diizinkan browser untuk menyalakan Web Audio.
        applySound(sharedAudio(), soundRef.current ?? loadSound())
        originalRef.current = tracks
        if (shuffleRef.current) void load(shuffledQueue(tracks, at), 0)
        else void load(tracks, at)
      },
      toggle() {
        if (indexRef.current === null) return
        if (sharedAudio().paused) {
          applySound(sharedAudio(), soundRef.current ?? loadSound())
          if (sharedAudio().src) void sharedAudio().play().catch(() => {})
          else void load(queueRef.current, indexRef.current)
        } else {
          sharedAudio().pause()
        }
      },
      next() {
        const next = indexForNext(queueRef.current.length, indexRef.current, repeatRef.current)
        if (next !== null) void load(queueRef.current, next)
      },
      setSound(change) {
        const next = normalizeSound({ ...(soundRef.current ?? loadSound()), ...change })
        soundRef.current = next
        setSoundState(next)
        saveSound(next)
        applySound(sharedAudio(), next)
      },
      resetSound() {
        soundRef.current = DEFAULT_SOUND
        setSoundState(DEFAULT_SOUND)
        saveSound(DEFAULT_SOUND)
        applySound(sharedAudio(), DEFAULT_SOUND)
      },
      toggleShuffle() {
        const on = !shuffleRef.current
        shuffleRef.current = on
        setShuffle(on)

        // Susun ulang antrean tanpa menyela lagu yang sedang diputar.
        const at = indexRef.current
        const playingNow = at === null ? undefined : queueRef.current[at]
        if (!playingNow) return
        const original = originalRef.current
        const originalAt = original.findIndex((item) => item.id === playingNow.id)
        if (originalAt === -1) return
        const nextQueue = on ? shuffledQueue(original, originalAt) : original
        const nextAt = on ? 0 : originalAt
        queueRef.current = nextQueue
        indexRef.current = nextAt
        setQueue(nextQueue)
        setIndex(nextAt)
      },
      cycleRepeat() {
        const mode = nextRepeatMode(repeatRef.current)
        repeatRef.current = mode
        setRepeat(mode)
      },
      previous() {
        const action = previousAction(indexRef.current, sharedAudio().currentTime)
        if (!action) return
        if (action.type === 'restart') {
          sharedAudio().currentTime = 0
          setTime(0)
        } else {
          void load(queueRef.current, action.index)
        }
      },
      seek(seconds) {
        sharedAudio().currentTime = seconds
        setTime(seconds)
      },
      setVolume(next) {
        const clamped = Math.min(1, Math.max(0, next))
        sharedAudio().volume = clamped
        setVolumeState(clamped)
        localStorage.setItem(VOLUME_KEY, String(clamped))
      },
      removeTrack(id) {
        const result = removeFromQueue(queueRef.current, indexRef.current, id)
        if (result.removedCurrent) {
          loadSeq.current += 1
          const element = sharedAudio()
          if (!element.paused) element.pause()
          element.removeAttribute('src')
          setPlaying(false)
          setTime(0)
          setMediaDuration(null)
          setError(null)
        }
        originalRef.current = originalRef.current.filter((item) => item.id !== id)
        queueRef.current = result.queue
        indexRef.current = result.index
        setQueue(result.queue)
        setIndex(result.index)
      },
      replaceTrack(track) {
        const updated = queueRef.current.map((item) => (item.id === track.id ? track : item))
        originalRef.current = originalRef.current.map((item) => (item.id === track.id ? track : item))
        queueRef.current = updated
        setQueue(updated)
      },
    }),
    [current, playing, time, mediaDuration, volume, queue.length, index, error, shuffle, repeat, sound, load],
  )

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>
}
