<script setup lang="ts">
import { cn } from "@/lib/utils"
import { Button } from '@/components/ui/button'
</script>

<template>
  <div
    :class="cn(
      'relative dark dark:invert bg-background rounded-lg text-foreground py-20 px-10 overflow-hidden'
    )"
  >
    <div class="relative z-1">
      <h2 class="text-4xl sm:text-5xl font-semibold tracking-tighter max-w-3xl mx-auto leading-[1.1]">
        Trust HomeGuardian with Your Home's Security
      </h2>
      <p class="mt-5 text-muted-foreground text-lg">
        We will protect your home in any place in the world with our smart
        assistant.
      </p>

      <Button class="mt-10" size="lg">
        Get a free quote
      </Button>
    </div>

    <div
      class="absolute inset-0 -top-4 -left-px z-0"
      :style="{
        backgroundImage: `
      linear-gradient(to right, color-mix(in srgb, var(--foreground) 10%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in srgb, var(--foreground) 10%, transparent) 1px, transparent 1px)
    `,
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 0 0',
        maskImage: `
      repeating-linear-gradient(
        to right,
        black 0px,
        black 3px,
        transparent 3px,
        transparent 8px
      ),
      repeating-linear-gradient(
        to bottom,
        black 0px,
        black 3px,
        transparent 3px,
        transparent 8px
      )
    `,
        WebkitMaskImage: `
      repeating-linear-gradient(
        to right,
        black 0px,
        black 3px,
        transparent 3px,
        transparent 8px
      ),
      repeating-linear-gradient(
        to bottom,
        black 0px,
        black 3px,
        transparent 3px,
        transparent 8px
      )
    `,
        maskComposite: 'intersect',
        WebkitMaskComposite: 'source-in',
      }"
    />
  </div>
</template>
