<script setup lang="ts">
import { ArrowRightIcon, CheckIcon, CopyIcon, LayoutDashboardIcon, LayoutTemplateIcon } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'
import { withBase } from 'vitepress'
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import { allTemplates, TEMPLATE_CATEGORY_TITLES } from '@/lib/templates'
import { CATALOG, installCommand } from '../gallery'
import HomeArt from './home/HomeArt.vue'
import HomeBento from './home/HomeBento.vue'
import HomeCard from './home/HomeCard.vue'
import HomeFaq from './home/HomeFaq.vue'
import HomeFrameworks from './home/HomeFrameworks.vue'
import HomeGrid from './home/HomeGrid.vue'
import HomeHooks from './home/HomeHooks.vue'
import HomeSection from './home/HomeSection.vue'
import HomeGallery from './HomeGallery.vue'

/**
 * Home — bentuk shadcn.io (keputusan pemilik 29 Okt 2026: "samakan persis
 * dulu, baru improvisasi"). Satu kolom 1104px berpagar garis dari hero sampai
 * ajakan penutup; tiap seksi dipisah garis selebar layar bertanda + di
 * pagarnya. Urutan seksi mengikuti shadcn.io (30 Okt): hero, bento, Blocks,
 * Templates, aplikasi jadi ("Built with"), framework, Variants,
 * Hooks, Charts, FAQ, ajakan penutup.
 *
 * Ukuran-ukurannya diukur dari tangkapan layar shadcn.io 1920px yang
 * dikirim pemilik — rinciannya di bagian "Home bergaya shadcn.io" kliping.css.
 * Efek UI-11.9 (spotlight-grid, glow-bento, reveal) tidak dipakai di sini lagi;
 * reveal juga membuat seksi di bawah layar kosong di tangkapan halaman penuh.
 */
const GALLERY_SECTIONS = [
  { kind: 'block', lead: 'Full sections and pages:', text: 'heroes, pricing, dashboards, sign-in, billing and more.' },
  { kind: 'variant', lead: 'Styled variations of every component,', text: 'ready to copy.' },
  { kind: 'chart', lead: 'Area, bar, line, pie and radar charts', text: 'wired to your theme.' },
] as const

/** Aplikasi jadi — kurasi tangan (bukan seluruh katalog); kalimatnya jadi tooltip kartu. */
const EXAMPLES = [
  { name: 'dashboard-01', title: 'Dashboard', text: 'Sidebar, stat cards, an interactive chart and a data table: a full admin panel.' },
  { name: 'products-01', title: 'Products', text: 'A product list with filters, row actions and bulk actions: the shape of most CRUD apps.' },
  { name: 'sidebar-07', title: 'App shell', text: 'A sidebar that collapses to icons, with teams, projects and a user menu.' },
  { name: 'login-03', title: 'Sign in', text: 'A sign-in page with social providers on a muted background.' },
  { name: 'ecommerce-01', title: 'Checkout', text: 'Two-column checkout: contact, address, payment and a sticky order summary.' },
  { name: 'usage-01', title: 'Usage & limits', text: 'Usage meters with warning and limit states and a reset date.' },
  { name: 'account-01', title: 'Security', text: 'Two-factor methods with status badges, setup actions and recovery codes.' },
  { name: 'billing-01', title: 'Billing details', text: 'Saved billing contacts with edit and delete actions.' },
] as const

const blocks = CATALOG.block
const { copy } = useClipboard()
const copiedName = ref('')

async function copyCommand(name: string) {
  const command = installCommand('block', name)
  await copy(command)
  copiedName.value = name
  toast.success('Command copied', { description: command })
  setTimeout(() => copiedName.value === name && (copiedName.value = ''), 2000)
}

const appShot = (name: string) => [{ light: blocks.thumbnail(name, false), dark: blocks.thumbnail(name, true) }]
/** Potret template khusus Home (`generate-thumbnails --kind templates`); galeri template sendiri memakai iframe. */
const templateShot = (slug: string) => [{ light: `/thumbs/templates/${slug}.webp`, dark: `/thumbs/templates/${slug}-dark.webp` }]
</script>

