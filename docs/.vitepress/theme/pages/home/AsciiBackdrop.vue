<script setup lang="ts">
import type { FieldBlob } from '../../home-gallery'
import { computed } from 'vue'
import { asciiField } from '../../home-gallery'

/**
 * Latar hero dan ajakan penutup: pola karakter monospace — titik, titik dua,
 * plus, lalu huruf KLIPING di bagian terpadat — seperti latar hero shadcn.io,
 * dengan warna primer situs. Teks biasa yang dihitung saat render (server
 * maupun peramban, hasilnya sama), jadi tampil tanpa JavaScript dan ikut
 * terpotret tangkapan layar halaman penuh. Hiasan: disembunyikan dari pembaca
 * layar.
 */
const props = withDefaults(defineProps<{
  blobs: FieldBlob[]
  /** Columns; 158 × 7px fills the 1104px column. */
  cols?: number
  /** Rows of 11px. */
  rows: number
  seed?: number
}>(), { cols: 158, seed: 7 })

const field = computed(() => asciiField(props.cols, props.rows, props.blobs, 'KLIPING', props.seed))
</script>

<template>
  <div class="home-ascii" :style="{ '--cols': cols }" aria-hidden="true">
    <pre class="home-ascii-marks">{{ field.marks }}</pre>
    <pre class="home-ascii-letters">{{ field.letters }}</pre>
  </div>
</template>
