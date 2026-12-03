/** Aturan perpindahan lagu di dalam antrean. Dipisah dari elemen audio supaya bisa diuji. */

/** Setelah lewat sekian detik, tombol "sebelumnya" mengulang lagu yang sedang diputar. */
export const RESTART_THRESHOLD_SECONDS = 3

/** Indeks lagu berikutnya, atau null kalau lagu yang sedang diputar adalah yang terakhir. */
export function nextIndex(length: number, index: number | null): number | null {
  if (index === null) return null
  return index + 1 < length ? index + 1 : null
}

/**
 * Apa yang dilakukan tombol "sebelumnya": mengulang lagu ini dari awal,
 * atau pindah ke lagu sebelumnya.
 */
export function previousAction(
  index: number | null,
  currentTime: number,
): { type: 'restart' } | { type: 'goto'; index: number } | null {
  if (index === null) return null
  if (currentTime > RESTART_THRESHOLD_SECONDS || index === 0) return { type: 'restart' }
  return { type: 'goto', index: index - 1 }
}

/**
 * Antrean setelah satu lagu dikeluarkan (misalnya karena dihapus dari koleksi).
 * `removedCurrent` benar kalau lagu yang dikeluarkan adalah yang sedang diputar.
 */
export function removeFromQueue<T extends { id: string }>(
  queue: T[],
  index: number | null,
  id: string,
): { queue: T[]; index: number | null; removedCurrent: boolean } {
  const at = queue.findIndex((item) => item.id === id)
  if (at === -1) return { queue, index, removedCurrent: false }
  const rest = queue.filter((item) => item.id !== id)
  if (index === null) return { queue: rest, index: null, removedCurrent: false }
  if (at === index) return { queue: rest, index: null, removedCurrent: true }
  return { queue: rest, index: at < index ? index - 1 : index, removedCurrent: false }
}

export type RepeatMode = 'off' | 'all' | 'one'

/** Urutan tombol ulang: mati, ulang semua, ulang satu lagu, lalu mati lagi. */
export function nextRepeatMode(mode: RepeatMode): RepeatMode {
  return mode === 'off' ? 'all' : mode === 'all' ? 'one' : 'off'
}

/** Lagu yang diputar setelah lagu sekarang habis dengan sendirinya; null berarti berhenti. */
export function indexAfterEnd(
  length: number,
  index: number | null,
  repeat: RepeatMode,
): number | null {
  if (index === null || length === 0) return null
  if (repeat === 'one') return index
  if (repeat === 'all') return (index + 1) % length
  return nextIndex(length, index)
}

/** Lagu yang dituju tombol "berikutnya"; dengan mode ulang, lagu terakhir kembali ke awal. */
export function indexForNext(
  length: number,
  index: number | null,
  repeat: RepeatMode,
): number | null {
  if (index === null || length === 0) return null
  if (repeat === 'off') return nextIndex(length, index)
  return (index + 1) % length
}

/** Antrean acak: lagu yang dipilih tetap pertama, sisanya diacak. Larik asal tidak diubah. */
export function shuffledQueue<T>(tracks: T[], at: number, random: () => number = Math.random): T[] {
  const rest = tracks.filter((_, i) => i !== at)
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }
  return tracks[at] === undefined ? rest : [tracks[at], ...rest]
}
