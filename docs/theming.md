---
title: Theming
description: Memakai CSS variable dan token tema.
---

::: tip 
Ingin merancang tema secara visual? Buka halaman Buat untuk melihat pratinjau
warna, radius, font, dan ikon, lalu hasilkan preset untuk project Anda.
:::

Kami memakai — dan menyarankan — CSS variable untuk theming.

Pendekatan ini memberi Anda token tema yang bermakna seperti `background`, `foreground`, dan
`primary`, yang sudah dipakai komponen secara bawaan. Cukup timpa token tersebut di CSS Anda
untuk mengubah tampilan aplikasi, tanpa perlu menulis ulang class di setiap komponen.

```vue
<div class="bg-background text-foreground" />
```

Untuk memakai CSS variable, isi `tailwind.cssVariables` dengan `true` di file `components.json` Anda. Ini nilai bawaannya.

```json:line-numbers{8} [components.json]
{
  "style": "default",
  "typescript": true,
  "tailwind": {
    "config": "",
    "css": "assets/css/tailwind.css",
    "baseColor": "paper",
    "cssVariables": true
  }
}
```

Tailwind menerjemahkan token-token ini menjadi utility seperti `bg-background`, `text-foreground`, `border-border`, dan `ring-ring`.

Mode gelap bekerja dengan menimpa token yang sama di dalam selector `.dark`. Lihat [dokumentasi mode gelap](/dark-mode) untuk memasang theme provider dan mengatur class `.dark`.

## Konvensi Token

Kami memakai pasangan background dan foreground yang bermakna. Token dasarnya mengatur warna permukaan, sedangkan token `-foreground` mengatur warna teks dan ikon yang berada di atas permukaan tersebut.

::: tip 
Akhiran `background` sengaja tidak ditulis pada token permukaan. Contohnya, `primary` berpasangan dengan `primary-foreground`.
:::

Misalkan Anda punya CSS variable berikut:

```css
--primary: #161615;
--primary-foreground: #ffffff;
```

Maka warna `background` komponen di bawah ini adalah `var(--primary)`, dan warna `foreground`-nya `var(--primary-foreground)`.

```vue
<div class="bg-primary text-primary-foreground">Halo</div>
```

## Daftar Token Tema

Token-token ini tinggal di file CSS Anda, di dalam `:root` dan `.dark`.

