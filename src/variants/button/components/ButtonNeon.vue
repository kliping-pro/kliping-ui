<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Tombol neon, dibuat dengan menumpuk kelas di atas `Button` biasa.
 *
 * Prop selain `class` diteruskan Vue sendiri lewat atribut sisa, jadi
 * `{...props}` di sumbernya tidak perlu padanan di sini.
 */
const props = defineProps<{ class?: HTMLAttributes['class'] }>()
</script>

<template>
  <Button :class="cn('border-primary bg-primary text-primary-foreground shadow-primary/70 shadow-xs hover:bg-primary', props.class)">
    <slot />
  </Button>
</template>
