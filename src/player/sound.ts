/** Pengaturan suara dan aturannya. Dipisah dari Web Audio supaya bisa diuji. */

export type SoundSettings = {
  /** Penguatan tiap pita equalizer dalam dB, urut dari bass ke treble. */
  bands: number[]
  /** -1 (kiri penuh) sampai 1 (kanan penuh). */
  balance: number
  /** Kecepatan putar; 1 berarti normal. */
  speed: number
}

export const BANDS = [
  { hz: 60, label: 'Bass' },
  { hz: 230, label: 'Bass atas' },
  { hz: 910, label: 'Tengah' },
  { hz: 3600, label: 'Vokal' },
  { hz: 14000, label: 'Treble' },
] as const

/** Batas penguatan tiap pita. Lebih dari ini suara mudah pecah. */
export const BAND_LIMIT_DB = 12
export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const

export const DEFAULT_SOUND: SoundSettings = { bands: [0, 0, 0, 0, 0], balance: 0, speed: 1 }

export const PRESETS: { id: string; name: string; bands: number[] }[] = [
  { id: 'normal', name: 'Normal', bands: [0, 0, 0, 0, 0] },
  { id: 'bass', name: 'Bass kuat', bands: [8, 5, 0, 0, 0] },
  { id: 'vokal', name: 'Vokal jernih', bands: [-2, -1, 3, 5, 2] },
  { id: 'treble', name: 'Treble cerah', bands: [0, 0, 0, 4, 7] },
  { id: 'pesta', name: 'Pesta', bands: [7, 3, -1, 3, 6] },
  { id: 'lembut', name: 'Lembut', bands: [2, 1, 0, -2, -4] },
]

const STORAGE_KEY = 'sanmusic.suara'

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback
}

/** Merapikan pengaturan dari sumber yang tidak tepercaya (penyimpanan lokal, masukan pengguna). */
export function normalizeSound(input: unknown): SoundSettings {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Partial<SoundSettings>
  const bands = Array.isArray(raw.bands) ? raw.bands : []
  return {
    bands: BANDS.map((_, i) => Math.round(clamp(bands[i], -BAND_LIMIT_DB, BAND_LIMIT_DB, 0))),
    balance: Math.round(clamp(raw.balance, -1, 1, 0) * 10) / 10,
    speed: clamp(raw.speed, SPEEDS[0], SPEEDS[SPEEDS.length - 1], 1),
  }
}

/** Preset yang persis cocok dengan susunan pita ini, atau null kalau diatur sendiri. */
export function matchingPreset(bands: number[]): string | null {
  return PRESETS.find((p) => p.bands.every((gain, i) => gain === bands[i]))?.id ?? null
}

/** Equalizer dan keseimbangan butuh pengolahan Web Audio; kecepatan dan volume tidak. */
export function needsAudioGraph(settings: SoundSettings): boolean {
  return settings.balance !== 0 || settings.bands.some((gain) => gain !== 0)
}

export function loadSound(storage: Pick<Storage, 'getItem'> = localStorage): SoundSettings {
  try {
    return normalizeSound(JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    return normalizeSound(null)
  }
}

export function saveSound(
  settings: SoundSettings,
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

export function balanceLabel(balance: number): string {
  if (balance === 0) return 'Tengah'
  return `${balance < 0 ? 'Kiri' : 'Kanan'} ${Math.round(Math.abs(balance) * 100)}%`
}

export function gainLabel(gain: number): string {
  return `${gain > 0 ? '+' : gain < 0 ? '−' : ''}${Math.abs(gain)} dB`
}

export function speedLabel(speed: number): string {
  return `${String(speed).replace('.', ',')}x`
}