| Token                                            | Mengatur apa                                           | Dipakai oleh                                                                 |
| ------------------------------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `background` / `foreground`                      | Background dan warna teks bawaan aplikasi.             | Kerangka halaman, section halaman, dan teks bawaan.                          |
| `card` / `card-foreground`                       | Permukaan yang terangkat dan isi di dalamnya.          | `Card`, panel dashboard, panel pengaturan.                                   |
| `popover` / `popover-foreground`                 | Permukaan mengambang dan isi di dalamnya.              | `Popover`, `DropdownMenu`, `ContextMenu`, dan overlay lainnya.               |
| `primary` / `primary-foreground`                 | Aksi utama dan permukaan bernuansa brand.              | `Button` bawaan, state terpilih, badge, dan aksen aktif.                     |
| `secondary` / `secondary-foreground`             | Aksi pendukung dan permukaan penunjang.                | Tombol sekunder, badge sekunder, dan UI penunjang.                           |
| `muted` / `muted-foreground`                     | Permukaan lembut dan konten yang tidak ditonjolkan.    | Deskripsi, placeholder, empty state, teks bantuan, dan permukaan redup.      |
| `accent` / `accent-foreground`                   | Permukaan saat hover, focus, dan aktif.                | Tombol ghost, sorotan menu, baris yang di-hover, dan item terpilih.          |
| `destructive`                                    | Aksi merusak dan penekanan error.                      | Tombol hapus, state tidak valid, dan item menu yang merusak.                 |
| `destructive-foreground`                         | Teks di atas `destructive`. Token Kliping, ikut terpasang bersama item yang memakainya. | Tombol hapus dan badge bahaya.                                               |
| `success` / `success-foreground`                 | Berhasil, selesai, atau naik. Token Kliping, ikut terpasang bersama item yang memakainya. | Pesan berhasil, status aktif, dan angka yang naik.                           |
| `info` / `info-foreground`                       | Keterangan atau proses yang berjalan. Token Kliping, ikut terpasang bersama item yang memakainya. | Pemberitahuan dan status dalam proses.                                       |
| `warning` / `warning-foreground`                 | Peringatan: mendekati batas, perlu perhatian. Token Kliping, ikut terpasang bersama item yang memakainya. | Meter pemakaian 80%+, pemberitahuan, dan status menunggu.                    |
| `border`                                         | Border dan pemisah bawaan.                             | Card, menu, tabel, separator, dan pembatas layout.                           |
| `input`                                          | Border dan permukaan kontrol form.                     | `Input`, `Textarea`, `Select`, dan kontrol bergaya outline.                  |
| `ring`                                           | Cincin focus dan outline.                              | Tombol, input, checkbox, menu, dan kontrol lain yang bisa di-focus.          |
| `chart-1` ... `chart-5`                          | Palet warna bawaan untuk chart.                        | Chart dan block dashboard yang memuat chart.                                 |
| `sidebar` / `sidebar-foreground`                 | Permukaan dasar sidebar dan teks bawaannya.            | Container `Sidebar` dan isi bawaannya.                                       |
| `sidebar-primary` / `sidebar-primary-foreground` | Aksi utama di dalam sidebar.                           | Item aktif, kotak ikon, badge, dan CTA sidebar.                              |
| `sidebar-accent` / `sidebar-accent-foreground`   | State hover dan terpilih di dalam sidebar.             | Hover menu sidebar, item yang terbuka, dan baris interaktif.                 |
| `sidebar-border`                                 | Border dan pemisah khusus sidebar.                     | Header sidebar, grup, dan pembatas internal.                                 |
| `sidebar-ring`                                   | Cincin focus khusus sidebar.                           | Kontrol yang sedang di-focus di dalam sidebar.                               |
| `radius`                                         | Skala radius sudut dasar.                              | Card, input, tombol, popover, dan token `radius-*` turunannya.               |

