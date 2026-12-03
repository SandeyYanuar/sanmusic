import { expect, test } from 'vitest'
import { formatBytes, formatDuration, formatTotalDuration } from './format'

test('durasi lagu ditulis menit:detik', () => {
  expect(formatDuration(18.44)).toBe('0:18')
  expect(formatDuration(222)).toBe('3:42')
  expect(formatDuration(null)).toBe('–')
})

test('jumlah durasi memakai satuan yang sesuai besarnya', () => {
  expect(formatTotalDuration(18.44)).toBe('18 dtk')
  expect(formatTotalDuration(125)).toBe('2 mnt')
  expect(formatTotalDuration(3600)).toBe('1 jam')
  expect(formatTotalDuration(4320)).toBe('1 jam 12 mnt')
})

test('ukuran file memakai KB, MB, atau GB dengan koma desimal', () => {
  expect(formatBytes(300 * 1024)).toBe('300 KB')
  expect(formatBytes(5.5 * 1024 * 1024)).toBe('5,5 MB')
  expect(formatBytes(1024 ** 3)).toBe('1,00 GB')
})
