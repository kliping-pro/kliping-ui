import type { Component } from 'vue'
import { BookOpenIcon, BoxIcon, BracesIcon, ChartAreaIcon, DatabaseIcon, LayoutDashboardIcon, LayoutGridIcon, LayoutTemplateIcon, PaletteIcon, ShapesIcon, TypeIcon, UsersIcon } from '@lucide/vue'
import { blocks, charts } from '@/lib/blocks'
import { allTemplates } from '@/lib/templates'
import { allVariants } from '@/lib/variants'
import { hookCounts } from '../hooks'

/**
 * Isi nav utama — satu sumber untuk header desktop dan menu layar sempit.
 *
 * Lima pintu (UI-9, keputusan pemilik 25 Okt 2026; Discover sejak UI-11.1,
 * 28 Okt): Example (lihat hasil jadi), Docs (cara memakai tiap modul), Explore
 * (galeri katalog), Discover (feed `/explore`, satu per satu), Builder (susun
 * sendiri). Docs, Explore, dan Builder membuka panel daftar berikon yang sama
 * gayanya.
 *
 * Dulu isinya ditulis di `themeConfig.nav`. Bentuk nav VitePress tidak punya
 * tempat untuk keterangan dan ikon, dan yang membaca nav itu hanya dua
 * komponen chrome ini, jadi datanya pindah ke sini.
 */
export interface MenuLink {
  title: string
  href: string
  description?: string
  icon?: Component
  count?: number
}

export type MenuEntry =
  | { kind: 'link', title: string, href: string }
  | {
    kind: 'grid'
    title: string
    href: string
    items: MenuLink[]
    /** Tautan "lihat semua" di akhir panel. */
    all?: MenuLink
    /** Tautan tambahan sesudah "lihat semua" (Docs → Directory, Learn SQL). */
    extra?: MenuLink[]
    /** Di menu layar sempit isinya dijajarkan sendiri-sendiri, bukan satu tautan. */
    split?: boolean
    /** Gaya panel: kisi kartu tiga kolom, atau daftar berikon dua kolom. */
    style: 'cards' | 'icons'
    /** Judul pemicu sendiri juga tautan (Explore → feed). */
    clickable?: boolean
  }

/**
 * Isi panel Docs (UI-11.2, keputusan pemilik 28 Okt 2026): halaman
 * dokumentasi tiap modul, dengan gaya yang sama dengan panel Explore. Explore
 * membuka galeri, Docs membuka cara memakainya — pasangan yang sama, pintu beda.
 */
export const DOCS: MenuLink[] = [
  { title: 'Introduction', href: '/introduction', icon: BookOpenIcon, description: 'What Kliping is, how to install it and how the CLI works' },
  { title: 'Components', href: '/components', icon: BoxIcon, description: 'Every component, primitive and helper in the registry' },
  { title: 'Blocks', href: '/blocks/docs', icon: LayoutGridIcon, count: blocks.length, description: 'Usage, sample data and requirements of every block' },
  { title: 'Variants', href: '/variants/docs', icon: ShapesIcon, count: allVariants.length, description: 'How each variation differs and what it needs' },
  { title: 'Templates', href: '/templates/docs', icon: LayoutTemplateIcon, count: allTemplates.length, description: 'Pages, setup and structure of each starter site' },
  { title: 'Hooks', href: '/hooks/introduction', icon: BracesIcon, count: hookCounts.pages, description: 'Parameters, returns and examples of every composable' },
  { title: 'Charts', href: '/charts/docs', icon: ChartAreaIcon, count: charts.length, description: 'Data shape, config and theming of every chart' },
  { title: 'Learn SQL', href: '/learn/sql/', icon: DatabaseIcon, description: 'From your first SELECT to window functions and indexes' },
]

/** Galeri katalog — isi panel Explore, dipakai juga oleh halaman detail block. */
export const GALLERIES: MenuLink[] = [
  { title: 'Blocks', href: '/blocks', icon: LayoutGridIcon, count: blocks.length, description: `${blocks.length} full sections and pages — heroes, pricing, dashboards` },
  { title: 'Variants', href: '/variants', icon: ShapesIcon, count: allVariants.length, description: `${allVariants.length} copy-paste variations of every component` },
  { title: 'Templates', href: '/templates', icon: LayoutTemplateIcon, count: allTemplates.length, description: `${allTemplates.length} complete starter sites to clone and ship` },
  { title: 'Hooks', href: '/hooks', icon: BracesIcon, count: hookCounts.pages, description: `${hookCounts.pages} composables for state, lifecycle and the browser` },
  { title: 'Charts', href: '/charts', icon: ChartAreaIcon, count: charts.length, description: `${charts.length} charts — area, bar, line, pie — wired to your theme` },
]

/** Alat menyusun — isi panel Builder, sekaligus bilah atas halaman Builder. */
export const BUILDERS: MenuLink[] = [
  { title: 'Template Builder', href: '/builder', icon: LayoutTemplateIcon, description: 'Landing pages from blocks, or a dashboard in a ready frame — one command.' },
  { title: 'Block Builder', href: '/builder/block', icon: LayoutDashboardIcon, description: 'Arrange charts, tables and cards on a 12-column grid.' },
  { title: 'Typeset', href: '/typeset', icon: TypeIcon, description: 'Pick fonts and a type scale, then copy the CSS.' },
  { title: 'Color', href: '/colors', icon: PaletteIcon, description: 'Every Tailwind color, and your own theme for every preview.' },
]

export const mainMenu: MenuEntry[] = [
  { kind: 'link', title: 'Example', href: '/examples' },
  {
    kind: 'grid',
    title: 'Docs',
    href: '/introduction',
    style: 'icons',
    items: DOCS,
    extra: [{ title: 'Directory', href: '/directory/', icon: UsersIcon, description: 'Community registries of compatible components and blocks' }],
    split: true,
  },
  {
    kind: 'grid',
    title: 'Explore',
    href: '/blocks',
    style: 'icons',
    items: GALLERIES,
    split: true,
  },
  // Feed satu per satu — dulu baris "Explore all" di panel Explore (UI-11.1).
  { kind: 'link', title: 'Discover', href: '/explore' },
  {
    kind: 'grid',
    title: 'Builder',
    href: '/builder',
    style: 'icons',
    items: BUILDERS,
    split: true,
  },
]

/**
 * Semua tujuan nav sebagai deret datar, untuk menu layar sempit. Panel yang
 * `split` dijajarkan isinya; judul yang bisa diklik (Explore) ikut sebagai
 * tautan sendiri; tautan tambahan (Directory) tidak hilang di HP.
 */
export function flattenMenu(): { text: string, link: string }[] {
  const seen = new Set<string>()
  const out: { text: string, link: string }[] = []
  const add = (text: string, link: string) => {
    if (!seen.has(link)) {
      seen.add(link)
      out.push({ text, link })
    }
  }
  for (const e of mainMenu) {
    if (e.kind === 'grid' && e.split) {
      if (e.clickable)
        add(e.title, e.href)
      e.items.forEach(i => add(i.title, i.href))
    }
    else {
      add(e.title, e.href)
      if (e.kind === 'grid')
        e.extra?.forEach(i => add(i.title, i.href))
    }
  }
  return out
}
