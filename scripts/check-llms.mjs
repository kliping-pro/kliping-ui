// Gerbang akurasi dokumentasi agen (D2, KLIPING-ROADMAP-AUTOMATION.md) atas hasil
// generate-llms.mjs di `docs/public/llms/`:
//
//   1. kontrak — tiap halaman komponen punya bagian PAGE_CONTRACT, urut, lengkap;
//   2. impor — setiap `import … from '@/…'` di blok kode menunjuk berkas item
//      registry yang ada di project pemakai, dan setiap nama yang diimpor memang
//      diekspor berkas itu;
//   3. atribut — setiap atribut/event pada komponen Kliping di template adalah
//      prop/event-nya (vue-component-meta, `api-reference.json`) atau atribut HTML
//      biasa yang diteruskan ke elemennya;
//   4. kompilasi (`--compile`) — semua blok `vue`/`ts` ditulis ke
//      `docs/.vitepress/cache/llms-compile/` dengan impor dipetakan balik ke sumber
//      repo, lalu `vue-tsc` (tsconfig.llms.json). Contoh yang tidak bisa dikompilasi
//      = gagal.
//
// Jalankan: npm run check:llms (menyusun ulang llms lebih dulu; ikut `npm run check`)

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { parse } from '@vue/compiler-sfc'
import ts from 'typescript'
import { PAGE_CONTRACT } from './llms-contract.mjs'
import { sourceOfProjectImport } from './project-imports.mjs'

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const LLMS = path.join(ROOT, 'docs/public/llms')
const COMPILE_DIR = path.join(ROOT, 'docs/.vitepress/cache/llms-compile')
const API = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/.vitepress/cache/api-reference.json'), 'utf-8'))
const compile = process.argv.includes('--compile')

const problems = []
const problem = (where, message) => problems.push(`${where}: ${message}`)

// ── berkas yang diperiksa: halaman komponen + dokumen tulisan tangan ──────────
const pages = []
for (const dir of ['components', 'guides', 'recipes']) {
  for (const f of fs.readdirSync(path.join(LLMS, dir)).filter(f => f.endsWith('.md')).sort())
    pages.push(`${dir}/${f}`)
}
pages.push('rules.md')

// ── 1. kontrak ────────────────────────────────────────────────────────────────
for (const page of pages.filter(p => p.startsWith('components/'))) {
  const text = fs.readFileSync(path.join(LLMS, page), 'utf-8')
  // Judul `## …` di dalam blok kode bukan bagian.
  const headings = text.replace(/^```[\s\S]*?^```$/gm, '').match(/^## .+$/gm)?.map(h => h.slice(3).trim()) ?? []
  if (headings.join('|') !== PAGE_CONTRACT.join('|'))
    problem(page, `sections are [${headings.join(', ')}], the contract is [${PAGE_CONTRACT.join(', ')}]`)
  for (const line of ['- Install: `npx kliping@latest add ', '- Import: `import {']) {
    if (!text.includes(line))
      problem(page, `missing header line "${line}…"`)
  }
}

// ── ekspor sebuah berkas sumber (index.ts dengan `export *` diikuti) ────────────
const exportCache = new Map()
function exportsOf(file) {
  if (exportCache.has(file))
    return exportCache.get(file)
  const names = new Set()
  exportCache.set(file, names)
  if (file.endsWith('.vue')) {
    names.add('default')
    // `<script lang="ts">export …</script>` di samping `<script setup>`.
    const { descriptor } = parse(fs.readFileSync(path.join(ROOT, file), 'utf-8'))
    if (descriptor.script)
      collect(ts.createSourceFile(file, descriptor.script.content, ts.ScriptTarget.Latest, true), file, names)
    return names
  }
  collect(ts.createSourceFile(file, fs.readFileSync(path.join(ROOT, file), 'utf-8'), ts.ScriptTarget.Latest, true), file, names)
  return names
}
function resolveRelative(from, spec) {
  const base = path.posix.join(path.posix.dirname(from), spec)
  return [base, `${base}.ts`, `${base}/index.ts`].find(c => fs.existsSync(path.join(ROOT, c)) && fs.statSync(path.join(ROOT, c)).isFile())
}
function collect(sf, file, names) {
  const exported = node => ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export
  for (const st of sf.statements) {
    if (ts.isExportDeclaration(st)) {
      if (st.exportClause && ts.isNamedExports(st.exportClause))
        st.exportClause.elements.forEach(e => names.add(e.name.text))
      else if (!st.exportClause && st.moduleSpecifier && st.moduleSpecifier.text.startsWith('.')) {
        const target = resolveRelative(file, st.moduleSpecifier.text)
        if (target)
          exportsOf(target).forEach(n => names.add(n))
      }
    }
    else if ((ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st) || ts.isInterfaceDeclaration(st) || ts.isTypeAliasDeclaration(st) || ts.isEnumDeclaration(st)) && exported(st) && st.name) {
      names.add(st.name.text)
    }
    else if (ts.isVariableStatement(st) && exported(st)) {
      st.declarationList.declarations.forEach(d => ts.isIdentifier(d.name) && names.add(d.name.text))
    }
    else if (ts.isExportAssignment(st)) {
      names.add('default')
    }
  }
}

