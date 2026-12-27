import type { LinkNode } from '@/src/utils/block-link'
import type { Config } from '@/src/utils/get-config'
import fs from 'fs-extra'
import path from 'pathe'
import { getRegistryItems } from '@/src/registry/api'
import { blockFileName, blockItems, blockSource } from '@/src/utils/block-link'
import { highlighter } from '@/src/utils/highlighter'
import { logger } from '@/src/utils/logger'
import { spinner } from '@/src/utils/spinner'
import { mainImport } from '@/src/utils/write-page'

// Block Builder (UI-8.5): `create --from` / `add --block` menulis berkas block —
// grid 12 kolom per baris, kelas dan nada sama dengan Setup di kliping.pro/builder/block —
// ke folder komponen project (`src/components/SalesOverview.vue`).

export interface WrittenBlock {
  /** Absolute path of the block file. */
  file: string
  /** `SalesOverview`. */
  component: string
  /** `@/components/SalesOverview.vue`. */
  importPath: string
}

export async function writeBlock(
  block: { name?: string, nodes: LinkNode[] },
  config: Config,
  options: { overwrite?: boolean, silent?: boolean, container?: boolean } = {},
): Promise<WrittenBlock | null> {
  const fileName = blockFileName(block.name)
  const target = path.resolve(config.resolvedPaths.components, fileName)
  const relative = path.relative(config.resolvedPaths.cwd, target)
  const result = {
    file: target,
    component: fileName.replace(/\.vue$/, ''),
    importPath: `${config.aliases.components}/${fileName}`,
  }
  if (fs.existsSync(target) && !options.overwrite) {
    logger.warn(`${relative} already exists — the block was not written. Add ${highlighter.info('--overwrite')} to replace it.`)
    return null
  }

  const names = blockItems(block.nodes)
  const items = await getRegistryItems(names, { config })
  const imports = new Map<string, string>()
  for (const item of items) {
    const from = mainImport(item, config.aliases.components)
    if (from)
      imports.set(item.name, from)
  }
  const missing = names.filter(n => !imports.has(n))
  if (missing.length)
    logger.warn(`Left out of the block (no single main file to render): ${missing.join(', ')}.`)
  const nodes = block.nodes.map(n => (n.item && !imports.has(n.item) ? { ...n, item: null } : n))
  if (!nodes.some(n => n.item)) {
    logger.warn('Nothing to put in the block.')
    return null
  }

  await fs.outputFile(target, blockSource(nodes, { importOf: n => imports.get(n)!, typescript: config.typescript, container: options.container }), 'utf8')
  spinner(`Wrote ${relative} (${blockItems(nodes).length} ${blockItems(nodes).length === 1 ? 'item' : 'items'}).`, { silent: options.silent })?.succeed()
  return result
}

/** A page that renders the block with some breathing room — the new project's first page. */
export function blockPageSource(block: Pick<WrittenBlock, 'component' | 'importPath'>, typescript: boolean) {
  return `<script setup${typescript ? ' lang="ts"' : ''}>\nimport ${block.component} from '${block.importPath}'\n</script>\n\n<template>\n  <main class="mx-auto max-w-7xl p-4 md:p-6">\n    <${block.component} />\n  </main>\n</template>\n`
}
