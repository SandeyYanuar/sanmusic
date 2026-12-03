import { useRef, useState, type DragEvent } from 'react'
import { formatBytes } from '../lib/format'
import { useUploads, type UploadItem } from '../upload/context'
import { MAX_FILE_MB, QUOTA_BYTES, VIDEO_FORMATS, VIDEO_FORMATS_LABEL, type MediaKind } from '../upload/rules'

const VIDEO_ACCEPT = Object.keys(VIDEO_FORMATS)
  .map((ext) => `.${ext}`)
  .join(',')

function kindButton(on: boolean) {
  return [
    'rounded-full border px-5 py-2 font-medium',
    on
      ? 'border-hijau bg-hijau/15 text-hijau shadow-[0_0_14px_rgb(43_255_136/0.4)]'
      : 'border-white/20 text-teks hover:bg-white/10',
  ].join(' ')
}

function StatusText({ item }: { item: UploadItem }) {
  if (item.status === 'menunggu') return <span className="text-redup">Menunggu giliran</span>
  if (item.status === 'mengunggah') {
    return <span className="text-hijau">Mengunggah {Math.round(item.progress * 100)}%</span>
  }
  if (item.status === 'berhasil') return <span className="font-medium">Masuk koleksi</span>
  return <span className="font-medium text-galat">Gagal: {item.reason}</span>
}

export function UnggahPage() {
  const { items, usedBytes, addFiles, clearFinished } = useUploads()
  const input = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [kind, setKind] = useState<MediaKind>('audio')

  function handleDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    addFiles(Array.from(event.dataTransfer.files), kind)
  }

  const usedFraction = usedBytes === null ? 0 : Math.min(1, usedBytes / QUOTA_BYTES)
  const hasFinished = items.some((item) => item.status === 'berhasil' || item.status === 'gagal')

  return (
    <section className="max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight">Unggah</h1>

      <div role="group" aria-label="Jenis file yang diunggah" className="mt-5 flex gap-2">
        <button
          type="button"
          aria-pressed={kind === 'audio'}
          onClick={() => setKind('audio')}
          className={kindButton(kind === 'audio')}
        >
          MP3
        </button>
        <button
          type="button"
          aria-pressed={kind === 'video'}
          onClick={() => setKind('video')}
          className={kindButton(kind === 'video')}
        >
          Video
        </button>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={[
          'mt-5 rounded-2xl border-2 border-dashed px-6 py-12 text-center backdrop-blur-xl',
          dragging
            ? 'border-hijau bg-hijau/10 shadow-[0_0_34px_rgb(43_255_136/0.4)]'
            : 'border-white/25 bg-white/5',
        ].join(' ')}
      >
        <p className="text-lg font-medium">
          {kind === 'audio' ? 'Seret file mp3 ke sini' : 'Seret file video ke sini'}
        </p>
        <p className="mt-1 text-sm text-redup">{kind === 'audio'
            ? `Boleh banyak sekaligus. Paling besar ${MAX_FILE_MB} MB per file.`
            : `Format: ${VIDEO_FORMATS_LABEL}. Paling besar ${MAX_FILE_MB} MB per file.`}</p>
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="tombol-neon mt-5 rounded-full px-6 py-2.5"
        >
          {kind === 'audio' ? 'Pilih file mp3' : 'Pilih file video'}
        </button>
        <input
          ref={input}
          type="file"
          accept={kind === 'audio' ? '.mp3,audio/mpeg' : VIDEO_ACCEPT}
          multiple
          className="sr-only"
          aria-label={kind === 'audio' ? 'Pilih file mp3' : 'Pilih file video'}
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []), kind)
            event.target.value = ''
          }}
        />
      </div>

      <div className="mt-5">
        <div
          role="progressbar"
          aria-label="Ruang terpakai"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(usedFraction * 100)}
          className="h-2 overflow-hidden rounded-full bg-white/10"
        >
          <div className="garis-neon h-full" style={{ width: `${usedFraction * 100}%` }} />
        </div>
        <p className="mt-1.5 text-sm text-redup">
          {usedBytes === null
            ? 'Menghitung ruang terpakai…'
            : `${formatBytes(usedBytes)} dari ${formatBytes(QUOTA_BYTES)} terpakai`}
        </p>
      </div>

      {items.length > 0 && (
        <div className="mt-8">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold tracking-tight">Unggahan</h2>
            {hasFinished && (
              <button
                type="button"
                onClick={clearFinished}
                className="text-sm font-medium text-hijau underline underline-offset-2"
              >
                Bersihkan yang selesai
              </button>
            )}
          </div>
          <ul className="kaca mt-3 divide-y divide-white/10 rounded-2xl">
            {items.map((item) => (
              <li key={item.key} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate font-medium">{item.name}</span>
                  <span className="shrink-0 text-sm text-redup">{formatBytes(item.size)}</span>
                </div>
                <p className="mt-0.5 text-sm" aria-live="polite">
                  <StatusText item={item} />
                </p>
                {item.status === 'mengunggah' && (
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="garis-neon h-full" style={{ width: `${item.progress * 100}%` }} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
