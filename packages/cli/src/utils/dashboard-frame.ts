// Template Builder mode Dashboard (UI-8, KLIPING-BUILDER.md › 6): kerangka di
// sekeliling block — satu sumber untuk situs (pratinjau + Setup) dan CLI
// (`create --from`). Murni, tanpa alias `@/` dan tanpa dependensi.
//
// Aturan dari riset (bagian 6.1): kerangka tetap dan hanya isi yang menggulir (R8);
// navigasi mengikuti lebar — laci di HP, rail ikon saat dilipat, sidebar penuh di
// layar lebar (R2, lewat komponen `sidebar`); paling banyak dua panel berdampingan,
// panel samping turun ke bawah di layar sempit (R3).

import type { LinkNode } from './block-link'
import { parseBlockQuery } from './block-link'

export const FRAMES = ['sidebar', 'header', 'panel'] as const
export type Frame = typeof FRAMES[number]

export const FRAME_LABELS: Record<Frame, string> = {
  sidebar: 'Sidebar + header',
  header: 'Header only',
  panel: 'Sidebar + side panel',
}

/** Registry items each frame needs on top of the block's own items. */
export const FRAME_ITEMS: Record<Frame, readonly string[]> = {
  sidebar: ['sidebar'],
  header: ['button', 'sheet'],
  panel: ['sidebar', 'card'],
}

/** Sample navigation in the exported frame — replace with your own pages. */
export const FRAME_NAV = [
  { title: 'Overview', icon: 'LayoutDashboardIcon' },
  { title: 'Analytics', icon: 'ChartLineIcon' },
  { title: 'Customers', icon: 'UsersIcon' },
  { title: 'Settings', icon: 'SettingsIcon' },
] as const

export const frameOf = (raw: string | null | undefined): Frame => ((FRAMES as readonly string[]).includes(raw ?? '') ? raw as Frame : 'sidebar')

/** A dashboard link (`…/builder/dashboard?…`). */
export function isDashboardLink(link: string): boolean {
  try {
    return /\/builder\/dashboard\/?$/.test(new URL(link).pathname)
  }
  catch {
    return false
  }
}

/** Reads a dashboard link: the frame (`f=`) and the block nodes (`b=`); throws when it places no item. */
export function parseDashboardLink(link: string): { name: string | undefined, frame: Frame, nodes: LinkNode[] } {
  if (!isDashboardLink(link))
    throw new Error(`Not a Template Builder dashboard link: ${link}`)
  const search = new URL(link).search
  const parsed = parseBlockQuery(search)
  if (!parsed.nodes.some(n => n.item))
    throw new Error(`The dashboard link places no items (b=…): ${link}`)
  return { ...parsed, frame: frameOf(new URLSearchParams(search).get('f')) }
}

const escapeText = (s: string) => s.replace(/[<>{}&]/g, '')

/**
 * The page SFC: the frame around the block component. The shell has the height
 * of the screen and only the content area scrolls, so a long table never pushes
 * the navigation away. (`SidebarInset` is already the page's `<main>`.)
 */
export function dashboardSource(options: { name?: string, frame: Frame, block: { component: string, importPath: string }, uiAlias: string, typescript?: boolean }): string {
  const { frame, block, uiAlias } = options
  const title = escapeText(options.name || 'Dashboard')
  const icons = [...FRAME_NAV.map(n => n.icon), ...(frame === 'header' ? ['MenuIcon'] : [])].sort()
  const nav = `const nav = [\n${FRAME_NAV.map((n, i) => `  { title: '${n.title}', url: '#', icon: ${n.icon}${i === 0 ? ', active: true' : ''} },`).join('\n')}\n]`
  const imports = [`import { ${icons.join(', ')} } from '@lucide/vue'`]
  if (frame === 'header') {
    imports.push(`import { Button } from '${uiAlias}/button'`)
    imports.push(`import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '${uiAlias}/sheet'`)
  }
  else {
    if (frame === 'panel')
      imports.push(`import { Card, CardDescription, CardHeader, CardTitle } from '${uiAlias}/card'`)
    imports.push(`import { Separator } from '${uiAlias}/separator'`)
    imports.push(`import { Sidebar, SidebarContent, SidebarGroup, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger } from '${uiAlias}/sidebar'`)
  }
  imports.push(`import ${block.component} from '${block.importPath}'`)
  const script = `<script setup${options.typescript === false ? '' : ' lang="ts"'}>\n${imports.join('\n')}\n\n// Replace with your own pages.\n${nav}\n</script>\n`

  if (frame === 'header') {
    return `${script}
<template>
  <div class="flex h-svh flex-col">
    <header class="flex h-14 shrink-0 items-center gap-4 border-b px-4 lg:px-6">
      <span class="font-semibold">Acme Inc.</span>
      <nav aria-label="Main" class="hidden items-center gap-1 md:flex">
        <Button v-for="item in nav" :key="item.title" as-child :variant="item.active ? 'secondary' : 'ghost'" size="sm">
          <a :href="item.url" :aria-current="item.active ? 'page' : undefined">{{ item.title }}</a>
        </Button>
      </nav>
      <Sheet>
        <SheetTrigger as-child>
          <Button variant="ghost" size="icon" class="ml-auto md:hidden" aria-label="Open menu">
            <MenuIcon />
          </Button>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>Acme Inc.</SheetTitle>
          </SheetHeader>
          <nav aria-label="Main" class="flex flex-col gap-1 px-4">
            <Button v-for="item in nav" :key="item.title" as-child :variant="item.active ? 'secondary' : 'ghost'" class="justify-start">
              <a :href="item.url" :aria-current="item.active ? 'page' : undefined"><component :is="item.icon" />{{ item.title }}</a>
            </Button>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
    <main class="min-h-0 flex-1 overflow-auto p-4 lg:p-6">
      <h1 class="mb-4 text-xl font-semibold">${title}</h1>
      <${block.component} />
    </main>
  </div>
</template>
`
  }

  const content = frame === 'panel'
    ? `      <div class="min-h-0 flex-1 overflow-auto">
        <div class="grid gap-4 p-4 lg:p-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <${block.component} />
          <aside aria-label="Details" class="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
                <CardDescription>Select a row to see its details here.</CardDescription>
              </CardHeader>
            </Card>
          </aside>
        </div>
      </div>`
    : `      <div class="min-h-0 flex-1 overflow-auto p-4 lg:p-6">
        <${block.component} />
      </div>`
  return `${script}
<template>
  <SidebarProvider>
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <span class="truncate px-2 py-1.5 text-sm font-semibold">Acme Inc.</span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem v-for="item in nav" :key="item.title">
              <SidebarMenuButton as-child :is-active="item.active" :tooltip="item.title">
                <a :href="item.url"><component :is="item.icon" /><span>{{ item.title }}</span></a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
    <SidebarInset class="h-svh overflow-hidden">
      <header class="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger class="-ml-1" />
        <Separator orientation="vertical" class="mr-2 data-[orientation=vertical]:h-4" />
        <h1 class="text-base font-medium">${title}</h1>
      </header>
${content}
    </SidebarInset>
  </SidebarProvider>
</template>
`
}
