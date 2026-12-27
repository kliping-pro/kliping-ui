import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  createEmptyTestDirectory,
  expectSuccess,
  fileExists,
  kliping,
  packageManager,
  readProjectFile,
} from '../utils/helpers'

describe('kliping create', () => {
  it('creates a Vite project whose first page renders the blocks of a Builder link', async () => {
    const dir = await createEmptyTestDirectory('create')
    const link = 'https://kliping.pro/builder?n=Landing+page&b=navbar-01,hero-01,footer-01'
    const { output } = expectSuccess(await kliping(dir, ['create', '--from', link]), 'create')
    expect(output).not.toMatch(/[✖×]/)
    expect(output).toContain('cd landing-page')

    const app = path.join(dir, 'landing-page')
    expect(fileExists(app, 'components.json')).toBe(true)
    expect(fileExists(app, 'src/components/blocks/hero-01/hero-01.vue')).toBe(true)
    const page = await readProjectFile(app, 'src/App.vue')
    expect(page).not.toContain('Your project is ready.')
    expect(page.indexOf('<Navbar01 />')).toBeLessThan(page.indexOf('<Hero01 />'))
    expect(page.indexOf('<Hero01 />')).toBeLessThan(page.indexOf('<Footer01 />'))

    await packageManager('npm', app, ['run', 'build'])
  })

  it('creates a project whose first page renders a Block Builder block', async () => {
    const dir = await createEmptyTestDirectory('create-block')
    const link = 'https://kliping.pro/builder/block?n=Sales+overview&b=0xl:chart-area-interactive,8m:chart-pie-donut-text~muted;0s:card-07,6s:card-12~accent;0xxl:table-09'
    const { output } = expectSuccess(await kliping(dir, ['create', '--from', link]), 'create')
    expect(output).not.toMatch(/[✖×]/)
    expect(output).toContain('cd sales-overview')

    const app = path.join(dir, 'sales-overview')
    const block = await readProjectFile(app, 'src/components/SalesOverview.vue')
    expect(block).toContain('import ChartAreaInteractive from \'@/components/charts/chart-area-interactive/chart-area-interactive.vue\'')
    expect(block).toContain('import Card07 from \'@/components/variants/card-07/card-07.vue\'')
    expect(block.match(/grid grid-cols-12 gap-4/g)).toHaveLength(3)
    expect(block).toContain('lg:col-start-7')
    const page = await readProjectFile(app, 'src/App.vue')
    expect(page).toContain('import SalesOverview from \'@/components/SalesOverview.vue\'')
    expect(page).toContain('<SalesOverview />')

    await packageManager('npm', app, ['run', 'build'])
  })

  it('creates a dashboard from a Template Builder dashboard link (frame + container block)', async () => {
    const dir = await createEmptyTestDirectory('create-dashboard')
    const link = 'https://kliping.pro/builder/dashboard?n=Sales+dashboard&f=panel&b=0s:stat-01,3s:stat-02,6s:stat-03,9s:stat-04;0xl:chart-bar-interactive,8m:chart-bar-horizontal;0xxl:table-09'
    const { output } = expectSuccess(await kliping(dir, ['create', '--from', link]), 'create')
    expect(output).not.toMatch(/[✖×]/)
    expect(output).toContain('cd sales-dashboard')

    const app = path.join(dir, 'sales-dashboard')
    expect(fileExists(app, 'src/components/ui/sidebar/index.ts')).toBe(true)
    expect(fileExists(app, 'src/components/ui/card/index.ts')).toBe(true)
    const block = await readProjectFile(app, 'src/components/SalesDashboard.vue')
    expect(block).toContain('<section class="@container flex flex-col gap-4">')
    expect(block).toContain('@5xl:col-span-8')
    expect(block).toContain("import Stat03 from '@/components/variants/stat-03/stat-03.vue'")
    expect(fileExists(app, 'src/components/ui/progress/index.ts')).toBe(true)
    const page = await readProjectFile(app, 'src/App.vue')
    expect(page).toContain('<SidebarProvider>')
    expect(page).toContain('<aside aria-label="Details"')
    expect(page).toContain('<SalesDashboard />')

    await packageManager('npm', app, ['run', 'build'])
  })

  it('adds a Block Builder block to an existing project', async () => {
    const dir = await createEmptyTestDirectory('add-block')
    expectSuccess(await kliping(dir, ['create', 'dash']), 'create')
    const app = path.join(dir, 'dash')
    expectSuccess(await kliping(app, ['add', '--block', 'https://kliping.pro/builder/block?n=KPIs&b=0s:card-07,3s:card-12', '--yes']), 'add --block')
    expect(fileExists(app, 'src/components/variants/card-12/card-12.vue')).toBe(true)
    expect(await readProjectFile(app, 'src/components/KPIs.vue')).toContain('<Card12 />')
  })

  it('takes the name and blocks as arguments', async () => {
    const dir = await createEmptyTestDirectory('create-args')
    expectSuccess(await kliping(dir, ['create', 'shop', 'hero-02']), 'create')
    expect(await readProjectFile(path.join(dir, 'shop'), 'src/App.vue')).toContain('<Hero02 />')
  })
})
