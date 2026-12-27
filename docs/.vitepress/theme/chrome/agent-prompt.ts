import { normalizePath } from './navigation'

/**
 * "Copy prompt for agent" di halaman dokumentasi item (UI-10.3) — logika murni.
 *
 * Halaman dokumentasi sebuah item dikenali dari peta item → halaman (sumber yang
 * sama dengan Saved), jenisnya dari awalan jalurnya. Promptnya berbahasa Inggris
 * karena dibaca agen dan ditempel di project pengguna, dan menunjuk halaman
 * `llms/` — API ringkas untuk agen — supaya agen tidak menebak prop.
 */
export interface DocsItem {
  name: string
  /** Kata untuk agen: component, composable, block, variant, chart. */
  kind: string
  /** Halaman dokumentasi di situs. */
  page: string
  /** Halaman ringkas untuk agen di `llms/`. */
  llms: string
}

const KINDS = [
  { prefix: '/components/', kind: 'component', folder: 'components' },
  { prefix: '/hooks/', kind: 'composable', folder: 'hooks' },
  { prefix: '/blocks/docs/', kind: 'block', folder: 'blocks' },
  { prefix: '/variants/docs/', kind: 'variant', folder: 'variants' },
  { prefix: '/charts/docs/', kind: 'chart', folder: 'charts' },
] as const

/** Item registry yang halaman dokumentasinya `path`, atau null untuk halaman lain. */
export function docsItemOf(path: string, pageOf: (name: string) => string | null): DocsItem | null {
  const current = normalizePath(path)
  const name = current.split('/').filter(Boolean).at(-1)
  if (!name || pageOf(name) !== current)
    return null
  const k = KINDS.find(k => current.startsWith(k.prefix))
  return k ? { name, kind: k.kind, page: current, llms: `/llms/${k.folder}/${name}.md` } : null
}

/** Prompt untuk agen AI (Claude Code, Cursor, …): pasang, baca API, jangan menebak. */
export function docsAgentPrompt(item: DocsItem, site: string, command: string): string {
  return [
    `Add the Kliping ${item.kind} "${item.name}" to this project.`,
    `Use the Kliping MCP server if it is available; otherwise run: ${command}`,
    `API for agents (install, import, props, events, slots): ${site}${item.llms}`,
    `Docs: ${site}${item.page}`,
    'Follow that API exactly instead of guessing props, keep the installed files as they are, and use theme tokens rather than raw colors.',
  ].join('\n')
}
