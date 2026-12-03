import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { formatBytes } from '../lib/format'
import { getTrack, signedFileUrl, type Track } from '../lib/tracks'
import { usePlayer } from '../player/context'
import { BROWSER_PLAYABLE_VIDEO, extensionOf } from '../upload/rules'

const URL_SECONDS = 6 * 60 * 60

type State =
  | { status: 'memuat' }
  | { status: 'tidak-ada' }
  | { status: 'gagal' }
  | { status: 'siap'; track: Track; playUrl: string; downloadUrl: string }

export function WatchPage() {
  const { id } = useParams()
  // Kunci per video: berpindah video memulai halaman ini dari keadaan awal.
  return <WatchView key={id} id={id} />
}

function WatchView({ id }: { id: string | undefined }) {
  const player = usePlayer()
  const [state, setState] = useState<State>({ status: 'memuat' })
  const [cannotPlay, setCannotPlay] = useState(false)

  // Musik dan video tidak diputar bersamaan.
  const { playing, toggle } = player
  useEffect(() => {
    if (playing) toggle()
    // Hanya saat halaman dibuka; musik yang dinyalakan lagi setelahnya dibiarkan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const track = id ? await getTrack(id) : null
        if (!active) return
        if (!track) return setState({ status: 'tidak-ada' })
        const ext = extensionOf(track.storage_path)
        const [playUrl, downloadUrl] = await Promise.all([
          signedFileUrl(track.storage_path, URL_SECONDS),
          signedFileUrl(track.storage_path, URL_SECONDS, `${track.title}.${ext}`),
        ])
        if (active) setState({ status: 'siap', track, playUrl, downloadUrl })
      } catch {
        if (active) setState({ status: 'gagal' })
      }
    })()
    return () => {
      active = false
    }
  }, [id])

  const back = (
    <Link
      to="/?jenis=video"
      className="font-medium text-hijau underline underline-offset-2"
    >
      Kembali ke daftar video
    </Link>
  )

  if (state.status === 'memuat') return <p className="text-redup">Memuat video…</p>
  if (state.status === 'tidak-ada') {
    return (
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Video tidak ditemukan</h1>
        <p className="mt-3 text-redup">Video ini sudah dihapus atau bukan milikmu. {back}</p>
      </section>
    )
  }
  if (state.status === 'gagal') {
    return (
      <section>
        <p role="alert" className="font-medium text-galat">
          Video tidak bisa dimuat. Periksa koneksi internet lalu muat ulang halaman.
        </p>
        <p className="mt-3">{back}</p>
      </section>
    )
  }

  const { track, playUrl, downloadUrl } = state
  const ext = extensionOf(track.storage_path)
  const likelyPlayable = BROWSER_PLAYABLE_VIDEO.has(ext)

  return (
    <section className="max-w-4xl">
      <p className="text-sm">{back}</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight break-words md:text-3xl">{track.title}</h1>
      <p className="mt-1 text-sm text-redup">
        {ext.toUpperCase()}, {formatBytes(track.size_bytes)}
      </p>

      {cannotPlay ? (
        <div className="kaca mt-5 rounded-2xl p-6">
          <p role="alert" className="font-medium">
            Browser ini tidak bisa memutar video {ext.toUpperCase()} ini.
          </p>
          <p className="mt-2 max-w-prose text-redup">
            {likelyPlayable
              ? 'Kemungkinan videonya memakai penyandian yang tidak didukung browser. Unduh filenya untuk diputar dengan aplikasi pemutar video.'
              : 'Format ini umumnya hanya bisa diputar dengan aplikasi pemutar video, bukan browser. Unduh filenya untuk menontonnya.'}
          </p>
        </div>
      ) : (
        <div className="kaca mt-5 overflow-hidden rounded-2xl">
          <video
            key={playUrl}
            src={playUrl}
            controls
            playsInline
            preload="metadata"
            aria-label={track.title}
            onError={() => setCannotPlay(true)}
            className="aspect-video w-full bg-black"
          />
        </div>
      )}

      {!cannotPlay && !likelyPlayable && (
        <p className="mt-3 max-w-prose text-sm text-redup">
          Format {ext.toUpperCase()} sering tidak bisa diputar di browser. Kalau videonya tidak
          muncul, unduh filenya.
        </p>
      )}

      <a href={downloadUrl} className="tombol-neon mt-5 inline-block rounded-full px-6 py-2.5">
        Unduh file
      </a>
    </section>
  )
}
