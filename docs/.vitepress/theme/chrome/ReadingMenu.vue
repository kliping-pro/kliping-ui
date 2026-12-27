<script setup lang="ts">
import type { ReadingSettings } from './reading-mode'
import { BookOpenTextIcon } from '@lucide/vue'
import { useData } from 'vitepress'
import { onMounted, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { applyReading, READING_DEFAULT, READING_KEY, readReading, saveReading } from './reading-mode'

/**
 * Menu Reading di kepala halaman dokumentasi (UI-10.7): ukuran huruf, lebar
 * teks, dan nada — Light / Night memakai sakelar mode gelap yang sudah ada,
 * Warm = terang berlatar kertas. Diingat per peramban (`reading-mode.ts`).
 */
const { isDark } = useData()
const settings = ref<ReadingSettings>({ ...READING_DEFAULT })

onMounted(() => {
  try {
    settings.value = readReading(localStorage.getItem(READING_KEY))
  }
  catch {}
})

function set(patch: Partial<ReadingSettings>) {
  settings.value = { ...settings.value, ...patch }
  applyReading(settings.value)
  saveReading(settings.value)
}

type Tone = 'light' | 'night' | 'warm'
const tone = (): Tone => (isDark.value ? 'night' : settings.value.warm ? 'warm' : 'light')
function setTone(t: Tone) {
  isDark.value = t === 'night'
  set({ warm: t === 'warm' })
}

const GROUPS = [
  { label: 'Text size', options: [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']], value: () => settings.value.size, pick: (v: string) => set({ size: v as ReadingSettings['size'] }) },
  { label: 'Width', options: [['normal', 'Normal'], ['wide', 'Wide']], value: () => settings.value.width, pick: (v: string) => set({ width: v as ReadingSettings['width'] }) },
  { label: 'Tone', options: [['light', 'Light'], ['night', 'Night'], ['warm', 'Warm']], value: tone, pick: (v: string) => setTone(v as Tone) },
] as const

const option = (on: boolean) => ['h-7 flex-1 border px-2.5 text-sm transition-colors pointer-coarse:h-11', on ? 'border-input bg-accent text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground']
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="secondary" size="icon" class="size-8 shadow-none md:size-7" aria-label="Reading settings" title="Reading settings">
        <BookOpenTextIcon class="size-3.5" />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" class="flex w-72 flex-col gap-3" data-reading-menu>
      <p class="text-sm font-medium">
        Reading
      </p>
      <div v-for="g in GROUPS" :key="g.label" class="flex flex-col gap-1.5">
        <span :id="`reading-${g.label}`" class="text-muted-foreground text-xs">{{ g.label }}</span>
        <div role="radiogroup" :aria-labelledby="`reading-${g.label}`" class="kliping-segmented flex items-center">
          <button
            v-for="[value, label] in g.options"
            :key="value"
            type="button"
            role="radio"
            :aria-checked="g.value() === value"
            :class="option(g.value() === value)"
            @click="g.pick(value)"
          >
            {{ label }}
          </button>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
