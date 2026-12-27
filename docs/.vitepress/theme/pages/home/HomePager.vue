<script setup lang="ts">
import { ChevronLeftIcon, ChevronRightIcon } from '@lucide/vue'
import { Button } from '@/components/ui/button'

/**
 * Baris halaman di bawah kisi (pola halaman galeri shadcn.io): tombol kotak
 * kiri-kanan dan "Page 1 of 6" di tengah, selebar kolom.
 */
defineProps<{
  /** Number of pages. */
  pages: number
  /** Gallery name for the button labels, e.g. `Blocks`. */
  label: string
}>()

const page = defineModel<number>('page', { required: true })
</script>

<template>
  <nav class="home-pager" :aria-label="`${label} pages`">
    <Button variant="outline" size="icon" class="home-pager-button" :disabled="page === 0" :aria-label="`Previous ${label} page`" @click="page--">
      <ChevronLeftIcon />
    </Button>
    <p class="text-muted-foreground text-sm tabular-nums" aria-live="polite">
      Page <span class="text-foreground font-medium">{{ page + 1 }}</span> of {{ pages }}
    </p>
    <Button variant="outline" size="icon" class="home-pager-button" :disabled="page >= pages - 1" :aria-label="`Next ${label} page`" @click="page++">
      <ChevronRightIcon />
    </Button>
  </nav>
</template>
