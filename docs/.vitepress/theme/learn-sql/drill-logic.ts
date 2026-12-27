/**
 * SQL Drill: tujuh mode latihan di atas kartu hafalan, dengan ulang berjarak
 * (kotak Leitner). Berkas ini hanya logika murni — tanggal dan angka acak
 * selalu disuntikkan, supaya bisa diuji tanpa DOM dan tanpa jam.
 */
import type { Flashcard } from './flashcards-logic'

export type DrillMode = 'recall' | 'retype' | 'cloze' | 'choose' | 'predict' | 'spot' | 'write'

export interface ModeInfo {
  id: DrillMode
  label: string
  /** One-line English description shown under the mode list. */
  hint: string
}

/** Urutan mode = urutan belajar di roadmap: kenali → tangan → urutan → bedakan → perilaku → insting → lepas. */
export const MODES: ModeInfo[] = [
  { id: 'recall', label: 'Flip cards', hint: 'See the syntax, recall what it does, then check.' },
  { id: 'retype', label: 'Retype', hint: 'Read a query, hide it, type it back from memory.' },
  { id: 'cloze', label: 'Fill the blank', hint: 'One keyword is missing from a real query.' },
  { id: 'choose', label: 'Pick the tool', hint: 'Read what is needed, pick the syntax that does it.' },
  { id: 'predict', label: 'Predict the result', hint: 'Guess what PostgreSQL returns before you see it.' },
  { id: 'spot', label: 'Spot the mistake', hint: 'A query runs without error but the answer is wrong. Why?' },
  { id: 'write', label: 'Write from scratch', hint: 'A work request; write the whole query yourself.' },
]

export interface PredictQuestion {
  /** Stable id. */
  id: string
  /** Query whose output the learner predicts. */
  sql: string
  /** Choices; exactly one equals `answer`. */
  options: string[]
  /** Real PostgreSQL output, as one line. */
  answer: string
  /** Why that is the output. */
  why: string
  /** Chapter that explains it. */
  link: { href: string, label: string }
}

export interface WriteTask {
  /** Stable id. */
  id: string
  /** The work request. */
  ask: string
  /** Words the answer must contain (upper case, single-spaced). */
  must: string[]
  /** Reference query. */
  key: string
  /** Real PostgreSQL output of the reference query. */
  result: string
  /** What to watch for in this task. */
  note: string
  /** Chapter that explains it. */
  link: { href: string, label: string }
}

// ── Ulang berjarak ─────────────────────────────────────────────────

export interface ProgressEntry {
  /** Leitner box 1–5. */
  box: number
  /** Next due date, YYYY-MM-DD. */
  due: string
}

export type Progress = Record<string, ProgressEntry>

/** Jarak hari untuk setiap kotak setelah dijawab benar; salah selalu kembali besok. */
export const INTERVALS = [0, 1, 3, 7, 14, 30] as const
export const MAX_BOX = 5

export const progressKey = (mode: DrillMode, id: string) => `${mode}:${id}`

/** Tanggal lokal sebagai YYYY-MM-DD. */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function addDays(day: string, days: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + days))
  return t.toISOString().slice(0, 10)
}

export function grade(entry: ProgressEntry | undefined, correct: boolean, today: string): ProgressEntry {
  if (!correct)
    return { box: 1, due: addDays(today, 1) }
  const box = Math.min(MAX_BOX, (entry?.box ?? 0) + 1)
  return { box, due: addDays(today, INTERVALS[box]) }
}

export interface ModeStats {
  due: number
  fresh: number
  learning: number
  mastered: number
}

export function modeStats(mode: DrillMode, ids: string[], progress: Progress, today: string): ModeStats {
  const s: ModeStats = { due: 0, fresh: 0, learning: 0, mastered: 0 }
  for (const id of ids) {
    const e = progress[progressKey(mode, id)]
    if (!e) { s.fresh++; continue }
    if (e.due <= today)
      s.due++
    if (e.box >= MAX_BOX)
      s.mastered++
    else s.learning++
  }
  return s
}

