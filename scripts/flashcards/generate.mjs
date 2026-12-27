// Menyusun kartu hafalan Learn SQL (/learn/sql/flashcards) dan soal SQL Drill
// (/learn/sql/drill) dari sumber di folder ini.
//
// Setiap contoh kartu DIJALANKAN di PostgreSQL, dan keluarannya ditulis apa
// adanya ke docs/.vitepress/theme/learn-sql/flashcards.ts — hasil di kartu
// bukan ketikan tangan. Setiap contoh berjalan di salinan database baru, jadi
// contoh yang mengubah data tidak memengaruhi kartu lain.
//
// Data latihannya dibangun dari script setup di halaman Learn SQL itu sendiri
// (Section 1, 4, 5, 6, 8, 9), supaya kartu dan halaman memakai data yang sama.
//
// Kebutuhan (tidak berjalan di CI; dijalankan saat kartu diubah):
//   1. PostgreSQL 16 lokal; koneksi lewat variabel PGHOST, PGPORT, PGUSER, PGPASSWORD.
//      Pengguna butuh izin CREATE DATABASE.
//   2. Paket pg, sementara saja agar lockfile tidak berubah: npm i --no-save pg
//   3. npm run docs:build sudah dijalankan (jangkar judul dibaca dari dist).
//
// Jalankan: node scripts/flashcards/generate.mjs
// Lalu: npx vitest run docs/.vitepress/theme/learn-sql

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import CLAUSES from './cards-clauses-joins-operators.mjs'
import DML from './cards-dml-ddl-indexes.mjs'
import FUNCTIONS from './cards-functions-window.mjs'
import TRAPS from './cards-traps.mjs'
import PREDICT from './drill-predict.mjs'
import WRITE from './drill-write.mjs'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../..')
const PAGES = path.join(ROOT, 'docs/learn/sql')
const DIST = path.join(ROOT, 'docs/.vitepress/dist/learn/sql')
const OUT = path.join(ROOT, 'docs/.vitepress/theme/learn-sql/flashcards.ts')
const DRILL_OUT = path.join(ROOT, 'docs/.vitepress/theme/learn-sql/drill.ts')

let pg
try {
  pg = (await import('pg')).default
}
catch {
  console.error('Package "pg" is missing. Install it without touching the lockfile: npm i --no-save pg')
  process.exit(1)
}
// Semua nilai sebagai teks, persis seperti yang dicetak PostgreSQL.
for (const oid of [16, 20, 21, 23, 700, 701, 1082, 1083, 1114, 1184, 1186, 1700])
  pg.types.setTypeParser(oid, v => v)

const cards = [...CLAUSES, ...FUNCTIONS, ...DML, ...TRAPS]

// ── Markdown dan SQL ────────────────────────────────────────────────
function sqlBlocks(page) {
  const lines = fs.readFileSync(path.join(PAGES, `${page}.md`), 'utf8').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  for (let i = 0; i < lines.length; i++) {
    if (!/^```sql\s*$/.test(lines[i]))
      continue
    let j = i + 1
    while (j < lines.length && !/^```\s*$/.test(lines[j])) j++
    blocks.push(lines.slice(i + 1, j).join('\n'))
    i = j
  }
  return blocks
}

/** Memecah teks SQL per pernyataan; paham petik, komentar, dan $$ … $$. */
function splitSql(sql) {
  const out = []
  let cur = ''
  for (let i = 0; i < sql.length;) {
    const c = sql[i]
    const d = sql[i + 1]
    const take = (end) => { cur += sql.slice(i, end); i = end }
    if (c === '-' && d === '-') { const e = sql.indexOf('\n', i); take(e < 0 ? sql.length : e); continue }
    if (c === '/' && d === '*') { const e = sql.indexOf('*/', i + 2); take(e < 0 ? sql.length : e + 2); continue }
    if (c === '\'') {
      let j = i + 1
      while (j < sql.length) {
        if (sql[j] === '\'' && sql[j + 1] === '\'') { j += 2; continue }
        if (sql[j] === '\'')
          break
        j++
      }
      take(j + 1)
      continue
    }
    if (c === '"') { const e = sql.indexOf('"', i + 1); take(e < 0 ? sql.length : e + 1); continue }
    if (c === '$') {
      const tag = sql.slice(i).match(/^\$[A-Z_]*\$/i)?.[0]
      if (tag) { const e = sql.indexOf(tag, i + tag.length); take(e < 0 ? sql.length : e + tag.length); continue }
    }
    if (c === ';') { out.push(cur + ';'); cur = ''; i++; continue }
    cur += c
    i++
  }
  if (cur.trim())
    out.push(cur)
  const code = s => s.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/;\s*$/, '').trim()
  return out.map(s => s.trim()).filter(s => code(s) !== '')
}

// ── PostgreSQL ──────────────────────────────────────────────────────
async function admin(sql) {
  const c = new pg.Client({ database: 'postgres' })
  await c.connect()
  try { return await c.query(sql) }
  finally { await c.end() }
}

