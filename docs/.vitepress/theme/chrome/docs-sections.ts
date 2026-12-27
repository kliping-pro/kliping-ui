import type { Component } from 'vue'
import {
  BookOpenIcon,
  BracesIcon,
  ChartAreaIcon,
  ComponentIcon,
  DownloadIcon,
  EllipsisIcon,
  FileTextIcon,
  LayoutGridIcon,
  LayoutTemplateIcon,
  MoonIcon,
  PackageIcon,
  ShapesIcon,
  WrenchIcon,
} from '@lucide/vue'
import BlockIcon from '../BlockIcon.vue'
import ChartIcon from '../ChartIcon.vue'
import HooksIcon from '../HooksIcon.vue'
import VariantIcon from '../VariantIcon.vue'
import { normalizePath } from './navigation'

/**
 * Bagian dokumentasi dan ikonnya — dipakai pohon di sidebar desktop dan di panel
 * HP (UI-7.1). Tiap modul Browse punya dokumentasinya sendiri dengan bentuk yang
 * sama dengan Hooks; `categoryIcon` adalah ikon kategori galerinya.
 */
export const SECTIONS = [
  { prefix: '/hooks', title: 'Hooks', icon: BracesIcon, href: '/hooks/introduction', categoryIcon: HooksIcon },
  { prefix: '/blocks/docs', title: 'Blocks', icon: LayoutGridIcon, href: '/blocks/docs', categoryIcon: BlockIcon },
  { prefix: '/variants/docs', title: 'Variants', icon: ShapesIcon, href: '/variants/docs', categoryIcon: VariantIcon },
  { prefix: '/charts/docs', title: 'Charts', icon: ChartAreaIcon, href: '/charts/docs', categoryIcon: ChartIcon },
  { prefix: '/templates/docs', title: 'Templates', icon: LayoutTemplateIcon, href: '/templates/docs', categoryIcon: BlockIcon },
] as const

export type Section = typeof SECTIONS[number]
export type SectionKind = 'hooks' | 'gallery' | 'docs'

export interface SectionHeader {
  title: string
  icon: Component
  href: string
}

export const DOCS_HEADER: SectionHeader = { title: 'Docs', icon: BookOpenIcon, href: '/introduction' }

export const sectionOf = (path: string) => SECTIONS.find(s => normalizePath(path).startsWith(s.prefix))

export function sectionKind(section: Section | undefined): SectionKind {
  return section?.prefix === '/hooks' ? 'hooks' : section ? 'gallery' : 'docs'
}

/** Ikon kelompok Docs; kelompok Hooks memakai ikon kategorinya sendiri. */
const DOCS_ICONS: Record<string, Component> = {
  'Sections': BookOpenIcon,
  'Installation': DownloadIcon,
  'Dark Mode': MoonIcon,
  'Forms': FileTextIcon,
  'Registry': PackageIcon,
  'Utilities': WrenchIcon,
  'More': EllipsisIcon,
  'Components': ComponentIcon,
}

const slug = (text: string) => text.toLowerCase().replace(/\s+/g, '-')

/**
 * Ikon di dalam folder sebuah kelompok. Hooks memakai ikon kategorinya dari
 * namanya; galeri lain dari slug halaman kategorinya; Getting Started sebuah
 * bendera; kelompok dokumentasi umum dari `DOCS_ICONS`.
 */
export function folderIcon(section: Section | undefined, text: string, categoryLink?: string): { icon: Component, name?: string } {
  const kind = sectionKind(section)
  if (kind === 'hooks')
    return { icon: HooksIcon, name: slug(text) }
  if (kind === 'gallery')
    return categoryLink ? { icon: section!.categoryIcon, name: categoryLink.split('/').pop() } : { icon: HooksIcon, name: 'getting-started' }
  return { icon: DOCS_ICONS[text] ?? BookOpenIcon }
}
