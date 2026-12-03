/**
 * Batas ukuran per file, ditetapkan pemilik (paket gratis Supabase mengizinkan sampai 50 MB).
 * Bucket `tracks` memakai batas yang sama.
 */
export const MAX_FILE_MB = 20
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024
/** Kapasitas penyimpanan paket gratis Supabase untuk seluruh proyek. */
export const QUOTA_BYTES = 1024 ** 3

export type MediaKind = 'audio' | 'video'

/** Format video yang boleh diunggah: ekstensi file dan jenis isi yang dikirim ke penyimpanan. */
export const VIDEO_FORMATS: Record<string, string> = {
  mp4: 'video/mp4',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
  mkv: 'video/x-matroska',
  mov: 'video/quicktime',
  avi: 'video/x-msvideo',
  webm: 'video/webm',
  wmv: 'video/x-ms-wmv',
}
export const VIDEO_FORMATS_LABEL = 'mp4, mpeg, mkv, mov, avi, webm, wmv'

/** Format yang umumnya bisa diputar langsung oleh browser; sisanya hanya bisa diunduh. */
export const BROWSER_PLAYABLE_VIDEO = new Set(['mp4', 'webm', 'mov'])

export type MediaFormat = { kind: MediaKind; ext: string; contentType: string }

export function extensionOf(name: string): string {
  const match = /\.([^.\\/]+)$/.exec(name)
  return match ? match[1].toLowerCase() : ''
}

/** Jenis media sebuah file tersimpan, dilihat dari ekstensi alamatnya. */
export function kindOfPath(path: string): MediaKind {
  return extensionOf(path) === 'mp3' ? 'audio' : 'video'
}

export function titleFromFilename(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim()
  return base || 'Tanpa judul'
}

/** Awal file mp3: tag ID3v2, atau langsung bingkai audio MPEG (11 bit sinkron). */
function startsLikeMp3(bytes: Uint8Array): boolean {
  if (bytes.length < 3) return false
  const id3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33
  const frameSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0
  return id3 || frameSync
}

const ascii = (bytes: Uint8Array, from: number, to: number) =>
  String.fromCharCode(...bytes.slice(from, to))

/** Awal file dari salah satu wadah video yang diizinkan. */
function startsLikeVideo(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false
  // MP4 dan MOV: kotak pertama bernama ftyp (atau moov/mdat/wide/free/skip pada MOV lama).
  if (['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(ascii(bytes, 4, 8))) return true
  // MKV dan WebM (EBML).
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return true
  // AVI.
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'AVI ') return true
  // WMV (ASF).
  if (bytes[0] === 0x30 && bytes[1] === 0x26 && bytes[2] === 0xb2 && bytes[3] === 0x75) return true
  // MPEG program stream atau video stream, dan MPEG transport stream.
  if (bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] >= 0xb0) return true
  if (bytes[0] === 0x47) return true
  return false
}

/**
 * Memeriksa file sebelum diunggah.
 * Mengembalikan alasan penolakan untuk ditampilkan, atau null kalau file boleh diunggah.
 */
export async function rejectionReason(file: File, kind: MediaKind = 'audio'): Promise<string | null> {
  if (file.size === 0) return 'File kosong.'
  if (file.size > MAX_FILE_BYTES) return `Ukuran melebihi ${MAX_FILE_MB} MB.`

  if (kind === 'audio') {
    const namedMp3 = /\.mp3$/i.test(file.name)
    const typedMp3 = file.type === 'audio/mpeg' || file.type === 'audio/mp3'
    if (!namedMp3 && !typedMp3) return 'Bukan file mp3.'

    const head = new Uint8Array(await file.slice(0, 3).arrayBuffer())
    if (!startsLikeMp3(head)) return 'Isi file bukan mp3.'
    return null
  }

  if (!(extensionOf(file.name) in VIDEO_FORMATS)) {
    return `Bukan format video yang diizinkan (${VIDEO_FORMATS_LABEL}).`
  }
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (!startsLikeVideo(head)) return 'Isi file bukan video yang dikenali.'
  return null
}

/** Ekstensi dan jenis isi yang dipakai saat menyimpan file; panggil setelah file lolos pemeriksaan. */
export function mediaFormat(file: File, kind: MediaKind): MediaFormat {
  if (kind === 'audio') return { kind, ext: 'mp3', contentType: 'audio/mpeg' }
  const ext = extensionOf(file.name)
  return { kind, ext, contentType: VIDEO_FORMATS[ext] ?? 'application/octet-stream' }
}