<template>
  <div class="home-page">
    <section class="home-row home-hero" aria-labelledby="page-title">
      <div class="home-col">
        <div class="home-hero-body">
          <p class="text-muted-foreground text-xs">
            New: <a :href="withBase('/changelog')" class="text-foreground underline underline-offset-2">warm paper, black ink</a>
          </p>
          <!-- `page-title`: sasaran hasil pencarian untuk judul halaman (config.ts › _render). -->
          <!-- Dua baris seperti judul hero rujukannya; di HP judul membungkus sendiri. -->
          <h1 id="page-title" class="home-hero-title">
            The Vue UI library <br class="hidden sm:inline">you own
          </h1>
          <p class="home-hero-text">
            <span class="text-foreground">Komponen, block, varian, template, hook, dan grafik Vue.</span>
            Disalin ke project Anda lewat satu perintah, lalu jadi milik Anda sepenuhnya.
          </p>
          <div class="flex flex-wrap items-center justify-center gap-2.5">
            <Button as-child class="home-pill">
              <a :href="withBase('/introduction')">Get Started</a>
            </Button>
            <Button as-child variant="outline" class="home-pill home-pill-outline">
              <a :href="withBase('/examples')">View Examples</a>
            </Button>
          </div>
        </div>
        <span class="home-cross" data-side="left" aria-hidden="true" />
        <span class="home-cross" data-side="right" aria-hidden="true" />
      </div>
    </section>

    <HomeBento />

    <HomeGallery :kind="GALLERY_SECTIONS[0].kind" :lead="GALLERY_SECTIONS[0].lead" :text="GALLERY_SECTIONS[0].text" />

    <!-- Templates: empat template sebagai kartu potret, seperti "Premium templates" shadcn.io. -->
    <HomeSection
      id="home-templates"
      data-home-gallery="template"
      title="Templates"
      :count="allTemplates.length"
      lead="Complete starter sites"
      text="to clone and ship."
      :cta="{ label: 'Browse all templates', href: CATALOG.template.root }"
    >
      <HomeGrid :count="allTemplates.length">
        <HomeCard
          v-for="t in allTemplates"
          :key="t.slug"
          :title="t.name"
          :subtitle="TEMPLATE_CATEGORY_TITLES[t.category] ?? t.category"
          :href="CATALOG.template.detailPage(t.slug)"
        >
          <HomeArt kind="shot" :shots="templateShot(t.slug)" />
        </HomeCard>
      </HomeGrid>
    </HomeSection>

    <HomeSection
      id="home-apps"
      title="Ready-made apps"
      lead="Open one to see it live,"
      text="or copy one command to install it."
      :cta="{ label: 'View all examples', href: '/examples' }"
    >
      <HomeGrid :count="EXAMPLES.length">
        <HomeCard
          v-for="e in EXAMPLES"
          :key="e.name"
          data-example
          :title="e.title"
          :subtitle="e.name"
          :hint="e.text"
          :href="blocks.detailPage(e.name)"
        >
          <HomeArt kind="shot" :shots="appShot(e.name)" />
          <template #action>
            <Button variant="ghost" size="icon-sm" class="home-copy" :aria-label="`Copy command for ${e.title}`" @click="copyCommand(e.name)">
              <CheckIcon v-if="copiedName === e.name" />
              <CopyIcon v-else />
            </Button>
          </template>
        </HomeCard>
      </HomeGrid>
    </HomeSection>

    <HomeFrameworks />

    <HomeGallery :kind="GALLERY_SECTIONS[1].kind" :lead="GALLERY_SECTIONS[1].lead" :text="GALLERY_SECTIONS[1].text" />

    <HomeHooks />

    <HomeGallery :kind="GALLERY_SECTIONS[2].kind" :lead="GALLERY_SECTIONS[2].lead" :text="GALLERY_SECTIONS[2].text" />

    <HomeFaq />

    <!-- Ajakan penutup, seperti "Ship a polished product, faster" di shadcn.io. -->
    <section class="home-row home-closing" aria-labelledby="home-build">
      <div class="home-col">
        <div class="home-closing-body">
          <p class="text-muted-foreground text-xs tabular-nums">
            {{ CATALOG.block.count }} blocks, {{ CATALOG.variant.count }} variants, {{ CATALOG.hook.count }} hooks, {{ CATALOG.chart.count }} charts and {{ allTemplates.length }} templates
          </p>
          <h2 id="home-build" class="home-closing-title">
            Build your own
          </h2>
          <p class="home-hero-text">
            <span class="text-foreground">Stack blocks into a landing page, or arrange charts and cards into a dashboard,</span>
            then install it in one command.
          </p>
          <div class="flex flex-wrap items-center justify-center gap-2.5">
            <Button as-child class="home-pill">
              <a :href="withBase('/builder')"><LayoutTemplateIcon /> Template Builder <ArrowRightIcon /></a>
            </Button>
            <Button as-child variant="outline" class="home-pill home-pill-outline">
              <a :href="withBase('/builder/block')"><LayoutDashboardIcon /> Block Builder</a>
            </Button>
          </div>
        </div>
        <span class="home-cross" data-side="left" aria-hidden="true" />
        <span class="home-cross" data-side="right" aria-hidden="true" />
      </div>
    </section>
  </div>
</template>
