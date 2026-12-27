import { normalizePath } from './navigation'

/**
 * Logika murni pohon dokumentasi ala Explorer (UI-7.1) — tanpa Vue, mudah
 * diuji. Kelompok sidebar menjadi folder, halamannya menjadi berkas.
 */

export interface TreeGroupInput {
  text?: string
  /** Halaman kategori kelompok (Hooks dan galeri); folder-nya juga tautan. */
  categoryLink?: string
  items?: { text?: string, link?: string, isNew?: boolean }[]
}

export interface TreeNode {
  /** Kunci unik: `folder:<teks>` atau jalur halaman. */
  key: string
  label: string
  href?: string
  kind: 'folder' | 'file'
  isNew?: boolean
  children?: TreeNode[]
}

export const folderKey = (text: string) => `folder:${text}`

export function buildTree(groups: readonly TreeGroupInput[]): TreeNode[] {
  return groups.filter(g => g.text).map(g => ({
    key: folderKey(g.text!),
    label: g.text!,
    href: g.categoryLink,
    kind: 'folder' as const,
    children: (g.items ?? []).filter(i => i.text && i.link).map(i => ({
      key: normalizePath(i.link!),
      label: i.text!,
      href: i.link!,
      kind: 'file' as const,
      ...(i.isNew ? { isNew: true } : {}),
    })),
  }))
}

/** Folder yang berisi halaman aktif (folder kategori yang aktif juga dihitung). */
export function activeFolder(tree: readonly TreeNode[], path: string): TreeNode | undefined {
  const current = normalizePath(path)
  return tree.find(f => (f.href && normalizePath(f.href) === current) || f.children?.some(c => c.key === current))
}

/**
 * Folder yang terbuka: pilihan pembaca (`open`) bila ada, selain itu hanya folder
 * yang berisi halaman aktif. Saat render server `open` kosong — aturan bawaannya saja.
 */
export function expandedKeys(tree: readonly TreeNode[], path: string, open: Readonly<Record<string, boolean>>): string[] {
  const active = activeFolder(tree, path)?.key
  return tree.filter(f => open[f.key] ?? f.key === active).map(f => f.key)
}

/** Pilihan buka-tutup baru setelah Reka mengubah daftar folder terbuka. */
export function openStateFrom(tree: readonly TreeNode[], expanded: readonly string[], previous: Readonly<Record<string, boolean>>): Record<string, boolean> {
  const next = { ...previous }
  for (const f of tree)
    next[f.key] = expanded.includes(f.key)
  return next
}

/**
 * Pohon yang disaring: berkas yang labelnya memuat semua kata pencarian (atau
 * folder yang namanya cocok — seluruh isinya ikut). Folder kosong dibuang.
 */
export function filterTree(tree: readonly TreeNode[], query: string): TreeNode[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0)
    return [...tree]
  const match = (text: string) => words.every(w => text.toLowerCase().includes(w))
  const out: TreeNode[] = []
  for (const f of tree) {
    const children = match(f.label) ? f.children ?? [] : (f.children ?? []).filter(c => match(c.label))
    if (children.length || match(f.label))
      out.push({ ...f, children })
  }
  return out
}

/** Jumlah berkas di pohon. */
export const fileCount = (tree: readonly TreeNode[]) => tree.reduce((n, f) => n + (f.children?.length ?? 0), 0)

export interface Crumb {
  label: string
  href?: string
}

/** Breadcrumb halaman aktif: bagian › folder › halaman. */
export function breadcrumb(tree: readonly TreeNode[], path: string, section: Crumb): Crumb[] {
  const current = normalizePath(path)
  const folder = activeFolder(tree, path)
  if (!folder)
    return [section]
  const file = folder.children?.find(c => c.key === current)
  const crumbs: Crumb[] = [section, { label: folder.label, href: folder.href }]
  if (file)
    crumbs.push({ label: file.label })
  return crumbs
}

export interface Branch {
  /** Urutan halaman di foldernya, untuk jeda animasi penelusuran. */
  index: number
  /** Halaman terakhir: batang berhenti di cabangnya. */
  last: boolean
  /** `traced`: batang di baris ini bagian jalur ke halaman aktif; `current`: halaman aktif. */
  state: 'traced' | 'current' | 'idle'
}

/**
 * Geometri pohon bercabang (UI-11.7, `specs/branch-tree.md`): per halaman,
 * letaknya di folder dan apakah ia di jalur dari folder ke halaman aktif.
 */
export function branches(tree: readonly TreeNode[], path: string): Map<string, Branch> {
  const current = normalizePath(path)
  const out = new Map<string, Branch>()
  for (const f of tree) {
    const children = f.children ?? []
    const active = children.findIndex(c => c.key === current)
    children.forEach((c, index) => out.set(c.key, {
      index,
      last: index === children.length - 1,
      state: index === active ? 'current' : index < active ? 'traced' : 'idle',
    }))
  }
  return out
}
