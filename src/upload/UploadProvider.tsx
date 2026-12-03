import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/context'
import { UploadContext, type UploadItem, type UploadState } from './context'
import { QUOTA_BYTES, mediaFormat, rejectionReason, type MediaKind } from './rules'
import { removeOrphanFiles, uploadDeps, usedBytes as fetchUsedBytes } from './storage'
import { UploadError, uploadTrack } from './uploadTrack'

type Queued = { key: string; file: File; kind: MediaKind }

/**
 * Antrean unggahan. Ditaruh di atas halaman supaya unggahan terus berjalan
 * saat pengguna berpindah antara Koleksi dan Unggah.
 */
export function UploadProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const userId = session?.user.id ?? null

  const [items, setItems] = useState<UploadItem[]>([])
  const [usedBytes, setUsedBytes] = useState<number | null>(null)
  const [completedCount, setCompletedCount] = useState(0)

  const queue = useRef<Queued[]>([])
  const running = useRef(false)
  const used = useRef<number | null>(null)

  const patch = useCallback((key: string, change: Partial<UploadItem>) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...change } : item)))
  }, [])

  const refreshUsed = useCallback(async () => {
    try {
      const bytes = await fetchUsedBytes()
      used.current = bytes
      setUsedBytes(bytes)
    } catch {
      // Pemakaian ruang tidak terbaca; tampilan tetap memakai angka terakhir.
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    void (async () => {
      try {
        await removeOrphanFiles(userId)
      } catch {
        // Pembersihan gagal tidak menghalangi pemakaian; dicoba lagi saat aplikasi dibuka berikutnya.
      }
      await refreshUsed()
    })()
  }, [userId, refreshUsed])

  const drain = useCallback(async () => {
    if (running.current || !userId) return
    running.current = true
    try {
      for (let next = queue.current.shift(); next; next = queue.current.shift()) {
        const { key, file, kind } = next

        const rejected = await rejectionReason(file, kind)
        if (rejected) {
          patch(key, { status: 'gagal', reason: rejected })
          continue
        }
        if (used.current !== null && used.current + file.size > QUOTA_BYTES) {
          patch(key, { status: 'gagal', reason: 'Ruang penyimpanan 1 GB sudah penuh.' })
          continue
        }

        patch(key, { status: 'mengunggah', progress: 0 })
        try {
          await uploadTrack(
            file,
            userId,
            (progress) => patch(key, { progress }),
            uploadDeps,
            mediaFormat(file, kind),
          )
          patch(key, { status: 'berhasil', progress: 1 })
          used.current = (used.current ?? 0) + file.size
          setUsedBytes(used.current)
          setCompletedCount((count) => count + 1)
        } catch (error) {
          patch(key, {
            status: 'gagal',
            reason: error instanceof UploadError ? error.message : 'Unggahan gagal. Coba lagi.',
          })
        }
      }
    } finally {
      running.current = false
    }
  }, [userId, patch])

  const addFiles = useCallback(
    (files: File[], kind: MediaKind) => {
      const added = files.map((file) => ({ key: crypto.randomUUID(), file, kind }))
      queue.current.push(...added)
      setItems((current) => [
        ...current,
        ...added.map(({ key, file }) => ({
          key,
          name: file.name,
          size: file.size,
          status: 'menunggu' as const,
          progress: 0,
        })),
      ])
      void drain()
    },
    [drain],
  )

  const clearFinished = useCallback(() => {
    setItems((current) =>
      current.filter((item) => item.status === 'menunggu' || item.status === 'mengunggah'),
    )
  }, [])

  const value = useMemo<UploadState>(
    () => ({ items, usedBytes, completedCount, addFiles, clearFinished }),
    [items, usedBytes, completedCount, addFiles, clearFinished],
  )

  return <UploadContext.Provider value={value}>{children}</UploadContext.Provider>
}
