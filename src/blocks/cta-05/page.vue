<script lang="ts">
export const description = "Ajakan bertindak berlatar aurora dengan deretan ubin ikon."
</script>

<script setup lang="ts">
import { ArrowUpRight, ComponentIcon, CpuIcon, Package, Zap } from '@lucide/vue'
import { Button } from '@/components/ui/button'
</script>

<template>
  <div class="px-0 py-16 sm:px-6">
    <div class="relative mx-auto max-w-5xl overflow-hidden border-border/60 border-y p-14 sm:rounded-lg sm:border-x bg-primary">

      <!-- Circuit Board - Light Pattern -->
      <div
        class="pointer-events-none absolute inset-0 z-0 opacity-60"
        :style="{
          backgroundImage: `
      repeating-linear-gradient(0deg, transparent, transparent 19px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 19px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 20px, transparent 20px, transparent 39px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 39px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 40px),
      repeating-linear-gradient(90deg, transparent, transparent 19px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 19px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 20px, transparent 20px, transparent 39px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 39px, color-mix(in srgb, var(--primary-foreground) 10%, transparent) 40px),
      radial-gradient(circle at 20px 20px, color-mix(in srgb, var(--primary-foreground) 14%, transparent) 2px, transparent 2px),
      radial-gradient(circle at 40px 40px, color-mix(in srgb, var(--primary-foreground) 14%, transparent) 2px, transparent 2px)
    `,
          backgroundSize: '40px 40px, 40px 40px, 40px 40px, 40px 40px',
        }"
      />

      <div class="absolute top-1/2 right-20 -translate-y-1/2">
        <div class="relative flex size-20 items-center justify-center border border-primary-foreground/40 bg-primary-foreground/10 max-md:hidden">
          <Zap class="size-12 fill-primary-foreground/10 stroke-[1px] text-primary-foreground/80" />
          <div class="mask-y-from-75% absolute -inset-y-12 -left-px border-primary-foreground/60 border-s border-dashed" />
          <div class="mask-y-from-75% absolute -inset-y-12 -right-px border-primary-foreground/60 border-e border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -top-px border-primary-foreground/80 border-t border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -bottom-px border-primary-foreground/80 border-b border-dashed" />
        </div>
        <div class="relative flex size-20 -translate-x-full items-center justify-center border border-primary-foreground/40 bg-primary-foreground/10 max-md:hidden">
          <Package class="size-12 fill-primary-foreground/10 stroke-[1px] text-primary-foreground/80" />
          <div class="mask-y-from-75% absolute -inset-y-12 -left-px border-primary-foreground/60 border-s border-dashed" />
          <div class="mask-y-from-75% absolute -inset-y-12 -right-px border-primary-foreground/60 border-e border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -top-px border-primary-foreground/80 border-t border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -bottom-px border-primary-foreground/80 border-b border-dashed" />
        </div>
        <div class="relative flex size-20 items-center justify-center border border-primary-foreground/40 bg-primary-foreground/10 max-md:hidden">
          <ComponentIcon class="size-12 fill-primary-foreground/10 stroke-[1px] text-primary-foreground/80" />
          <div class="mask-y-from-75% absolute -inset-y-12 -left-px border-primary-foreground/60 border-s border-dashed" />
          <div class="mask-y-from-75% absolute -inset-y-12 -right-px border-primary-foreground/60 border-e border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -top-px border-primary-foreground/80 border-t border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -bottom-px border-primary-foreground/80 border-b border-dashed" />
        </div>
      </div>

      <div class="absolute top-1/2 right-20 -translate-y-1/2">
        <div class="mask-r-from-75% relative flex size-20 translate-x-full items-center justify-center border border-primary-foreground/40 bg-primary-foreground/10 max-md:hidden">
          <CpuIcon class="size-12 fill-primary-foreground/10 stroke-[1px] text-primary-foreground/80" />
          <div class="mask-y-from-75% absolute -inset-y-12 -left-px border-primary-foreground/60 border-s border-dashed" />
          <div class="mask-y-from-75% absolute -inset-y-12 -right-px border-primary-foreground/60 border-e border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -top-px border-primary-foreground/80 border-t border-dashed" />
          <div class="mask-x-from-75% absolute -inset-x-12 -bottom-px border-primary-foreground/80 border-b border-dashed" />
        </div>
      </div>

      <div class="relative isolate">
        <h2 class="text-balance font-medium text-4xl text-primary-foreground tracking-[-0.04em] md:leading-tight lg:text-[2.75rem]">
          Turn your vision into reality
        </h2>
        <p class="mt-4 text-balance text-primary-foreground/80 text-xl/normal md:mt-2.5 lg:text-[1.4rem]/normal">
          Join thousands of developers using our premium component library to
          ship beautiful UIs in minutes, not hours.
        </p>
        <div class="mt-9 flex flex-col gap-3 sm:flex-row">
          <Button
            class="bg-primary-foreground text-primary hover:bg-primary-foreground/90"
            size="lg"
          >
            Get Started <ArrowUpRight />
          </Button>
          <Button
            class="border-primary-foreground/50 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:border-primary-foreground/50 dark:bg-transparent dark:hover:bg-primary-foreground/10"
            size="lg"
            variant="outline"
          >
            View Components
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
