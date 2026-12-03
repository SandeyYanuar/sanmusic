import { createContext, useContext } from 'react'
import type { MediaKind } from './rules'

export type UploadItem = {
  key: string
  name: string
  size: number
  status: 'menunggu' | 'mengunggah' | 'berhasil' | 'gagal'
  /** 0 sampai 1, hanya berarti saat status 'mengunggah'. */
  progress: number
  /** Alasan gagal, hanya ada saat status 'gagal'. */
  reason?: string
}

export type UploadState = {
  items: UploadItem[]
  /** null selama pemakaian ruang belum diketahui. */
  usedBytes: number | null
  /** Bertambah setiap kali satu lagu berhasil masuk koleksi. */
  completedCount: number
  /** `kind` adalah pilihan pengguna di layar Unggah: file diperiksa sebagai mp3 atau sebagai video. */
  addFiles: (files: File[], kind: MediaKind) => void
  clearFinished: () => void
}

export const UploadContext = createContext<UploadState | null>(null)

export function useUploads(): UploadState {
  const value = useContext(UploadContext)
  if (!value) throw new Error('useUploads harus dipakai di dalam UploadProvider')
  return value
}