// ── blok kode ─────────────────────────────────────────────────────────────────
const fencesOf = text => [...text.matchAll(/^```([^\n]*)\n([\s\S]*?)^```$/gm)].map(m => ({ lang: m[1].trim().split(/\s/)[0], code: m[2], line: text.slice(0, m.index).split('\n').length }))

// Atribut HTML/Vue yang boleh dipasang di komponen mana pun: diteruskan ke elemen akarnya.
const NATIVE_ATTRS = new Set(['class', 'style', 'id', 'key', 'ref', 'is', 'slot', 'role', 'title', 'tabindex', 'hidden', 'lang', 'dir', 'type', 'name', 'value', 'placeholder', 'disabled', 'readonly', 'required', 'autofocus', 'autocomplete', 'min', 'max', 'step', 'maxlength', 'minlength', 'pattern', 'rows', 'cols', 'for', 'href', 'target', 'rel', 'src', 'alt', 'width', 'height', 'form', 'inputmode', 'accept', 'multiple', 'checked', 'colspan', 'rowspan', 'scope', 'download', 'loading', 'draggable', 'spellcheck', 'contenteditable', 'novalidate', 'action', 'method', 'list', 'size', 'enterkeyhint', 'autocapitalize', 'label', 'datetime', 'open', 'selected', 'wrap', 'headers', 'cite', 'tag'])
const NATIVE_EVENTS = new Set(['click', 'dblclick', 'contextmenu', 'input', 'change', 'submit', 'reset', 'focus', 'blur', 'focusin', 'focusout', 'keydown', 'keyup', 'keypress', 'mousedown', 'mouseup', 'mouseenter', 'mouseleave', 'mousemove', 'mouseover', 'mouseout', 'pointerdown', 'pointerup', 'pointermove', 'pointerenter', 'pointerleave', 'pointercancel', 'touchstart', 'touchend', 'touchmove', 'wheel', 'scroll', 'drag', 'dragstart', 'dragend', 'dragover', 'dragenter', 'dragleave', 'drop', 'paste', 'copy', 'cut', 'load', 'error', 'animationend', 'transitionend'])
/** Jarak edit Levenshtein. */
function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]
}
const camel = s => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())

// Akar template komponen: elemen HTML (atribut tak dikenal jatuh ke DOM = salah)
// atau komponen lain (atributnya bisa jadi prop komponen itu — tidak bisa dipastikan).
const REGISTRY = JSON.parse(fs.readFileSync(path.join(ROOT, 'registry.json'), 'utf-8')).items
const NOT_NATIVE = new Set(['component', 'slot', 'template', 'transition', 'transition-group', 'teleport', 'keep-alive'])
function nativeRoot(item, name) {
  const file = REGISTRY.find(i => i.name === item)?.files.find(f => path.basename(f.path) === `${name}.vue`)?.path
  if (!file)
    return false
  const ast = parse(fs.readFileSync(path.join(ROOT, file), 'utf-8')).descriptor.template?.ast
  const roots = (ast?.children ?? []).filter(n => n.type === 1)
  return roots.length === 1 && roots[0].tagType === 0 && !NOT_NATIVE.has(roots[0].tag)
}

/** Komponen Kliping per nama tag → { props, events } dari meta, untuk impor sebuah blok kode. */
function metaFor(imports) {
  const byTag = new Map()
  for (const { names, item } of imports) {
    const metas = API[item]
    if (!metas)
      continue
    for (const { local, imported } of names) {
      const m = metas.find(c => c.name === imported)
      if (m)
        byTag.set(local, { props: new Set(m.props.map(p => p.name)), events: new Set((m.events ?? []).map(e => e.name)), name: `${item}/${imported}`, nativeRoot: nativeRoot(item, imported) })
    }
  }
  return byTag
}

