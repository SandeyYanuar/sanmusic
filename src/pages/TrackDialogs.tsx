import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Track, TrackDetails } from '../lib/tracks'

const fieldClass =
  'medan mt-1 w-full px-3 py-2'
const primaryButton =
  'tombol-neon rounded-full px-5 py-2 disabled:cursor-wait disabled:opacity-60'
const quietButton = 'rounded-full border border-white/20 px-5 py-2 font-medium hover:bg-white/10'

export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-20 grid place-items-center bg-malam/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md kaca-tebal max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl p-6"
      >
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function EditTrackDialog({
  track,
  onSave,
  onClose,
}: {
  track: Track
  /** Menyimpan perubahan; melempar galat kalau gagal. */
  onSave: (details: TrackDetails) => Promise<void>
  onClose: () => void
}) {
  const [title, setTitle] = useState(track.title)
  const [artist, setArtist] = useState(track.artist ?? '')
  const [album, setAlbum] = useState(track.album ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) {
      setError('Judul tidak boleh kosong.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave({
        title: title.trim(),
        artist: artist.trim() || null,
        album: album.trim() || null,
      })
      onClose()
    } catch {
      setSaving(false)
      setError('Perubahan tidak tersimpan. Periksa koneksi internet lalu coba lagi.')
    }
  }

  return (
    <Dialog title="Ubah keterangan lagu" onClose={onClose}>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <label className="block text-sm font-medium text-redup">
          Judul
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`${fieldClass} text-base`}
          />
        </label>
        <label className="block text-sm font-medium text-redup">
          Artis
          <input
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            className={`${fieldClass} text-base`}
          />
        </label>
        <label className="block text-sm font-medium text-redup">
          Album
          <input
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            className={`${fieldClass} text-base`}
          />
        </label>

        {error && (
          <p role="alert" className="text-sm font-medium text-galat">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={quietButton}>
            Batal
          </button>
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? 'Menyimpan…' : 'Simpan perubahan'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function DeleteTrackDialog({
  track,
  onDelete,
  onClose,
}: {
  track: Track
  /** Menghapus lagu; melempar galat kalau gagal. */
  onDelete: () => Promise<void>
  onClose: () => void
}) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await onDelete()
      onClose()
    } catch {
      setDeleting(false)
      setError('Lagu tidak terhapus. Periksa koneksi internet lalu coba lagi.')
    }
  }

  return (
    <Dialog title="Hapus lagu" onClose={onClose}>
      <p className="mt-3">
        Hapus <strong>{track.title}</strong> dari koleksi? Filenya ikut terhapus dan tidak bisa
        dikembalikan.
      </p>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-galat">
          {error}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" autoFocus onClick={onClose} className={quietButton}>
          Batal
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={() => void handleDelete()}
          className="rounded-full bg-galat px-5 py-2 font-bold text-malam shadow-[0_0_22px_rgb(255_122_144/0.5)] hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
        >
          {deleting ? 'Menghapus…' : 'Hapus lagu'}
        </button>
      </div>
    </Dialog>
  )
}
