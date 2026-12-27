<script setup lang="ts">
/**
 * Latar hero-06: titik-titik statis, ditumpuk partikel yang menghindari kursor.
 * Warna partikelnya ikut warna teks tema, jadi berganti sendiri di mode gelap.
 */
import { DotPattern } from '@/components/ui/dot-pattern'
import { Particles } from '@/components/ui/particles'
import { cn } from '@/lib/utils'
</script>

<template>
  <DotPattern
    :class="cn(
      'mask-[radial-gradient(ellipse,rgba(0,0,0,0.3)_30%,black_50%)]',
      '',
    )"
    :cr="1"
    :cx="1"
    :cy="1"
    :height="20"
    :width="20"
  />
  <Particles
    class="absolute inset-0"
    :ease="80"
    :quantity="100"
  />
</template>