/** Sesi: yang jatuh tempo lebih dulu (paling lama tertunda di depan), lalu soal baru secara acak. */
export function buildSession(mode: DrillMode, ids: string[], progress: Progress, today: string, size = 10, random: () => number = Math.random): string[] {
  const due = ids
    .filter(id => (progress[progressKey(mode, id)]?.due ?? '9999-12-31') <= today)
    .sort((a, b) => progress[progressKey(mode, a)].due.localeCompare(progress[progressKey(mode, b)].due))
  const fresh = shuffle(ids.filter(id => !progress[progressKey(mode, id)]), random)
  return [...due, ...fresh].slice(0, size)
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Satu jawaban benar ditambah sampai 3 pengecoh dari `pool` yang berbeda teks, diacak. */
export function buildChoices(correct: string, pool: readonly string[], random: () => number = Math.random, count = 4): string[] {
  const others = shuffle([...new Set(pool.filter(p => p !== correct))], random).slice(0, count - 1)
  return shuffle([correct, ...others], random)
}

// ── Bahan per mode ─────────────────────────────────────────────────

/** Contoh yang cukup pendek untuk diketik ulang: ≤ 4 baris, ≤ 140 karakter, tanpa komentar. */
export function retypeable(card: Flashcard): boolean {
  return card.group !== 'traps'
    && !card.example.includes('--')
    && card.example.split('\n').length <= 4
    && card.example.length <= 140
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Frasa yang muncul di banyak kartu; dipakai hanya bila kartu tidak punya frasa yang lebih khas. */
const GENERIC = new Set(['SELECT', 'FROM', 'WHERE', 'ON', 'OVER', 'ORDER BY', 'CREATE INDEX', 'CREATE TABLE', 'ALTER TABLE', 'INSERT INTO', 'VALUES', 'SET', 'UPDATE'])

/**
 * Kata kunci yang dikosongkan untuk mode isi-kosong: frasa huruf besar dari
 * depan kartu yang juga muncul utuh di contohnya — yang khas lebih dulu, lalu
 * yang terpanjang.
 */
/** Kartu yang kata kunci pelajarannya bukan frasa pilihan aturan umum. */
const CLOZE_OVERRIDE: Record<string, string> = {
  'order-by': 'ORDER BY',
  'count': 'COUNT',
  'last-value': 'LAST_VALUE',
  'on': 'ON',
  'buffers': 'BUFFERS',
  'alter-table': 'ALTER TABLE',
  'partial-index': 'WHERE',
}

export function clozeTarget(card: Flashcard): string | null {
  if (card.group === 'traps')
    return null
  const forced = CLOZE_OVERRIDE[card.id]
  if (forced && new RegExp(`(?<![A-Za-z_])${escapeRe(forced).replace(/ /g, '\\s+')}(?![A-Za-z_])`, 'i').test(card.example))
    return forced
  // Frasa huruf besar, ditambah nama khusus huruf kecil bergaris bawah seperti text_pattern_ops.
  const phrases = [
    ...(card.front.match(/[A-Z][A-Z_]+(?: [A-Z][A-Z_]+)*/g) ?? []),
    ...(card.front.match(/\b[a-z]+_[a-z_]+\b/g) ?? []),
  ]
  const found = phrases
    .filter(p => p.length >= 2 && p !== 'AS')
    .filter(p => new RegExp(`(?<![A-Za-z_])${escapeRe(p).replace(/ /g, '\\s+')}(?![A-Za-z_])`, 'i').test(card.example))
    .sort((a, b) => Number(GENERIC.has(a)) - Number(GENERIC.has(b)) || b.length - a.length)
  return found[0] ?? null
}

/** Contoh kartu dengan setiap kemunculan kata kuncinya diganti ____, supaya jawabannya tidak terbaca di baris lain. */
export function maskExample(card: Flashcard, target: string): string {
  const re = new RegExp(`(?<![A-Za-z_])${escapeRe(target).replace(/ /g, '\\s+')}(?![A-Za-z_])`, 'gi')
  return card.example.replace(re, '____')
}

/** Pilih-senjata: kata kunci kartu tidak boleh terbaca dari penjelasan maupun contoh permintaannya. */
export function choosable(card: Flashcard): boolean {
  if (card.group === 'traps')
    return false
  const target = clozeTarget(card) ?? card.front.split(/[ (]/)[0]
  return !new RegExp(`(?<![A-Za-z_])${escapeRe(target).replace(/ /g, '\\s+')}(?![A-Za-z_])`, 'i').test(`${card.what} ${card.when ?? ''}`)
}

/** Pengecoh pilih-senjata: kartu sekeluarga (fungsi) atau sekelompok. */
export function choosePool(card: Flashcard, cards: readonly Flashcard[]): string[] {
  const near = cards.filter(c => c.id !== card.id && c.group === card.group && (!card.family || c.family === card.family))
  const pool = near.length >= 3 ? near : cards.filter(c => c.id !== card.id && c.group === card.group)
  return pool.map(c => c.front)
}

// ── Memeriksa jawaban ──────────────────────────────────────────────

/**
 * Bentuk baku untuk membandingkan SQL ketikan: spasi beruntun jadi satu, tanpa
 * spasi di dalam tanda kurung, huruf besar kecuali isi string '…', titik koma
 * akhir opsional.
 */
export function normalizeSql(sql: string): string {
  const parts = sql.trim().replace(/;\s*$/, '').split(/('(?:[^']|'')*')/)
  return parts
    .map((p, i) => i % 2 === 1 ? p : p.replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').toUpperCase())
    .join('')
    .trim()
}

export interface RetypeCheck {
  ok: boolean
  /** Index in the normalised expected text where the first difference starts (-1 when equal). */
  at: number
  expected: string
  typed: string
}

export function checkRetype(expected: string, typed: string): RetypeCheck {
  const e = normalizeSql(expected)
  const t = normalizeSql(typed)
  if (e === t)
    return { ok: true, at: -1, expected: e, typed: t }
  let i = 0
  while (i < e.length && i < t.length && e[i] === t[i]) i++
  return { ok: false, at: i, expected: e, typed: t }
}

export function checkCloze(target: string, typed: string): boolean {
  return typed.trim().replace(/\s+/g, ' ').toUpperCase() === target.toUpperCase()
}

/** Kata kunci wajib yang ada/tidak ada di jawaban tulis-dari-nol. */
export function checkMustWords(must: readonly string[], typed: string): { word: string, found: boolean }[] {
  const t = normalizeSql(typed)
  return must.map(word => ({ word, found: t.includes(normalizeSql(word)) }))
}
