<script lang="ts">
export const description = "Tombol suka yang berubah warna saat ditekan."
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { Heart } from '@lucide/vue'
import { cn } from "@/lib/utils"
import { Button } from '@/components/ui/button'

const isLiked = ref(false)

function setIsLiked(value: typeof isLiked['value']) {
  isLiked.value = value
}
</script>

<template>
  <Button
    aria-label="Like"
    :aria-pressed="isLiked"
    :class="cn('h-10 w-10 rounded-md', {
      'bg-destructive/10 hover:bg-destructive/10 focus:bg-destructive/10': isLiked,
    })"
    @click="setIsLiked(!isLiked)"
    size="icon"
    variant="secondary"
  >
    <Heart
      :class="cn('h-5! w-5!', {
        'fill-destructive stroke-destructive': isLiked,
      })"
    />
  </Button>
</template>
