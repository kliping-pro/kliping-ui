/**
 * Kartu hafalan Learn SQL: depan = syntax, belakang = apa, kapan, jebakan,
 * contoh, dan hasil nyatanya. Datanya di `flashcards.ts` (dihasilkan dari
 * PostgreSQL); berkas ini hanya logika murni supaya bisa diuji tanpa DOM.
 */

export type FlashcardGroup =
  | 'clauses'
  | 'joins'
  | 'operators'
  | 'functions'
  | 'window'
  | 'dml'
  | 'ddl'
  | 'indexes'
  | 'traps'

export type FunctionFamily = 'aggregate' | 'window' | 'conditional' | 'text' | 'number' | 'date'

export interface Flashcard {
  /** Stable id, unique across all cards. */
  id: string
  /** Group the card belongs to. */
  group: FlashcardGroup
  /** Function family, only for cards in the functions group. */
  family?: FunctionFamily
  /** Card front: the syntax (or, for traps, the mistake). */
  front: string
  /** What it does (traps: why it is wrong). */
  what: string
  /** When to use it. */
  when?: string
  /** The pitfall to watch for. */
  trap?: string
  /** Example SQL that was run on the series data. */
  example: string
  /** Real PostgreSQL output of the example. */
  result: string
  /** Traps only: the corrected SQL. */
  fix?: string
  /** Traps only: real output of the corrected SQL. */
  fixResult?: string
  /** Chapter in the course that explains it. */
  link: { href: string, label: string }
}

export interface GroupInfo {
  id: FlashcardGroup
  label: string
}

/** Urutan dan label kelompok di halaman (label UI berbahasa Inggris). */
export const GROUPS: GroupInfo[] = [
  { id: 'clauses', label: 'Clauses' },
  { id: 'joins', label: 'JOIN' },
  { id: 'operators', label: 'Operators' },
  { id: 'functions', label: 'Functions' },
  { id: 'window', label: 'Window frame' },
  { id: 'dml', label: 'Modifying data' },
  { id: 'ddl', label: 'Table structure' },
  { id: 'indexes', label: 'Indexes' },
  { id: 'traps', label: 'Traps' },
]

export const FAMILY_LABELS: Record<FunctionFamily, string> = {
  aggregate: 'Aggregate',
  window: 'Window',
  conditional: 'NULL & conditional',
  text: 'Text',
  number: 'Number',
  date: 'Date & time',
}

/** Jumlah kartu per kelompok, sesuai inventaris di roadmap Drill. */
export const EXPECTED_COUNTS: Record<FlashcardGroup, number> = {
  clauses: 24,
  joins: 8,
  operators: 17,
  functions: 48,
  window: 6,
  dml: 15,
  ddl: 13,
  indexes: 15,
  traps: 19,
}

export type GroupFilter = FlashcardGroup | 'all' | 'syntax'

/** Kartu yang tampil untuk sebuah saringan; 'syntax' = semua kecuali jebakan. */
export function filterCards(cards: Flashcard[], filter: GroupFilter): Flashcard[] {
  if (filter === 'all')
    return cards
  if (filter === 'syntax')
    return cards.filter(c => c.group !== 'traps')
  return cards.filter(c => c.group === filter)
}

export function countByGroup(cards: Flashcard[]): Record<FlashcardGroup, number> {
  const counts = Object.fromEntries(GROUPS.map(g => [g.id, 0])) as Record<FlashcardGroup, number>
  for (const c of cards)
    counts[c.group]++
  return counts
}

/** Fisher–Yates; `random` bisa diganti supaya uji bisa diulang. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
