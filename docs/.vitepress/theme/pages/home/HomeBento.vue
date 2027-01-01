<script setup lang="ts">
import { ArrowRightIcon, CheckIcon, FileCodeIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { ref } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'

/**
 * Bento Home (31 Des 2026, permintaan pemilik, cukup tiga kartu):
 * teks di atas, potongan produk sungguhan di bawah yang terpotong tepi kartu.
 * Satu kartu utama dua kolom dan dua baris, dua kartu kecil bertumpuk di kanannya.
 * Menggantikan delapan kotak ikon "Everything around the components".
 */
const OUTLINE = ['Hero', 'Features', 'Pricing', 'FAQ', 'Footer']
const SHEETS = ['hero-07', 'features-01', 'pricing-01']
const FILES = ['button/Button.vue', 'button/index.ts', 'lib/utils.ts']

const RADII = [
  { label: 'Square', value: '0.25rem' },
  { label: 'Soft', value: '0.75rem' },
  { label: 'Round', value: '1.25rem' },
]
const radius = ref(RADII[1]!.value)
const size = ref([60])
const on = ref(true)

const card = 'relative flex min-w-0 flex-col overflow-hidden kliping-card'
const more = 'inline-flex items-center gap-1 whitespace-nowrap font-medium text-foreground underline-offset-4 hover:underline'
</script>

<template>
  <section id="home-features" class="home-row scroll-mt-24" aria-labelledby="home-features-title">
    <div class="home-col">
      <div class="home-head">
        <div class="max-w-2xl">
          <h2 id="home-features-title" class="home-title">
            From a block to a page
          </h2>
          <p class="home-text">
            <span class="text-foreground">Pick the parts, set the style, copy the code.</span> Everything lands in your project.
          </p>
        </div>
      </div>

      <div class="grid gap-4 px-5 pb-12 sm:px-12 lg:grid-cols-3 lg:grid-rows-2">
        <article data-bento="builder" class="lg:col-span-2 lg:row-span-2" :class="card">
          <div class="flex flex-col gap-1.5 p-6">
            <p class="text-muted-foreground text-xs font-medium">
              Template Builder
            </p>
            <h3 class="text-foreground text-lg font-semibold tracking-tight">
              Stack blocks into a full page
            </h3>
            <p class="text-muted-foreground max-w-xl text-sm leading-relaxed">
              Choose sections, drag them into order, then install the page with one command.
              <a :href="withBase('/builder')" :class="more">Open the builder <ArrowRightIcon class="size-3.5" /></a>
            </p>
          </div>
          <div class="relative ml-6 h-80 shrink-0 overflow-hidden rounded-tl-lg border-t border-l lg:h-auto lg:flex-1" aria-hidden="true">
            <!-- Isi absolut supaya tinggi kartu mengikuti dua kartu di kanan, bukan panjang tumpukannya. -->
            <div class="absolute inset-0">
            <div class="flex h-10 items-center gap-2 border-b px-3 text-xs">
              <span class="text-foreground font-medium">Landing page</span>
              <span class="text-muted-foreground">5 blocks</span>
              <span class="bg-primary text-primary-foreground ml-auto rounded-sm px-2 py-1 font-medium">Install</span>
            </div>
            <div class="flex">
              <ul class="hidden w-36 shrink-0 flex-col gap-0.5 border-r p-2 text-xs sm:flex">
                <li v-for="(name, i) in OUTLINE" :key="name" class="rounded-sm px-2 py-1.5" :class="i === 0 ? 'bg-muted text-foreground font-medium' : 'text-muted-foreground'">
                  {{ name }}
                </li>
              </ul>
              <div class="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
                <div v-for="name in SHEETS" :key="name" class="shrink-0 overflow-hidden rounded-lg border" :class="name === SHEETS[0] && 'ring-foreground ring-1'">
                  <img :src="withBase(`/thumbs/blocks/${name}.webp`)" alt="" width="640" height="400" loading="lazy" decoding="async" class="block w-full dark:hidden">
                  <img :src="withBase(`/thumbs/blocks/${name}-dark.webp`)" alt="" width="640" height="400" loading="lazy" decoding="async" class="hidden w-full dark:block">
                </div>
              </div>
            </div>
            </div>
          </div>
        </article>

        <article data-bento="cli" :class="card">
          <div class="flex flex-col gap-1.5 p-6 pb-5">
            <p class="text-muted-foreground text-xs font-medium">
              CLI
            </p>
            <h3 class="text-foreground text-base font-semibold tracking-tight">
              One command copies the code
            </h3>
            <p class="text-muted-foreground text-sm leading-relaxed">
              Real files in your repo, yours to edit.
              <a :href="withBase('/cli')" :class="more">Read the CLI guide <ArrowRightIcon class="size-3.5" /></a>
            </p>
          </div>
          <div class="mx-6 flex-1 rounded-t-lg border border-b-0 text-xs">
            <p class="text-foreground border-b px-3 py-2.5 font-mono">
              <span class="text-muted-foreground">$</span> npx kliping add button
            </p>
            <ul class="flex flex-col gap-2.5 p-3">
              <li v-for="file in FILES" :key="file" class="text-muted-foreground flex items-center gap-2 font-mono">
                <FileCodeIcon class="size-3.5 shrink-0" aria-hidden="true" />
                <span class="truncate">{{ file }}</span>
                <CheckIcon class="text-foreground ml-auto size-3.5 shrink-0" aria-hidden="true" />
              </li>
            </ul>
          </div>
        </article>

        <article data-bento="theme" :class="card">
          <div class="flex flex-col gap-1.5 p-6 pb-5">
            <p class="text-muted-foreground text-xs font-medium">
              Theme
            </p>
            <h3 class="text-foreground text-base font-semibold tracking-tight">
              One theme for every part
            </h3>
            <p class="text-muted-foreground text-sm leading-relaxed">
              Try a corner style and watch it follow.
              <a :href="withBase('/colors')" :class="more">Set your theme <ArrowRightIcon class="size-3.5" /></a>
            </p>
          </div>
          <div class="mx-6 mb-6 flex flex-col gap-4">
            <div role="radiogroup" aria-label="Corner style" class="kliping-segmented bg-muted flex p-1">
              <button
                v-for="r in RADII"
                :key="r.label"
                type="button"
                role="radio"
                :aria-checked="radius === r.value"
                class="min-h-7 flex-1 text-xs font-medium pointer-coarse:min-h-11"
                :class="radius === r.value ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'"
                @click="radius = r.value"
              >
                {{ r.label }}
              </button>
            </div>
            <div class="flex flex-col gap-4 rounded-lg border p-4" :style="{ '--radius': radius }">
              <div class="flex items-center gap-2">
                <Input model-value="hello@kliping.pro" aria-label="Sample email" class="min-w-0 flex-1" />
                <Button>Save</Button>
              </div>
              <div class="flex items-center gap-4">
                <Badge variant="secondary">
                  Draft
                </Badge>
                <Slider v-model="size" :max="100" aria-label="Sample size" class="flex-1" />
                <Switch v-model="on" aria-label="Sample switch" />
              </div>
            </div>
          </div>
        </article>
      </div>
      <span class="home-cross" data-side="left" aria-hidden="true" />
      <span class="home-cross" data-side="right" aria-hidden="true" />
    </div>
  </section>
</template>