function checkTemplate(where, ast, byTag) {
  const walk = (node) => {
    if (node.type === 1 && byTag.has(node.tag)) {
      const meta = byTag.get(node.tag)
      for (const p of node.props) {
        let kind
        let name
        if (p.type === 6) {
          kind = 'attr'
          name = p.name
        }
        else if (p.type === 7 && p.name === 'bind' && p.arg?.isStatic) {
          kind = 'attr'
          name = p.arg.content
        }
        else if (p.type === 7 && p.name === 'on' && p.arg?.isStatic) {
          kind = 'event'
          name = p.arg.content
        }
        else if (p.type === 7 && p.name === 'model') {
          kind = 'model'
          name = p.arg?.isStatic ? p.arg.content : 'modelValue'
        }
        else {
          continue
        }
        const c = camel(name)
        if (/^(?:aria|data)-/.test(name))
          continue
        if (kind === 'attr' && (meta.props.has(c) || NATIVE_ATTRS.has(name.toLowerCase())))
          continue
        if (kind === 'event' && (meta.events.has(name) || meta.events.has(c) || NATIVE_EVENTS.has(name.toLowerCase()) || [...meta.events].some(e => camel(e) === c)))
          continue
        if (kind === 'model' && meta.props.has(camel(name)))
          continue
        // Mirip nama prop — beda huruf besar/tanda hubung (`defaultvalue`) atau salah ketik
        // kecil (`varient`) — = salah, apa pun akarnya.
        const nearMiss = [...meta.props].find(prop => prop.toLowerCase() === c.toLowerCase())
          ?? (c.length > 3 ? [...meta.props].find(prop => prop.length > 3 && distance(prop.toLowerCase(), c.toLowerCase()) <= 2) : undefined)
        if (nearMiss) {
          problem(where, `<${node.tag}> has ${name} — did you mean the prop ${nearMiss.replace(/[A-Z]/g, ch => `-${ch.toLowerCase()}`)}?`)
          continue
        }
        // Akar komponen lain: atribut/event bisa jadi milik komponen itu (fallthrough).
        if (!meta.nativeRoot)
          continue
        problem(where, `<${node.tag}> has ${kind === 'event' ? `@${name}` : kind === 'model' ? `v-model:${name}` : name}, which is not a ${kind === 'event' ? 'event' : 'prop'} of ${meta.name} (nor a native attribute of its root element)`)
      }
    }
    ;(node.children ?? []).forEach(walk)
    if (node.branches)
      node.branches.forEach(walk)
  }
  walk(ast)
}

/** Impor `@/…` sebuah kode: diperiksa, dan dikembalikan untuk pemeriksaan atribut. */
function checkImports(where, code) {
  const sf = ts.createSourceFile('x.ts', code, ts.ScriptTarget.Latest, true)
  const result = []
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteral(st.moduleSpecifier))
      continue
    const spec = st.moduleSpecifier.text
    if (!spec.startsWith('@/'))
      continue
    const source = spec === '@/lib/utils' ? { file: 'src/lib/utils.ts', item: 'utils' } : sourceOfProjectImport(spec)
    if (!source) {
      problem(where, `imports "${spec}", which no Kliping item installs`)
      continue
    }
    const exported = exportsOf(source.file)
    const names = []
    const clause = st.importClause
    if (clause?.name) {
      if (!exported.has('default'))
        problem(where, `default import from "${spec}", which has no default export`)
      names.push({ local: clause.name.text, imported: 'default' })
    }
    if (clause?.namedBindings && ts.isNamedImports(clause.namedBindings)) {
      for (const el of clause.namedBindings.elements) {
        const imported = (el.propertyName ?? el.name).text
        if (!exported.has(imported))
          problem(where, `imports { ${imported} } from "${spec}", which does not export it`)
        names.push({ local: el.name.text, imported })
      }
    }
    result.push({ names, item: source.item })
  }
  return result
}

// ── 2–3. impor dan atribut; kumpulkan blok untuk kompilasi ───────────────────
let blocks = 0
const skippedExternal = []
const toCompile = []
for (const page of pages) {
  const text = fs.readFileSync(path.join(LLMS, page), 'utf-8')
  for (const f of fencesOf(text)) {
    if (!['vue', 'vue-html', 'ts', 'typescript'].includes(f.lang))
      continue
    blocks++
    const where = `llms/${page}:${f.line}`
    // Anatomy: fragmen template — setiap tag berhuruf besar harus bagian yang diekspor item ini.
    if (f.lang === 'vue-html') {
      const item = page.match(/^components\/(.+)\.md$/)?.[1]
      const source = item && sourceOfProjectImport(`@/components/ui/${item}`)
      const parts = source ? exportsOf(source.file) : new Set()
      const ast = parse(`<template>${f.code}</template>`).descriptor.template?.ast
      const walk = (node) => {
        if (node.type === 1 && /^[A-Z]/.test(node.tag) && !parts.has(node.tag))
          problem(where, `anatomy uses <${node.tag}>, which ${item} does not export`)
        ;(node.children ?? []).forEach(walk)
      }
      if (ast)
        walk(ast)
      continue
    }
    if (f.lang === 'vue') {
      const { descriptor, errors } = parse(f.code)
      if (errors.length) {
        problem(where, `does not parse as a Vue SFC: ${errors[0].message ?? errors[0]}`)
        continue
      }
      const script = [descriptor.script?.content, descriptor.scriptSetup?.content].filter(Boolean).join('\n')
      const imports = checkImports(where, script)
      if (descriptor.template?.ast)
        checkTemplate(where, descriptor.template.ast, metaFor(imports))
    }
    else {
      checkImports(where, f.code)
    }
    toCompile.push({ where, lang: f.lang, code: f.code })
  }
}

