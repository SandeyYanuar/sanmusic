import { Dialog } from '../pages/TrackDialogs'
import { usePlayer } from './context'
import {
  BANDS,
  BAND_LIMIT_DB,
  PRESETS,
  SPEEDS,
  balanceLabel,
  gainLabel,
  matchingPreset,
  speedLabel,
} from './sound'

/** Ikon penggeser, dipakai tombol pembuka dialog ini. */
export const SOUND_ICON =
  'M4 7a1 1 0 0 1 1-1h6.2a2.5 2.5 0 0 1 4.6 0H19a1 1 0 1 1 0 2h-3.2a2.5 2.5 0 0 1-4.6 0H5a1 1 0 0 1-1-1zm0 10a1 1 0 0 1 1-1h1.2a2.5 2.5 0 0 1 4.6 0H19a1 1 0 1 1 0 2h-8.2a2.5 2.5 0 0 1-4.6 0H5a1 1 0 0 1-1-1z'

function chip(on: boolean) {
  return [
    'rounded-full border px-3.5 py-1.5 text-sm font-medium',
    on
      ? 'border-hijau bg-hijau/15 text-hijau shadow-[0_0_14px_rgb(43_255_136/0.4)]'
      : 'border-white/20 text-teks hover:bg-white/10',
  ].join(' ')
}

const sectionTitle = 'text-sm font-semibold text-redup'
const slider = 'h-1.5 min-w-0 flex-1 accent-hijau'
const sliderValue = 'w-20 shrink-0 text-right text-sm text-redup tabular-nums'

export function SoundSettingsDialog({ onClose }: { onClose: () => void }) {
  const { sound, setSound, resetSound, volume, setVolume } = usePlayer()
  const preset = matchingPreset(sound.bands)

  return (
    <Dialog title="Pengaturan suara" onClose={onClose}>
      <section className="mt-5">
        <h3 className={sectionTitle}>Preset</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={preset === item.id}
              onClick={() => setSound({ bands: item.bands })}
              className={chip(preset === item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        {preset === null && <p className="mt-2 text-sm text-redup">Equalizer diatur sendiri.</p>}
      </section>

      <section className="mt-6">
        <h3 className={sectionTitle}>Equalizer</h3>
        <div className="mt-2 space-y-2.5">
          {BANDS.map((band, i) => (
            <label key={band.hz} className="flex items-center gap-3">
              <span className="w-20 shrink-0 text-sm">{band.label}</span>
              <input
                type="range"
                aria-label={band.label}
                min={-BAND_LIMIT_DB}
                max={BAND_LIMIT_DB}
                step={1}
                value={sound.bands[i]}
                onChange={(event) =>
                  setSound({
                    bands: sound.bands.map((gain, at) =>
                      at === i ? Number(event.target.value) : gain,
                    ),
                  })
                }
                className={slider}
              />
              <span className={sliderValue}>{gainLabel(sound.bands[i])}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="mt-6 space-y-2.5">
        <h3 className={sectionTitle}>Keluaran</h3>
        <label className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-sm">Volume</span>
          <input
            type="range"
            aria-label="Volume"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            className={slider}
          />
          <span className={sliderValue}>{Math.round(volume * 100)}%</span>
        </label>
        <label className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-sm">Kiri–kanan</span>
          <input
            type="range"
            aria-label="Keseimbangan kiri–kanan"
            min={-1}
            max={1}
            step={0.1}
            value={sound.balance}
            onChange={(event) => setSound({ balance: Number(event.target.value) })}
            className={slider}
          />
          <span className={sliderValue}>{balanceLabel(sound.balance)}</span>
        </label>
      </section>

      <section className="mt-6">
        <h3 className={sectionTitle}>Kecepatan putar</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {SPEEDS.map((speed) => (
            <button
              key={speed}
              type="button"
              aria-pressed={sound.speed === speed}
              onClick={() => setSound({ speed })}
              className={chip(sound.speed === speed)}
            >
              {speedLabel(speed)}
            </button>
          ))}
        </div>
      </section>

      <p className="mt-6 text-sm text-redup">
        Pengaturan ini hanya mengubah suara saat diputar di perangkat ini. File mp3 tidak berubah.
      </p>

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={resetSound}
          className="rounded-full border border-white/20 px-5 py-2 font-medium hover:bg-white/10"
        >
          Kembalikan ke bawaan
        </button>
        <button type="button" onClick={onClose} className="tombol-neon rounded-full px-6 py-2">
          Selesai
        </button>
      </div>
    </Dialog>
  )
}