async function run(database, code) {
  const c = new pg.Client({ database })
  await c.connect()
  await c.query('SET statement_timeout = \'60s\'')
  const results = []
  for (const s of splitSql(code)) {
    try {
      const r = await c.query({ text: s, rowMode: 'array' })
      for (const x of Array.isArray(r) ? r : [r])
        results.push({ command: x.command, rowCount: x.rowCount, fields: (x.fields ?? []).map(f => f.name), rows: x.rows ?? [] })
    }
    catch (e) {
      results.push({ error: e.message })
    }
  }
  await c.end()
  return results
}

async function fresh(name, template) {
  await admin(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`)
  await admin(`CREATE DATABASE ${name}${template ? ` TEMPLATE ${template}` : ''}`)
}

async function setup(database, page, pattern) {
  for (const block of sqlBlocks(page).filter(b => pattern.test(b))) {
    const failed = (await run(database, block)).find(r => r.error)
    if (failed)
      throw new Error(`setup ${page}: ${failed.error}`)
  }
}

/** flashcards_base: data seri + tabel latihan Section 8; flashcards_k9: + data Section 9. */
async function buildTemplates() {
  await fresh('flashcards_base')
  await setup('flashcards_base', 'select', /CREATE TABLE departments/)
  await setup('flashcards_base', 'join', /CREATE TABLE orders/)
  await setup('flashcards_base', 'subquery-cte', /CREATE TABLE org\b/)
  await setup('flashcards_base', 'case-functions', /CREATE TABLE contacts/)
  await setup('flashcards_base', 'modifying-data', /CREATE TABLE emp_latihan/)
  await fresh('flashcards_k9', 'flashcards_base')
  await setup('flashcards_k9', 'indexes-explain', /CREATE TABLE (transaksi_besar|customers)/)
  // ANALYZE biasa memakai sampel acak 30.000 baris, sehingga perkiraan lebar
  // baris (width) bisa bergeser antar-jalan. Target 10.000 → sampel 3.000.000
  // baris, melebihi isi tabel: seluruh baris dibaca, hasilnya selalu sama.
  const stats = await run('flashcards_k9', 'SET default_statistics_target = 10000; ANALYZE transaksi_besar; ANALYZE customers;')
  if (stats.some(r => r.error))
    throw new Error('ANALYZE failed')
}

// ── Format keluaran, seperti psql ───────────────────────────────────
const ROW_TAGS = new Set(['INSERT', 'UPDATE', 'DELETE', 'MERGE', 'TRUNCATE'])
const TX_TAGS = new Set(['BEGIN', 'COMMIT', 'ROLLBACK', 'SAVEPOINT'])

function table({ fields, rows }) {
  const cells = rows.map(r => r.map(v => v === null ? 'NULL' : Array.isArray(v) ? `{${v.join(',')}}` : String(v)))
  if (fields.length === 1 && fields[0] === 'QUERY PLAN') {
    return cells.map(r => r[0]
      .replace(/actual time=[\d.]+\.\.[\d.]+/g, 'actual time=…')
      .replace(/(Planning|Execution) Time: [\d.]+ ms/, '$1 Time: … ms')).join('\n')
      // Buffers milik planner (pencarian katalog) berubah antar-jalan; bukan bagian pelajarannya.
      .replace(/\nPlanning:\n {2}Buffers: [^\n]*/g, '')
  }
  const width = fields.map((h, i) => Math.max(h.length, ...cells.map(r => r[i].length)))
  const line = r => r.map((c, i) => c.padEnd(width[i])).join(' | ').trimEnd()
  const out = [line(fields), width.map(n => '-'.repeat(n)).join('-+-'), ...cells.slice(0, 8).map(line)]
  if (cells.length > 8)
    out.push(`… (${cells.length} baris)`)
  if (cells.length === 0)
    out.push('(0 baris)')
  return out.join('\n')
}

function format(results, card) {
  const showTx = card.g === 'dml' || card.g === 'traps' || card.id === 'concurrently'
  const parts = []
  for (const r of results) {
    if (r.error)
      parts.push(`ERROR: ${r.error}`)
    else if (r.fields.length)
      parts.push(table(r))
    else if (ROW_TAGS.has(r.command))
      parts.push(r.command === 'INSERT' ? `INSERT 0 ${r.rowCount}` : r.command === 'TRUNCATE' ? 'TRUNCATE TABLE' : `${r.command} ${r.rowCount}`)
    else if (showTx && TX_TAGS.has(r.command))
      parts.push(r.command)
  }
  return parts.join('\n\n')
}

// ── Jangkar judul dari hasil build ──────────────────────────────────
const anchorCache = {}
function resolveLink([page, prefix]) {
  if (!anchorCache[page]) {
    const html = fs.readFileSync(path.join(DIST, `${page}.html`), 'utf8')
    anchorCache[page] = [...html.matchAll(/<h([23]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)].map(m => [
      m[2],
      m[3].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, '\'').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/​/g, '').trim(),
    ])
  }
  const hit = anchorCache[page].find(([, t]) => t === prefix || t.startsWith(`${prefix} `) || t.startsWith(`${prefix}:`))
  if (!hit)
    throw new Error(`No heading "${prefix}" in ${page}.html`)
  return { href: `/learn/sql/${page}#${hit[0]}`, label: hit[1] }
}

// ── Susun ───────────────────────────────────────────────────────────
await buildTemplates()
const out = []
for (const card of cards) {
  const template = card.db === 'k9' ? 'flashcards_k9' : 'flashcards_base'
  await fresh('flashcards_tmp', template)
  const item = {
    id: card.id,
    group: card.g,
    family: card.fam,
    front: card.f,
    what: card.what,
    when: card.when,
    trap: card.trap,
    example: card.ex,
    result: format(await run('flashcards_tmp', card.ex), card),
    link: resolveLink(card.link),
  }
  if (card.fix) {
    await fresh('flashcards_tmp', template)
    const fixed = await run('flashcards_tmp', card.fix)
    const failed = fixed.find(r => r.error)
    if (failed)
      throw new Error(`${card.id}: the fix fails: ${failed.error}`)
    item.fix = card.fix
    item.fixResult = format(fixed, card)
  }
  out.push(Object.fromEntries(Object.entries(item).filter(([, v]) => v !== undefined)))
}
// ── Drill: tebak hasil dan tulis dari nol ──────────────────────────
/** Keluaran satu kolom sebagai satu teks: nilai digabung ", ", galat "ERROR". */
function answerOf(results) {
  const last = [...results].reverse().find(r => r.error || r.fields?.length)
  if (!last || last.error)
    return 'ERROR'
  if (last.rows.length === 0)
    return '(0 baris)'
  return last.rows.map(r => r[0] === null ? 'NULL' : String(r[0])).join(', ')
}
const predict = []
for (const q of PREDICT) {
  await fresh('flashcards_tmp', 'flashcards_base')
  const answer = answerOf(await run('flashcards_tmp', q.sql))
  const hits = q.options.filter(o => o === answer)
  if (hits.length !== 1)
    throw new Error(`predict ${q.id}: PostgreSQL returned "${answer}", which matches ${hits.length} options (${q.options.join(' / ')})`)
  predict.push({ id: q.id, sql: q.sql, options: q.options, answer, why: q.why, link: resolveLink(q.link) })
}
const write = []
for (const t of WRITE) {
  await fresh('flashcards_tmp', 'flashcards_base')
  const results = await run('flashcards_tmp', t.key)
  const failed = results.find(r => r.error)
  if (failed)
    throw new Error(`write ${t.id}: the key fails: ${failed.error}`)
  for (const word of t.must) {
    if (!t.key.toUpperCase().replace(/\s+/g, ' ').includes(word))
      throw new Error(`write ${t.id}: the key lacks its own required word "${word}"`)
  }
  write.push({ id: t.id, ask: t.ask, must: t.must, key: t.key, result: format(results, { g: 'write' }), note: t.note, link: resolveLink(t.link) })
}

for (const db of ['flashcards_tmp', 'flashcards_k9', 'flashcards_base'])
  await admin(`DROP DATABASE IF EXISTS ${db} WITH (FORCE)`)

const header = `// Berkas ini dihasilkan oleh scripts/flashcards/generate.mjs; jangan disunting tangan.
// Setiap \`result\` dan \`fixResult\` adalah keluaran PostgreSQL yang sebenarnya:
// contoh dijalankan di salinan database baru per kartu, berisi data seri Learn SQL
// (Section 1, 4, 5, 6) ditambah tabel latihan Section 8 dan 9.
// Waktu di rencana EXPLAIN ANALYZE diganti "…" karena berbeda di setiap mesin.

import type { Flashcard } from './flashcards-logic'

export const FLASHCARDS: Flashcard[] = `
fs.writeFileSync(OUT, `${header + JSON.stringify(out, null, 2)}\n`)
const drillHeader = `// Berkas ini dihasilkan oleh scripts/flashcards/generate.mjs; jangan disunting tangan.
// \`answer\` (tebak hasil) dan \`result\` (tulis dari nol) adalah keluaran PostgreSQL
// yang sebenarnya, dijalankan di salinan database baru berisi data seri Learn SQL.

import type { PredictQuestion, WriteTask } from './drill-logic'

`
fs.writeFileSync(DRILL_OUT, `${drillHeader}export const DRILL_PREDICT: PredictQuestion[] = ${JSON.stringify(predict, null, 2)}\n\nexport const DRILL_WRITE: WriteTask[] = ${JSON.stringify(write, null, 2)}\n`)
console.log(`${predict.length} predict questions and ${write.length} write tasks written to ${path.relative(ROOT, DRILL_OUT)}`)
const version = (await admin('SHOW server_version')).rows[0].server_version
console.log(`${out.length} cards written to ${path.relative(ROOT, OUT)} (PostgreSQL ${version})`)
