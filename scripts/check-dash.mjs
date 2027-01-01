// Menolak tanda pisah panjang (em dash) di teks yang tampil: halaman docs, situs, dan kode registry.
// Keputusan pemilik 31 Des 2026: teksnya terbaca seperti tulisan AI. Komentar kode tidak dihitung.
//
// Jalankan: npm run check:dash

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import process from 'node:process'

const TARGETS = ['docs', 'src', 'scripts/llms-docs', 'scripts/component-sources.json', 'README.md']
const blank = text => text.replace(/[^\n]/g, ' ')

/** Buang komentar; JSDoc satu baris dan JSDoc hook dipertahankan karena tampil di tabel API. */
export function visibleText(content, file) {
  if (file.endsWith('.md'))
    return content
  const apiDocs = /^src\/(?:composables|lib)\//.test(file)
  return content
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/\/\*[\s\S]*?\*\//g, c => c.startsWith('/**') && file.startsWith('src/') && (apiDocs || !c.includes('\n')) ? c : blank(c))
    .replace(/(^|[\s;,{(])\/\/.*$/gm, blank)
}

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...TARGETS], { encoding: 'utf-8' })
  .split('\n')
  .filter(f => /\.(?:md|vue|ts|mts|mjs|js|json|html)$/.test(f) && fs.existsSync(f))

const found = []
for (const file of files) {
  const content = fs.readFileSync(file, 'utf-8')
  if (!content.includes('\u2014'))
    continue
  visibleText(content, file).split('\n').forEach((line, i) => line.includes('\u2014') && found.push(`  ${file}:${i + 1}  ${line.trim().slice(0, 140)}`))
}

if (found.length) {
  console.error(`✘ ${found.length} lines use an em dash. Use a period, comma or colon; write "-" for an empty value.\n${found.slice(0, 40).join('\n')}`)
  process.exit(1)
}
console.log(`✔ No em dash in ${files.length} files.`)
