/**
 * Logika murni daftar "Saved" — tanpa Vue, tanpa `localStorage` — supaya bisa
 * diuji langsung. Keadaan reaktif dan penyimpanannya ada di `saved.ts`.
 *
 * Satu entri = satu item registry yang disimpan pembaca, dengan bagian halaman
 * tempat ia berhenti membaca (`anchor`), Project pengelompokan, dan catatan
 * pendek. Bentuk data berversi (`kliping:v1:saved`); keranjang lama
 * "Start setup" (`kliping:setup`, daftar nama) dipindahkan sekali.
 */

export const STORAGE_KEY = 'kliping:v1:saved'
export const LEGACY_STORAGE_KEY = 'kliping:setup'
export const NOTE_MAX = 140
export const PROJECT_MAX = 40
/** Batas wajar daftar; lebih dari ini hampir pasti bukan simpanan manusia. */
export const MAX_ENTRIES = 300

export interface SavedEntry {
  /** Registry item name. */
  name: string
  /** Heading id on the item's page where the reader stopped, without `#`. */
  anchor?: string
  /** Project the entry is grouped under; missing means ungrouped. */
  project?: string
  /** Short note written by the reader. */
  note?: string
  /** When the entry was saved, epoch milliseconds. */
  savedAt: number
}

export interface SavedGroup {
  /** Project name, or `''` for ungrouped entries. */
  project: string
  entries: SavedEntry[]
}

const ANCHOR_PATTERN = /^[\w-]{1,80}$/
const NAME_PATTERN = /^[a-z0-9][\w-]{0,79}$/

const clean = (value: unknown, max: number) =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined

/** Satu entri dari data mentah, atau `null` bila tidak sah. */
export function toEntry(raw: unknown, now = Date.now()): SavedEntry | null {
  if (typeof raw === 'string')
    return NAME_PATTERN.test(raw) ? { name: raw, savedAt: now } : null
  if (!raw || typeof raw !== 'object')
    return null
  const r = raw as Record<string, unknown>
  if (typeof r.name !== 'string' || !NAME_PATTERN.test(r.name))
    return null
  const entry: SavedEntry = {
    name: r.name,
    savedAt: typeof r.savedAt === 'number' && Number.isFinite(r.savedAt) ? r.savedAt : now,
  }
  if (typeof r.anchor === 'string' && ANCHOR_PATTERN.test(r.anchor))
    entry.anchor = r.anchor
  const project = clean(r.project, PROJECT_MAX)
  if (project)
    entry.project = project
  const note = clean(r.note, NOTE_MAX)
  if (note)
    entry.note = note
  return entry
}

/** Daftar entri yang sah dan unik per nama (yang pertama menang), dari data mentah. */
export function parseEntries(raw: unknown, now = Date.now()): SavedEntry[] {
  if (!Array.isArray(raw))
    return []
  const seen = new Set<string>()
  const out: SavedEntry[] = []
  for (const item of raw) {
    const entry = toEntry(item, now)
    if (entry && !seen.has(entry.name)) {
      seen.add(entry.name)
      out.push(entry)
    }
    if (out.length >= MAX_ENTRIES)
      break
  }
  return out
}

/** Membaca teks JSON tersimpan; teks rusak dianggap kosong. */
export function readStored(text: string | null, now = Date.now()): SavedEntry[] {
  if (!text)
    return []
  try {
    return parseEntries(JSON.parse(text), now)
  }
  catch {
    return []
  }
}

/**
 * Menggabungkan simpanan sekarang dengan keranjang lama: nama yang belum ada
 * ditambahkan di belakang. Dipakai sekali saat kunci lama masih ada.
 */
export function mergeLegacy(current: SavedEntry[], legacyText: string | null, now = Date.now()): SavedEntry[] {
  const legacy = readStored(legacyText, now)
  const names = new Set(current.map(e => e.name))
  return [...current, ...legacy.filter(e => !names.has(e.name))].slice(0, MAX_ENTRIES)
}

/** Entri dikelompokkan per Project (urut abjad); yang tanpa Project paling akhir. */
export function groupByProject(entries: readonly SavedEntry[]): SavedGroup[] {
  const groups = new Map<string, SavedEntry[]>()
  for (const entry of entries) {
    const key = entry.project ?? ''
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
    .map(([project, list]) => ({ project, entries: list }))
}

/** Query tautan bagikan: `items=a,b,c` dan, bila ada, `project=…`. */
export function shareQuery(entries: readonly SavedEntry[], project = ''): string {
  const params = new URLSearchParams()
  params.set('items', entries.map(e => e.name).join(','))
  if (project)
    params.set('project', project)
  return params.toString()
}

/** Isi tautan bagikan dari query string; `null` bila tidak ada daftar. */
export function parseShareQuery(search: string): { names: string[], project: string } | null {
  const params = new URLSearchParams(search)
  const items = params.get('items')
  if (!items)
    return null
  const names = [...new Set(items.split(',').map(s => s.trim()).filter(s => NAME_PATTERN.test(s)))].slice(0, MAX_ENTRIES)
  if (names.length === 0)
    return null
  return { names, project: clean(params.get('project'), PROJECT_MAX) ?? '' }
}

/** Alamat halaman dokumentasi untuk sebuah entri, dengan penanda asal dan bagiannya. */
export function entryHref(path: string, entry: Pick<SavedEntry, 'anchor'>, project = ''): string {
  const params = new URLSearchParams({ from: 'saved' })
  if (project)
    params.set('project', project)
  return `${path}?${params.toString()}${entry.anchor ? `#${entry.anchor}` : ''}`
}