// ── 4. kompilasi ──────────────────────────────────────────────────────────────
if (compile) {
  fs.rmSync(COMPILE_DIR, { recursive: true, force: true })
  fs.mkdirSync(COMPILE_DIR, { recursive: true })
  const index = []
  // Blok yang mengimpor paket npm yang tidak terpasang di repo ini (mis. SDK AI untuk
  // `ai-chat`, kode server Nuxt) tidak bisa dikompilasi di sini: dilewati dan disebut.
  const installed = (spec) => {
    const pkg = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0]
    return fs.existsSync(path.join(ROOT, 'node_modules', pkg, 'package.json'))
  }
  const external = b => [...b.code.matchAll(/(?:from\s+|import\s+)'([^'.@][^']*|@(?!\/)[^']+)'/g)].map(m => m[1]).filter(spec => !installed(spec))
  for (const b of toCompile.filter(b => external(b).length))
    skippedExternal.push(`${b.where} (${[...new Set(external(b))].join(', ')})`)
  toCompile.filter(b => !external(b).length).forEach((b, i) => {
    // Impor jalur project → jalur repo, supaya diperiksa terhadap sumber yang terbit.
    const code = b.code.replace(/(from\s+|import\s+)'(@\/[^']+)'/g, (m, kw, spec) => {
      const src = spec === '@/lib/utils' ? 'src/lib/utils.ts' : sourceOfProjectImport(spec)?.file
      return src ? `${kw}'@/${src.slice(4).replace(/\.ts$/, '').replace(/\/index$/, '')}'` : m
    })
    const file = `block-${String(i).padStart(4, '0')}.${b.lang === 'vue' ? 'vue' : 'ts'}`
    fs.writeFileSync(path.join(COMPILE_DIR, file), b.lang === 'vue' ? code : `export {}\n${code}`)
    index.push([file, b.where])
  })
  const where = new Map(index)
  try {
    // Lewat `node` langsung, bukan `npx` — di Windows `npx` adalah `npx.cmd` dan execFile gagal.
    // Atap heap 4 GB: bawaan Node (± 2 GB) habis di CI (26 Okt 2026).
    const vueTsc = createRequire(import.meta.url).resolve('vue-tsc/bin/vue-tsc.js')
    execFileSync(process.execPath, ['--max-old-space-size=4096', vueTsc, '--noEmit', '-p', 'tsconfig.llms.json'], { cwd: ROOT, stdio: 'pipe', encoding: 'utf-8', maxBuffer: 64 * 1024 * 1024 })
  }
  catch (e) {
    const out = `${e.stdout ?? ''}${e.stderr ?? ''}`
    const seen = new Set()
    for (const m of out.matchAll(/llms-compile[\\/](block-\d+\.(?:vue|ts))\((\d+),\d+\): error (TS\d+: [^\n]+)/g)) {
      const key = `${m[1]} ${m[3]}`
      if (seen.has(key))
        continue
      seen.add(key)
      problem(`${where.get(m[1])} (+${m[2]})`, `does not compile — ${m[3]}`)
    }
    if (!seen.size)
      problem('vue-tsc', out.trim().split('\n').slice(0, 20).join('\n'))
  }
}

if (problems.length) {
  console.error(`✖ ${problems.length} problem(s) in the agent docs (docs/public/llms):\n`)
  for (const p of problems)
    console.error(`  - ${p}`)
  process.exit(1)
}
console.log(`✔ llms: ${pages.length} pages, ${blocks} code blocks — contract, imports and component attributes${compile ? ', and every block compiles' : ''}`)
if (skippedExternal.length) {
  console.log(`  not compiled — they need npm packages this repo does not install (${skippedExternal.length}):`)
  skippedExternal.forEach(w => console.log(`    ${w}`))
}