::: tip 
Token untuk chart dibahas lebih detail di [dokumentasi tema Chart](/components/chart#theming).
:::

## Skala Radius

`--radius` adalah token radius dasar untuk tema Anda.

Dari satu nilai itu kami turunkan skala radius kecil, supaya semua komponen memakai ukuran sudut yang konsisten tapi tetap bersumber dari satu tempat.

```css:line-numbers [assets/css/tailwind.css]
@theme inline {
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}
```

Artinya:

- `radius-lg` adalah nilai dasarnya.
- Radius yang lebih kecil diturunkan dari `--radius`.
- Radius yang lebih besar dinaikkan dari `--radius`.
- Mengubah `--radius` otomatis memperbarui seluruh skala radius.

## Menambah Token Baru

Untuk menambah token baru, deklarasikan di `:root` dan `.dark`, lalu perkenalkan ke Tailwind lewat `@theme inline`.

```css:line-numbers [assets/css/tailwind.css]
:root {
  --brand: oklch(0.84 0.16 84);
  --brand-foreground: oklch(0.28 0.07 46);
}

.dark {
  --brand: oklch(0.41 0.11 46);
  --brand-foreground: oklch(0.99 0.02 95);
}

@theme inline {
  --color-brand: var(--brand);
  --color-brand-foreground: var(--brand-foreground);
}
```

Sekarang Anda bisa memakai `bg-brand` dan `text-brand-foreground` di komponen Anda.

```vue
<div class="bg-brand text-brand-foreground" />
```

## Warna Dasar

`tailwind.baseColor` menentukan nilai token bawaan yang dihasilkan untuk project Anda saat menjalankan `init` atau memakai sebuah preset.

Pilihan warna dasarnya: **Paper** (bawaan project baru: kertas hangat dan tinta hitam, tema kliping.pro), **Neutral**, **Gray**, **Zinc**, **Stone**, dan **Slate**. Project yang sudah punya `components.json` tetap memakai pilihannya sendiri.

## CSS Tema Bawaan

Berikut kerangka lengkap tema `paper` bawaan. Salin ke file CSS global Anda, lalu sesuaikan token-tokennya sesuai kebutuhan.

::: details Lihat kode lengkap

```css:line-numbers [assets/css/tailwind.css]
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
  --radius-sm: calc(var(--radius) - 6px);
  --radius-md: calc(var(--radius) - 4px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --font-sans: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif;
  --text-sm: 0.8125rem;
  --text-sm--line-height: 1.25rem;
}

:root {
  --background: #ffffff;
  --foreground: #161615;
  --card: #ffffff;
  --card-foreground: #161615;
  --popover: #ffffff;
  --popover-foreground: #161615;
  --primary: #161615;
  --primary-foreground: #ffffff;
  --secondary: #ebe8de;
  --secondary-foreground: #161615;
  --muted: #f2f1ea;
  --muted-foreground: #5a5955;
  --accent: #f2f1ea;
  --accent-foreground: #161615;
  --destructive: #c22f2f;
  --border: rgb(31 30 29 / 0.16);
  --input: #85837b;
  --ring: #161615;
  --chart-1: #161615;
  --chart-2: #2f74b8;
  --chart-3: #c98316;
  --chart-4: #8a5bb0;
  --chart-5: #2e8f6a;
  --radius: 0.75rem;
  --sidebar: #f5f4ee;
  --sidebar-foreground: #161615;
  --sidebar-primary: #161615;
  --sidebar-primary-foreground: #ffffff;
  --sidebar-accent: #e9e6dc;
  --sidebar-accent-foreground: #161615;
  --sidebar-border: rgb(31 30 29 / 0.15);
  --sidebar-ring: #161615;
}

.dark {
  --background: #1f1e1c;
  --foreground: #f3f1ea;
  --card: #1f1e1c;
  --card-foreground: #f3f1ea;
  --popover: #262522;
  --popover-foreground: #f3f1ea;
  --primary: #f3f1ea;
  --primary-foreground: #1b1a18;
  --secondary: #36332d;
  --secondary-foreground: #f3f1ea;
  --muted: #2a2926;
  --muted-foreground: #b8b5ab;
  --accent: #322f2a;
  --accent-foreground: #f3f1ea;
  --destructive: #f08080;
  --border: rgb(243 241 234 / 0.14);
  --input: #858278;
  --ring: #f3f1ea;
  --chart-1: #f3f1ea;
  --chart-2: #5b9ad8;
  --chart-3: #c98a2b;
  --chart-4: #a27fd0;
  --chart-5: #3f9e78;
  --sidebar: #151412;
  --sidebar-foreground: #f3f1ea;
  --sidebar-primary: #f3f1ea;
  --sidebar-primary-foreground: #1b1a18;
  --sidebar-accent: #25231f;
  --sidebar-accent-foreground: #f3f1ea;
  --sidebar-border: rgb(243 241 234 / 0.13);
  --sidebar-ring: #f3f1ea;
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }

  body {
    @apply bg-background text-foreground;
  }
}
```

:::

## Tanpa CSS Variable

Kalau Anda tidak ingin memakai CSS variable, CLI bisa menghasilkan komponen dengan utility warna Tailwind langsung di dalam class.

```bash
npx kliping@latest init --no-css-variables
```

Perintah ini mengisi `tailwind.cssVariables` dengan `false` di file `components.json` Anda.

```vue
<div class="bg-zinc-950 text-zinc-50 dark:bg-white dark:text-zinc-950" />
```

::: tip 
Pilihan ini ditentukan saat instalasi. Untuk berpindah di project yang sudah jalan, Anda harus menghapus lalu memasang ulang komponen-komponen Anda.
:::
