<script setup lang="ts">
import { BookmarkIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { buttonVariants } from '@/components/ui/button'
import { useSaved } from '../saved'

/**
 * Tautan "Saved" di header dengan jumlah item tersimpan — menuju `/saved`,
 * tempat daftar dikelompokkan per Project beserta perintah pasangnya.
 */
const saved = useSaved()
</script>

<template>
  <a
    :href="withBase('/saved')"
    :class="buttonVariants({ variant: 'ghost', size: 'sm' })"
    class="relative gap-1.5 px-2 no-underline"
    :aria-label="saved.count.value ? `Saved, ${saved.count.value} item${saved.count.value === 1 ? '' : 's'}` : 'Saved'"
  >
    <BookmarkIcon />
    <span class="hidden sm:inline">Saved</span>
    <span
      v-if="saved.count.value"
      class="bg-primary text-primary-foreground flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[0.6875rem] font-medium tabular-nums"
    >{{ saved.count.value }}</span>
  </a>
</template>
