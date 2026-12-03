import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { formatDuration } from '../lib/format'
import { usePlayer } from '../player/context'
import { SOUND_ICON, SoundSettingsDialog } from '../player/SoundSettingsDialog'

const ICON = {
  back: 'M10.3 5.3a1 1 0 0 1 1.4 1.4L7.4 11H19a1 1 0 1 1 0 2H7.4l4.3 4.3a1 1 0 0 1-1.4 1.4l-6-6a1 1 0 0 1 0-1.4z',
  play: 'M7 4.5v15l13-7.5z',
  pause: 'M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z',
  previous: 'M5 5h2.5v14H5zM20 5v14L9 12z',
  next: 'M16.5 5H19v14h-2.5zM4 5l11 7-11 7z',
  shuffle:
    'M16 3l4 4-4 4V8h-1.6a3 3 0 0 0-2.5 1.3L7.7 15.9A5 5 0 0 1 3.6 18H3v-2h.6a3 3 0 0 0 2.5-1.3l4.2-6.6A5 5 0 0 1 14.4 6H16zM3 6h.6a5 5 0 0 1 4.1 2.1l.6.9-1.2 1.8-1-1.5A3 3 0 0 0 3.6 8H3zm13 7l4 4-4 4v-3h-1.6a5 5 0 0 1-4.1-2.1l-.6-.9 1.2-1.8 1 1.5a3 3 0 0 0 2.5 1.3H16z',
  repeat:
    'M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z',
}

function Icon({ path, className = 'size-6' }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

const plainButton =
  'grid size-12 place-items-center rounded-full text-teks hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent'

/** Tombol nyala/mati (acak, ulang): hijau berpendar dengan titik di bawahnya saat menyala. */
function modeButton(on: boolean) {
  return [
    'relative grid size-12 place-items-center rounded-full hover:bg-white/10',
    on ? 'text-hijau drop-shadow-[0_0_10px_rgb(43_255_136/0.8)]' : 'text-redup',
  ].join(' ')
}

export function NowPlayingPage() {
  const player = usePlayer()
  const navigate = useNavigate()
  const location = useLocation()
  const [soundOpen, setSoundOpen] = useState(false)
  const { current, playing, time, duration, shuffle, repeat } = player

  // Tanpa lagu, tidak ada yang bisa ditampilkan di layar ini.
  if (!current) return <Navigate to="/" replace />

  function close() {
    // Kembali ke halaman asal kalau ada; kalau layar ini dibuka langsung, ke Koleksi.
    if (location.key === 'default') void navigate('/', { replace: true })
    else void navigate(-1)
  }

  const remaining = duration === null ? null : Math.max(0, duration - time)
  const repeatLabel =
    repeat === 'off' ? 'Ulang: mati' : repeat === 'all' ? 'Ulang: semua lagu' : 'Ulang: lagu ini'

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-4 pb-8">
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={close} aria-label="Kembali ke koleksi" className={plainButton}>
          <Icon path={ICON.back} className="size-7" />
        </button>
        <p className="min-w-0 truncate text-sm font-semibold">{current.album ?? 'Koleksi'}</p>
        <button
          type="button"
          onClick={() => setSoundOpen(true)}
          aria-label="Pengaturan suara"
          className={plainButton}
        >
          <Icon path={SOUND_ICON} />
        </button>
      </div>

      {/* Piringan neon pengganti sampul; berputar selama lagu berjalan. */}
      <div className="kaca mt-6 grid aspect-square w-full place-items-center overflow-hidden rounded-3xl">
        <div
          aria-hidden="true"
          className="grid size-[82%] animate-[spin_14s_linear_infinite] place-items-center rounded-full shadow-[0_0_60px_rgb(43_255_136/0.45)] motion-reduce:animate-none"
          style={{
            animationPlayState: playing ? 'running' : 'paused',
            background:
              'repeating-radial-gradient(circle, rgb(255 255 255 / 0.05) 0 1px, transparent 1px 7px), conic-gradient(from 0deg, #030504, #00c853 22%, #030504 38%, #2bff88 58%, #030504 74%, #b6ff3c 90%, #030504)',
          }}
        >
          <div className="grid size-[36%] place-items-center rounded-full border border-hijau/60 bg-malam shadow-[0_0_24px_rgb(43_255_136/0.6)]">
            <div className="size-3 rounded-full bg-hijau" />
          </div>
        </div>
      </div>

      <div className="mt-8 min-w-0">
        <h1 className="truncate text-2xl font-bold tracking-tight">{current.title}</h1>
        <p className="mt-1 truncate text-lg text-redup">{current.artist ?? 'Artis tidak diketahui'}</p>
      </div>

      {player.error && (
        <p role="alert" className="mt-4 text-sm font-medium text-galat">
          {player.error}
        </p>
      )}

      <div className="mt-6">
        <input
          type="range"
          aria-label="Posisi lagu"
          min={0}
          max={duration ?? 0}
          step={1}
          value={Math.min(time, duration ?? 0)}
          disabled={duration === null}
          onChange={(event) => player.seek(Number(event.target.value))}
          className="h-1.5 w-full accent-hijau"
        />
        <div className="mt-1.5 flex justify-between text-sm text-redup tabular-nums">
          <span>{formatDuration(time)}</span>
          <span>{remaining === null ? '–' : `-${formatDuration(remaining)}`}</span>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button
          type="button"
          onClick={player.toggleShuffle}
          aria-label="Acak"
          aria-pressed={shuffle}
          className={modeButton(shuffle)}
        >
          <Icon path={ICON.shuffle} />
          {shuffle && <span className="absolute bottom-1 size-1 rounded-full bg-hijau" />}
        </button>

        <button type="button" onClick={player.previous} aria-label="Sebelumnya" className={plainButton}>
          <Icon path={ICON.previous} className="size-8" />
        </button>

        <button
          type="button"
          onClick={player.toggle}
          aria-label={playing ? 'Jeda' : 'Putar'}
          className="tombol-neon grid size-20 place-items-center rounded-full"
        >
          <Icon path={playing ? ICON.pause : ICON.play} className="size-9" />
        </button>

        <button
          type="button"
          onClick={player.next}
          disabled={!player.hasNext}
          aria-label="Berikutnya"
          className={plainButton}
        >
          <Icon path={ICON.next} className="size-8" />
        </button>

        <button
          type="button"
          onClick={player.cycleRepeat}
          aria-label={repeatLabel}
          className={modeButton(repeat !== 'off')}
        >
          <Icon path={ICON.repeat} />
          {repeat === 'one' && (
            <span className="absolute top-1 right-1 grid size-4 place-items-center rounded-full bg-hijau text-[10px] leading-none font-bold text-malam">
              1
            </span>
          )}
          {repeat !== 'off' && <span className="absolute bottom-1 size-1 rounded-full bg-hijau" />}
        </button>
      </div>
      {soundOpen && <SoundSettingsDialog onClose={() => setSoundOpen(false)} />}
    </main>
  )
}
