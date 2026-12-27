import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  createEmptyTestDirectory,
  expectSuccess,
  kliping,
  packageManager,
  writeProjectFile,
} from '../utils/helpers'
import { REGISTRY_ROOT } from '../utils/paths'

// The "dry agent run" for the hand-written agent docs (llms/guides, llms/recipes):
// a new project gets exactly what each document's Install block lists, every
// complete example from the document goes into the project as written, and
// `npm run build` (vue-tsc + Vite) must pass. A component the document forgets
// to install, or an example that does not build, fails here.
const LLMS = path.join(REGISTRY_ROOT, 'llms')
const docs = ['guides', 'recipes'].flatMap(dir => existsSync(path.join(LLMS, dir))
  ? readdirSync(path.join(LLMS, dir)).filter(f => f.endsWith('.md')).sort().map(f => `${dir}/${f}`)
  : [])

const fences = (text: string, lang: string) =>
  [...text.matchAll(/^```([^\n]*)\n([\s\S]*?)^```$/gm)].filter(m => m[1].trim().split(/\s/)[0] === lang).map(m => m[2])

describe('agent docs build as written', () => {
  it('has guides and recipes to check (run `npm run check:llms` first)', () => {
    expect(docs.length).toBeGreaterThan(0)
  })

  for (const doc of docs) {
    it(`${doc}: install exactly what it lists, paste its examples, build`, async () => {
      const text = readFileSync(path.join(LLMS, doc), 'utf8')
      const dir = await createEmptyTestDirectory(`agent-${doc.replace(/\W+/g, '-')}`)
      expectSuccess(await kliping(dir, ['create', 'app']), 'create')
      const app = path.join(dir, 'app')

      const commands = fences(text, 'bash').flatMap(f => f.split('\n')).map(l => l.trim()).filter(Boolean)
      for (const line of commands) {
        const add = line.match(/^npx kliping@latest add (.+)$/)
        const install = line.match(/^npm install (.+)$/)
        if (add)
          expectSuccess(await kliping(app, ['add', ...add[1].split(/\s+/), '--yes']), line)
        else if (install)
          await packageManager('npm', app, ['install', '--no-audit', '--no-fund', ...install[1].split(/\s+/)])
        else
          throw new Error(`${doc}: unexpected install line "${line}"`)
      }

      const examples = fences(text, 'vue').filter(code => /<template>/.test(code))
      expect(examples.length).toBeGreaterThan(0)
      const names = examples.map((_, i) => `Example${i + 1}`)
      await Promise.all(examples.map((code, i) => writeProjectFile(app, `src/components/${names[i]}.vue`, code)))
      await writeProjectFile(app, 'src/App.vue', `<script setup lang="ts">
${names.map(n => `import ${n} from '@/components/${n}.vue'`).join('\n')}
</script>

<template>
${names.map(n => `  <${n} />`).join('\n')}
</template>
`)
      await packageManager('npm', app, ['run', 'build'])
    })
  }
})
