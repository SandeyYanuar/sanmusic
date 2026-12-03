import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import {
  filterTracks,
  sortTracks,
  type SortDirection,
  type SortKey,
} from '../lib/collection'
import { formatBytes, formatDuration, formatTotalDuration } from '../lib/format'
import { deleteTrack, listTracks, updateTrackDetails, type Track } from '../lib/tracks'
import { usePlayer } from '../player/context'
import { useUploads } from '../upload/context'
import { kindOfPath, type MediaKind } from '../upload/rules'
import { DeleteTrackDialog, EditTrackDialog } from './TrackDialogs'

const PLAY_PATH = 'M7 4.5v15l13-7.5z'
const PAUSE_PATH = 'M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z'

type Sort = { key: SortKey; direction: SortDirection }

const COLUMNS: { key: SortKey; label: string; className: string }[] = [
  { key: 'title', label: 'Judul', className: 'px-2 sm:px-4' },
  { key: 'artist', label: 'Artis', className: 'hidden px-4 sm:table-cell' },
  { key: 'album', label: 'Album', className: 'hidden px-4 md:table-cell' },
  { key: 'duration_seconds', label: 'Durasi', className: 'px-4 text-right' },
]

export function KoleksiPage() {
  const { completedCount, usedBytes } = useUploads()
  const player = usePlayer()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const kind: MediaKind = params.get('jenis') === 'video' ? 'video' : 'audio'
  const [tracks, setTracks] = useState<Track[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  // Bawaan: yang terbaru diunggah di atas.
  const [sort, setSort] = useState<Sort>({ key: 'created_at', direction: 'desc' })
  const [editing, setEditing] = useState<Track | null>(null)
  const [deleting, setDeleting] = useState<Track | null>(null)

  useEffect(() => {
    let active = true
    listTracks()
      .then((rows) => {
        if (!active) return
        setTracks(rows)
        setFailed(false)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [completedCount])

  // Bagian yang sedang dibuka: hanya mp3, atau hanya video.
  const section = useMemo(
    () => (tracks ? tracks.filter((track) => kindOfPath(track.storage_path) === kind) : null),
    [tracks, kind],
  )
  const visible = useMemo(
    () => (section ? sortTracks(filterTracks(section, query), sort.key, sort.direction) : []),
    [section, query, sort],
  )
  const columns = kind === 'audio' ? COLUMNS : COLUMNS.filter((c) => c.key !== 'artist' && c.key !== 'album')

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    )
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <h1 className="text-3xl font-bold tracking-tight">Koleksi</h1>
        {section && section.length > 0 && (
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={kind === 'audio' ? 'Cari judul, artis, atau album' : 'Cari judul video'}
            aria-label="Cari di koleksi"
            className="medan w-full px-4 py-2 sm:w-72"
          />
        )}
      </div>

      <div role="tablist" aria-label="Jenis koleksi" className="mt-5 flex gap-2">
        {(['audio', 'video'] as const).map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={kind === item}
            onClick={() => {
              setQuery('')
              setParams(item === 'video' ? { jenis: 'video' } : {}, { replace: true })
            }}
            className={[
              'rounded-full border px-5 py-2 font-medium',
              kind === item
                ? 'border-hijau bg-hijau/15 text-hijau shadow-[0_0_14px_rgb(43_255_136/0.4)]'
                : 'border-white/20 text-teks hover:bg-white/10',
            ].join(' ')}
          >
            {item === 'audio' ? 'MP3' : 'Video'}
            {tracks && (
              <span className="ml-2 text-sm opacity-80 tabular-nums">
                {tracks.filter((t) => kindOfPath(t.storage_path) === item).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {section && section.length > 0 && (
        <dl className="mt-4 grid grid-cols-3 gap-3 md:gap-4">
          <div className="kaca min-w-0 rounded-2xl px-3 py-3 sm:px-4 sm:py-3.5">
            <dt className="truncate text-xs text-redup sm:text-sm">{kind === 'audio' ? 'Lagu' : 'Video'}</dt>
            <dd className="teks-neon mt-0.5 text-lg font-extrabold sm:text-2xl md:text-3xl tracking-tight tabular-nums">
              {section.length}
            </dd>
          </div>
          <div className="kaca min-w-0 rounded-2xl px-3 py-3 sm:px-4 sm:py-3.5">
            <dt className="truncate text-xs text-redup sm:text-sm">Total durasi</dt>
            <dd className="mt-0.5 text-lg font-bold tracking-tight whitespace-nowrap tabular-nums sm:text-2xl md:text-3xl">
              {formatTotalDuration(section.reduce((sum, t) => sum + (t.duration_seconds ?? 0), 0))}
            </dd>
          </div>
          <div className="kaca min-w-0 rounded-2xl px-3 py-3 sm:px-4 sm:py-3.5">
            <dt className="truncate text-xs text-redup sm:text-sm">Ruang terpakai</dt>
            <dd className="mt-0.5 text-lg font-bold tracking-tight whitespace-nowrap tabular-nums sm:text-2xl md:text-3xl">
              {usedBytes === null ? '…' : formatBytes(usedBytes)}
            </dd>
          </div>
        </dl>
      )}

      {failed && (
        <p role="alert" className="mt-3 font-medium text-galat">
          Koleksi tidak bisa dimuat. Periksa koneksi internet lalu muat ulang halaman.
        </p>
      )}

      {!failed && tracks === null && <p className="mt-3 text-redup">Memuat koleksi…</p>}

      {!failed && section?.length === 0 && (
        <p className="mt-4 max-w-prose text-redup">
          {kind === 'audio' ? 'Belum ada mp3 di koleksimu.' : 'Belum ada video di koleksimu.'}{' '}
          <Link to="/unggah" className="font-medium text-hijau underline underline-offset-2">
            {kind === 'audio' ? 'Unggah mp3 pertamamu' : 'Unggah video pertamamu'}
          </Link>
          .
        </p>
      )}

      {section && section.length > 0 && visible.length === 0 && (
        <p className="mt-5 text-redup">Tidak ada {kind === 'audio' ? 'lagu' : 'video'} yang cocok dengan “{query.trim()}”.</p>
      )}

      {visible.length > 0 && (
        <div className="kaca mt-5 overflow-x-auto rounded-2xl">
          <table className="w-full text-left">
            <thead className="border-b border-white/10 text-sm text-redup">
              <tr>
                <th scope="col" className="w-12 py-2.5 pl-3">
                  <span className="sr-only">Putar</span>
                </th>
                {columns.map((column) => {
                  const active = sort.key === column.key
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={
                        active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
                      }
                      className={`${column.className} py-2.5 font-medium`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(column.key)}
                        className={`hover:text-teks ${active ? 'font-semibold text-hijau' : ''}`}
                      >
                        {column.label}
                        <span aria-hidden="true">
                          {active ? (sort.direction === 'asc' ? ' ▲' : ' ▼') : ''}
                        </span>
                      </button>
                    </th>
                  )
                })}
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">Tindakan</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {visible.map((track, index) => {
                const active = player.current?.id === track.id
                const activePlaying = active && player.playing
                return (
                  <tr key={track.id} className={active ? 'bg-hijau/10 shadow-[inset_3px_0_0_var(--color-hijau)]' : undefined}>
                    <td className="py-1.5 pl-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (kind === 'video') {
                            void navigate(`/tonton/${track.id}`)
                            return
                          }
                          if (activePlaying) {
                            player.toggle()
                            return
                          }
                          if (active) player.toggle()
                          else player.playFrom(visible, index)
                          void navigate('/putar')
                        }}
                        aria-label={`${kind === 'video' ? 'Tonton' : activePlaying ? 'Jeda' : 'Putar'} ${track.title}`}
                        className="grid size-9 place-items-center rounded-full text-teks hover:bg-hijau hover:text-malam hover:shadow-[0_0_18px_rgb(43_255_136/0.6)]"
                      >
                        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
                          <path d={activePlaying ? PAUSE_PATH : PLAY_PATH} />
                        </svg>
                      </button>
                    </td>
                    <td className="px-2 py-2.5 font-medium break-words sm:px-4">{track.title}</td>
                    {kind === 'audio' && (
                      <>
                        <td className="hidden px-4 py-2.5 text-redup sm:table-cell">{track.artist ?? '–'}</td>
                    <td className="hidden px-4 py-2.5 text-redup md:table-cell">
                      {track.album ?? '–'}
                    </td>
                      </>
                    )}
                    <td className="px-4 py-2.5 text-right text-redup tabular-nums">
                      {formatDuration(track.duration_seconds)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-sm whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditing(track)}
                        aria-label={`Ubah keterangan ${track.title}`}
                        className="font-medium text-hijau underline underline-offset-2"
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(track)}
                        aria-label={`Hapus ${track.title}`}
                        className="ml-4 font-medium text-galat underline underline-offset-2"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditTrackDialog
          track={editing}
          onClose={() => setEditing(null)}
          onSave={async (details) => {
            await updateTrackDetails(editing.id, details)
            const updated = { ...editing, ...details }
            setTracks((current) => current?.map((t) => (t.id === updated.id ? updated : t)) ?? null)
            player.replaceTrack(updated)
          }}
        />
      )}

      {deleting && (
        <DeleteTrackDialog
          track={deleting}
          onClose={() => setDeleting(null)}
          onDelete={async () => {
            await deleteTrack(deleting)
            player.removeTrack(deleting.id)
            setTracks((current) => current?.filter((t) => t.id !== deleting.id) ?? null)
          }}
        />
      )}
    </section>
  )
}
