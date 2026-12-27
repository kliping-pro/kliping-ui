<script setup lang="ts">
import { ArrowRightIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { Button } from '@/components/ui/button'

/**
 * Satu seksi Home bergaya shadcn.io (keputusan pemilik 29 Okt 2026): baris
 * selebar layar bergaris bawah, kolom 1104px berpagar garis kiri-kanan, dan
 * tanda + di kedua sudut bawahnya. Ukurannya diukur dari tangkapan layar
 * shadcn.io 1920px — lihat `.home-*` di HomePage.vue.
 *
 * Kepala: judul besar, satu kalimat (awalnya warna teks, sisanya redup), dan
 * tombol kapsul di kanan yang rata bawah dengan kalimatnya. Isi seksi (kisi
 * kartu, baris halaman) masuk lewat slot dan menempel ke garis kolom.
 */
defineProps<{
  /** Section id, also the anchor of its heading. */
  id: string
  title?: string
  /** Muted number after the title, e.g. how many items the gallery has. */
  count?: number
  /** Opening words of the description, in the text colour. */
  lead?: string
  /** Rest of the description, muted. */
  text?: string
  /** Pill button at the right of the heading. */
  cta?: { label: string, href: string }
}>()
</script>

<template>
  <section :id="id" class="home-row scroll-mt-24" :aria-labelledby="title ? `${id}-title` : undefined">
    <div class="home-col">
      <div v-if="title" class="home-head">
        <div class="max-w-2xl">
          <h2 :id="`${id}-title`" class="home-title">
            {{ title }} <span v-if="count !== undefined" class="text-muted-foreground tabular-nums">{{ count }}</span>
          </h2>
          <p v-if="lead || text" class="home-text">
            <span class="text-foreground">{{ lead }}</span> {{ text }}
          </p>
        </div>
        <Button v-if="cta" as-child class="home-pill">
          <a :href="withBase(cta.href)">{{ cta.label }} <ArrowRightIcon /></a>
        </Button>
      </div>
      <slot />
      <span class="home-cross" data-side="left" aria-hidden="true" />
      <span class="home-cross" data-side="right" aria-hidden="true" />
    </div>
  </section>
</template>
