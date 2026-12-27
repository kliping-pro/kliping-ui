# Kliping

**Komponen Vue siap klip, siap pakai.**

Vite + Vue 3 + TypeScript + Tailwind v4. Tanpa Nuxt, tanpa server, tanpa database.

Kliping berdiri di atas karya sumber terbuka — terutama
[shadcn-vue](https://github.com/unovue/shadcn-vue) (turunan
[shadcn/ui](https://ui.shadcn.com)) — dan menambahkan registry yang lebih luas,
dokumentasi Bahasa Indonesia, CLI dengan `create`, Builder, dan server MCP untuk agen
AI. Asal setiap bagian dicatat di [Asal-usul & kredit](#asal-usul--kredit) dan di
halaman [/credits](https://kliping.pro/credits).

## Pakai di project Anda

```bash
npx kliping@latest init            # siapkan project Vite + Vue yang sudah ada
npx kliping@latest add button      # pasang item dari registry @kliping
npx kliping@latest create my-app hero-01 pricing-01   # project baru, halaman pertama sudah berisi block
```

Panduan lengkap: [kliping.pro/cli](https://kliping.pro/cli).

## Untuk agen AI — server MCP & `llms.txt`

Server MCP ikut di dalam CLI. Gratis, tanpa akun dan tanpa kunci API: berjalan di
komputer Anda dan hanya membaca berkas statis di `https://kliping.pro/r`.

```bash
npx kliping@latest mcp init --client claude    # juga: cursor, vscode, codex, opencode
```

Tool yang tersedia untuk agen: `list_items_in_registries`, `search_items_in_registries`,
`view_items_in_registries`, `get_item_examples_from_registries`,
`get_add_command_for_items`, `get_audit_checklist`, `get_project_registries`.
Contoh permintaan: *"Carikan form login dari registry Kliping lalu pasang"*.

Panduan per editor: [kliping.pro/mcp](https://kliping.pro/mcp). Ringkasan seluruh
registry untuk model AI: [kliping.pro/llms.txt](https://kliping.pro/llms.txt).
Server MCP-nya turunan server MCP CLI shadcn-vue (MIT), dengan registry `@kliping`
tertanam.

## Isinya

Tabel di bawah dihitung dari isi folder yang sesungguhnya oleh
`npm run generate:counts`. Jangan disunting tangan — `npm run check:counts`
membandingkannya dengan isi repo dan berhenti kalau berbeda.

<!-- angka:mulai -->

| | Jumlah |
|---|---|
| Komponen primitif (`src/components/ui/`) | 71 |
| Block siap pakai (`src/blocks/`) | 383 |
| Varian komponen (`src/variants/`) | 312 |
| Template halaman utuh (`src/templates/`) | 4 |
| Komponen berkategori (`src/components/`) | 60 |
| Composable (`src/composables/`) | 37 |
| Grafik (`src/charts/`) | 23 |
| Contoh untuk dokumentasi (`src/demo/`) | 562 |
| Halaman dokumentasi (`docs/`) | 2851 |

<!-- angka:selesai -->

## Menjalankan

```bash
npm install
npm run dev        # aplikasi contoh, http://localhost:5173
npm run docs:dev   # dokumentasi, http://localhost:5173
```

Perintah lain:

```bash
npm run typecheck    # vue-tsc, tanpa emit
npm run build        # typecheck lalu build produksi
npm run preview      # cek hasil build aplikasi
npm run docs:build   # build dokumentasi statis
npm run docs:preview # cek hasil build dokumentasi
```

## Memeriksa

Dua skrip di `scripts/`. Keduanya bekerja pada hasil build, jadi jalankan
`npm run docs:build` dulu.

```bash
npm run check:links          # tautan internal mati dan jangkar yang meleset
npm run test:visual            # buka di chromium: hydration, meluap, galat
npm run test:visual -- --all   # sama, tapi seluruh rute
```

`test:visual` memakai chromium bawaan Playwright. Kalau di mesin Anda binernya
ada di tempat lain, tunjuk lewat `$KLIPING_CHROMIUM`.

## Deploy

Cloudflare Pages, statis sepenuhnya. `wrangler.toml` sudah menyebut folder
keluarannya, jadi tidak perlu diisi lagi:

```bash
npm run docs:build
npx wrangler pages deploy
```

Kalau reponya disambungkan lewat Git, isian di dashboard cuma dua: perintah
build `npm run docs:build` dan versi Node 22 (`.node-version` sudah menyebutnya).

`docs/public/_headers` mengatur cache — aset ber-hash disimpan selamanya, HTML
selalu ditanya ulang. `docs/public/_redirects` mengantar tautan berpola lama
`/docs/*` ke halaman yang benar, karena repo asalnya menaruh dokumentasi di
bawah `/docs` sementara Kliping menaruhnya di akar.

## Struktur

```
src/
├── lib/
│   └── utils.ts          cn()
├── components/
│   └── ui/               66 komponen primitif
│       └── button/
│           ├── Button.vue
│           └── index.ts
├── blocks/               34 block siap pakai
├── charts/               23 grafik
├── demo/                 319 contoh yang dipakai dokumentasi
├── examples/cards/       15 kartu yang menyusun beranda
├── assets/
│   ├── main.css          token tema
│   └── utilities.css     scroll-fade, shimmer, scrollbar, animasi pesan
├── App.vue
└── main.ts

docs/                     156 halaman, Bahasa Indonesia
├── index.md              beranda
├── blocks.md             galeri 34 block
├── blocks/               satu halaman per block, tanpa kerangka docs
└── .vitepress/
    ├── config.ts         sidebar, nav, alias, penyisip kode sumber
    └── theme/            kerangka situs (Layout, SiteHeader, DocsShell, DocsToc)
                          dan komponen isi (ComponentPreview, BlockViewer, Tabs, Steps)

scripts/                  generator registry & halaman, pemeriksa, uji visual
```

Alias `@` menunjuk ke `src/`, didaftarkan di tiga tempat: `vite.config.ts`,
`tsconfig.app.json`, dan `docs/.vitepress/config.ts`. VitePress menjalankan Vite
sendiri dan tidak membaca konfigurasi di root, jadi aliasnya perlu didaftarkan
ulang di sana.

## Cara memakai komponen

```vue
<script setup lang="ts">
import { Button } from '@/components/ui/button'
</script>

<template>
  <Button variant="outline">Klik saya</Button>
</template>
```

## Dokumentasi

Dokumentasinya adalah situsnya sendiri, bukan sub-rute `/docs` seperti di repo
asalnya. Tiap halaman komponen memuat contoh yang benar-benar berjalan: markdown
memanggil `<ComponentPreview name="ButtonDemo" />`, dan pemetaan nama ke komponen
disusun dari isi `src/demo/`, `src/charts/`, serta `src/blocks/*/page.vue`. Tidak
ada daftar impor yang perlu dijaga tetap sinkron; menambah berkas contoh sudah
cukup.

Tiap pratinjau punya tab **Kode**. Sumbernya disisipkan ke markdown saat build
lewat aturan markdown-it di `docs/.vitepress/config.ts`, jadi disorot Shiki
bawaan VitePress dan ikut masuk halaman statis — bukan dimuat ulang di peramban.
Konsekuensinya: kalau berkas contoh diubah saat `docs:dev` berjalan, halamannya
perlu di-refresh manual supaya kodenya ikut baru.

Galeri block di `/blocks` membingkai tiap block dengan iframe ke halamannya
sendiri di `/blocks/<nama>`, yang dirender tanpa kerangka dokumentasi
(`layout: false`). Block adalah tata letak selebar halaman; dirender langsung di
dalam kolom dokumentasi yang sempit, semuanya patah.

HomePage di `/` menyusun ulang halaman muka repo asal: hero, lalu petak kartu
yang isinya komponen yang sungguh berjalan, bukan tangkapan layar.

Pencarian memakai indeks lokal VitePress — dibangun ikut situsnya, tidak
menghubungi layanan luar.

Satu hal yang perlu diketahui kalau menyentuh `src/assets/main.css`: utility
Tailwind sengaja dikeluarkan dari cascade layer. CSS bawaan VitePress tidak
berada di layer mana pun, dan aturan tanpa layer selalu menang atas aturan di
dalam layer berapa pun spesifisitasnya — selama utility ada di layer `utilities`,
reset VitePress untuk `h1`..`h6` menimpanya dan judul beranda keluar seukuran
teks biasa.

## Asal-usul & kredit

Mencantumkan turunan itu bagian dari kualitas, bukan aib. Ringkasnya:

| Bagian | Asal | Lisensi |
|---|---|---|
| Komponen primitif, sebagian block, chart, demo | diangkut dari [shadcn-vue](https://github.com/unovue/shadcn-vue) v2.8.2 (turunan [shadcn/ui](https://ui.shadcn.com)) | MIT |
| CLI `kliping` dan server MCP-nya | fork CLI shadcn-vue — lihat [`packages/cli/LICENSE`](./packages/cli/LICENSE) | MIT |
| Block & varian lain, komponen berperilaku, efek animasi, AI chat, composable, template | Shadcn UI Blocks, Creative Tim, Dice UI, Magic UI, assistant-ui, shadcn-hooks, dan lainnya — tabel lengkap di [/credits](https://kliping.pro/credits) | MIT (template tanpa lisensi ditandai) |
| Gambar contoh (avatar, foto, produk, logo) | dibuat Kliping (SVG, `npm run generate:samples`) | MIT |

Yang dibangun Kliping sendiri di atasnya: dokumentasi Bahasa Indonesia (dengan
Usage, API Reference, Keyboard Interactions, Requirements, dan Changelog per item yang
disusun dari kode), Builder, Typeset, Colors, perintah `kliping create`, registry
`@kliping` yang tertanam di CLI, `llms.txt`, serta pagar mutu (uji, aksesibilitas,
regresi visual, uji lintas OS).

Sejak diangkut, sebagian item sudah diubah — perbaikan bug, aksesibilitas, impor
eksplisit pengganti auto-import Nuxt, dan gambar contoh milik sendiri pengganti host
luar. Setiap perubahan per item dicatat di `src/registry/changes.json` dan tampil di
bagian **Changelog** halaman item; asal langsung setiap item tampil di bagian
**Credits**-nya.

Dokumentasi asal shadcn-vue diterjemahkan ke Bahasa Indonesia dan sintaks Nuxt
Content-nya dikonversi ke VitePress.

## Lisensi

MIT. Lihat [LICENSE](./LICENSE).

Rantai lisensinya: shadcn/ui (MIT) → shadcn-vue (MIT) → Kliping (MIT).
