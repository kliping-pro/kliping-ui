<script setup lang="ts">
import { withBase } from 'vitepress'
import { computed } from 'vue'

/**
 * Pratinjau berlapis di kanan bawah kartu Home, bentuk-bentuk dari shadcn.io:
 *
 * - `shot`: satu potret (aplikasi jadi, template) dengan dua cincin di belakangnya.
 * - `fan`: tiga potret isi satu kategori, dua yang belakang miring ke kiri.
 * - `tile`: kotak ikon (fitur, kategori hook) dengan tiga cincin.
 * - `orb`: logo dalam lingkaran dengan tiga cincin bulat (seksi framework).
 * - `demo`: seperti `shot`, tapi bagian tengah potret yang tampil (demo hook).
 *
 * Cincin = garis tepi yang mengelilingi benda depan, tiap cincin 24px lebih
 * jauh dan makin pudar, memudar juga ke atas. Potret abu-abu sampai kartu
 * disorot. Seluruhnya hiasan: tautannya ada di kartu.
 */
const props = defineProps<{
  kind: 'shot' | 'fan' | 'tile' | 'orb' | 'demo'
  /** Thumbnails, front first; `fan` uses up to three, the others the first. */
  shots?: { light: string, dark: string }[]
}>()

const rings = computed(() => (['shot', 'demo'].includes(props.kind) ? 2 : 3))
const layers = computed(() => (props.shots ?? []).slice(0, props.kind === 'fan' ? 3 : 1))

/** Potret yang belum dipotret (item baru) tidak tampil sebagai ikon gambar rusak; bingkainya tetap. */
function hideBroken(event: Event) {
  (event.target as HTMLImageElement).style.visibility = 'hidden'
}
</script>

<template>
  <div class="home-art" :data-kind="kind" aria-hidden="true">
    <span v-for="k in rings" :key="`ring-${k}`" class="home-ring" :style="{ '--k': k }" />
    <template v-if="kind === 'tile' || kind === 'orb'">
      <div :class="`home-${kind}`">
        <div :class="`home-${kind}-inner`">
          <slot />
        </div>
      </div>
    </template>
    <template v-else>
      <!-- Yang paling belakang digambar dulu supaya yang depan menutupinya. -->
      <div v-for="(s, i) in [...layers].reverse()" :key="s.light" class="home-shot" :data-layer="layers.length - 1 - i">
        <img :src="withBase(s.light)" alt="" loading="lazy" decoding="async" class="block dark:hidden" @error="hideBroken">
        <img :src="withBase(s.dark)" alt="" loading="lazy" decoding="async" class="hidden dark:block" @error="hideBroken">
      </div>
    </template>
  </div>
</template>
