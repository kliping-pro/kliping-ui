import { describe, expect, it } from 'vitest'
import { matchesAccept, validateFiles, formatFileSize } from './files'

function file(name: string, type: string, size = 100): File {
  return new File(['x'.repeat(size)], name, { type })
}

describe('formatFileSize', () => {
  it('memakai satuan yang paling pas', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(15 * 1024 * 1024)).toBe('15 MB')
  })
})

describe('matchesAccept', () => {
  it('menerima semuanya kalau tidak dibatasi', () => {
    expect(matchesAccept(file('a.txt', 'text/plain'))).toBe(true)
  })

  it('mencocokkan akhiran nama', () => {
    expect(matchesAccept(file('laporan.PDF', ''), '.pdf')).toBe(true)
    expect(matchesAccept(file('laporan.doc', ''), '.pdf')).toBe(false)
  })

  it('mencocokkan tipe MIME persis dan kelompoknya', () => {
    expect(matchesAccept(file('a.png', 'image/png'), 'image/png')).toBe(true)
    expect(matchesAccept(file('a.png', 'image/png'), 'image/*')).toBe(true)
    expect(matchesAccept(file('a.png', 'image/png'), 'video/*')).toBe(false)
  })

  it('menerima kalau salah satu pola cocok', () => {
    expect(matchesAccept(file('a.png', 'image/png'), '.pdf,image/*')).toBe(true)
  })
})

describe('validateFiles', () => {
  it('menolak yang tipenya tidak diterima', () => {
    const result = validateFiles([file('a.txt', 'text/plain')], [], { accept: 'image/*' })
    expect(result.accepted).toHaveLength(0)
    expect(result.rejected[0]?.reason).toBe('type')
  })

  it('menolak yang melebihi ukuran', () => {
    const result = validateFiles([file('a.png', 'image/png', 200)], [], { maxSize: 100 })
    expect(result.rejected[0]?.reason).toBe('size')
  })

  it('menolak yang melebihi jumlah, menghitung yang sudah ada', () => {
    const result = validateFiles(
      [file('b.png', 'image/png'), file('c.png', 'image/png')],
      [file('a.png', 'image/png')],
      { maxFiles: 2 },
    )
    expect(result.accepted).toHaveLength(1)
    expect(result.rejected[0]?.reason).toBe('count')
  })

  it('menolak berkas yang sudah ditambahkan', () => {
    const same = file('a.png', 'image/png')
    const result = validateFiles([same], [same], {})
    expect(result.rejected[0]?.reason).toBe('duplicate')
  })

  it('menolak yang sama dua kali dalam satu tempelan', () => {
    const same = file('a.png', 'image/png')
    const result = validateFiles([same, same], [], {})
    expect(result.accepted).toHaveLength(1)
    expect(result.rejected[0]?.reason).toBe('duplicate')
  })
})
