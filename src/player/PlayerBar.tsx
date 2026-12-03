import { useState } from 'react'
import { Link } from 'react-router'
import { formatDuration } from '../lib/format'
import { usePlayer } from './context'
import { SOUND_ICON, SoundSettingsDialog } from './SoundSettingsDialog'

const iconButton =
  'grid size-10 shrink-0 place-items-center rounded-full text-teks hover:bg-white/12 disabled:opacity-35 disabled:hover:bg-transparent'

function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

const ICON = {
  play: 'M7 4.5v15l13-7.5z',
  pause: 'M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z',
  previous: 'M5 5h2.5v14H5zM20 5v14L9 12z',
  next: 'M16.5 5H19v14h-2.5zM4 5l11 7-11 7z',
}

export function PlayerBar() {
  const player = usePlayer()
  const { current, playing, time, duration, volume } = player
  const idle = current === null
  const [soundOpen, setSoundOpen] = useState(false)

  return (
    <footer
      aria-label="Pemutar"
      className="kaca-tebal sticky bottom-3 z-10 overflow-hidden rounded-2xl px-3 py-2.5 md:bottom-4 md:px-5"
    >
      <div aria-hidden="true" className="garis-neon absolute inset-x-0 top-0 h-0.5" />

      {player.error && (
        <p role="alert" className="mb-2 text-sm font-medium text-galat">
          {player.error}
        </p>
      )}

      <div className="flex items-center gap-2 md:gap-4">
        <div className="flex shrink-0 items-center">
          <button type="button" className={iconButton} onClick={player.previous} disabled={idle} aria-label="Sebelumnya">
            <Icon path={ICON.previous} />
          </button>
          <button
            type="button"
            className={`${iconButton} tombol-neon mx-1 size-11 text-malam hover:bg-transparent disabled:shadow-none disabled:[background:rgb(255_255_255/0.12)] disabled:text-teks`}
            onClick={player.toggle}
            disabled={idle}
            aria-label={playing ? 'Jeda' : 'Putar'}
          >
            <Icon path={playing ? ICON.pause : ICON.play} />
          </button>
          <button
            type="button"
            className={iconButton}
            onClick={player.next}
            disabled={idle || !player.hasNext}
            aria-label="Berikutnya"
          >
            <Icon path={ICON.next} />
          </button>
        </div>

        <div className="min-w-0 flex-1">
          {idle ? (
            <p className="text-sm text-redup">Belum ada lagu yang diputar.</p>
          ) : (
            <>
              <Link
                to="/putar"
                aria-label={`Buka layar pemutar: ${current.title}`}
                className="block truncate text-sm hover:text-hijau"
              >
                <span className="font-semibold">{current.title}</span>
                {current.artist && <span className="text-redup">, {current.artist}</span>}
              </Link>
              <div className="mt-1 flex items-center gap-2 text-xs text-redup tabular-nums">
                <span>{formatDuration(time)}</span>
                <input
                  type="range"
                  aria-label="Posisi lagu"
                  min={0}
                  max={duration ?? 0}
                  step={1}
                  value={Math.min(time, duration ?? 0)}
                  disabled={duration === null}
                  onChange={(event) => player.seek(Number(event.target.value))}
                  className="h-1 min-w-0 flex-1 accent-hijau"
                />
                <span>{formatDuration(duration)}</span>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          className={iconButton}
          onClick={() => setSoundOpen(true)}
          aria-label="Pengaturan suara"
        >
          <Icon path={SOUND_ICON} />
        </button>

        <input
          type="range"
          aria-label="Volume"
          min={0}
          max={1}
          step={0.05}
          value={volume}
          onChange={(event) => player.setVolume(Number(event.target.value))}
          className="hidden h-1 w-24 shrink-0 accent-hijau md:block"
        />
      </div>
      {soundOpen && <SoundSettingsDialog onClose={() => setSoundOpen(false)} />}
    </footer>
  )
}
