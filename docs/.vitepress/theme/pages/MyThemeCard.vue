<script setup lang="ts">
import type { MyThemeChoice } from '../my-theme'
import { CheckIcon, RotateCcwIcon } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { getPalettes } from '@/lib/colors'
import { DEFAULT_RADIUS, MY_THEME_KEY, NO_THEME, RADII, readMyTheme, updateMyTheme } from '../my-theme'
import { FONTS } from './typeset/data'

/**
 * Kartu "My theme" di halaman Color (UI-10.9): aksen dari palet di bawahnya,
 * radius, dan fon — diterapkan ke semua pratinjau situs. Contoh kecil di kanan
 * memakai komponen sungguhan di dalam wadah `[data-my-theme]`, jadi hasilnya
 * terlihat langsung. Kerangka situs tidak ikut berubah.
 */
const palettes = getPalettes()
const ACCENTS = palettes.filter(p => !['slate', 'gray', 'zinc', 'neutral', 'stone'].includes(p.name))
const SANS_FONTS = FONTS.filter(f => f.kind === 'sans' && f.id !== 'system')

const choice = ref<MyThemeChoice>({ ...NO_THEME })
onMounted(() => {
  try {
    const t = readMyTheme(localStorage.getItem(MY_THEME_KEY))
    if (t)
      choice.value = { accent: t.accent, radius: t.radius, font: t.font }
  }
  catch {}
})

const isDefault = computed(() => !choice.value.accent && !choice.value.radius && !choice.value.font)

function set(patch: Partial<MyThemeChoice>) {
  choice.value = updateMyTheme(choice.value, patch, palettes, FONTS)
}

function reset() {
  set({ ...NO_THEME })
  toast('Previews are back to the default theme')
}

const hexOf = (name: string) => palettes.find(p => p.name === name)?.colors.find(c => c.scale === 600)?.hex
const segment = (on: boolean) => ['h-7 flex-1 border px-2.5 text-sm transition-colors pointer-coarse:h-11', on ? 'border-input bg-accent text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground']
</script>

<template>
  <section id="my-theme" data-my-theme-card class="kliping-card grid scroll-mt-24 gap-6 p-5 lg:grid-cols-[1fr_18rem]">
    <div class="flex min-w-0 flex-col gap-5">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div class="flex flex-col gap-1">
          <h2 class="text-lg font-semibold tracking-tight">
            My theme
          </h2>
          <p class="text-muted-foreground text-sm">
            Applies to every component preview and block canvas on this site, in this browser.
          </p>
        </div>
        <Button variant="outline" size="sm" :disabled="isDefault" @click="reset">
          <RotateCcwIcon /> Reset
        </Button>
      </div>

      <div class="flex flex-col gap-2">
        <span id="my-theme-accent" class="text-muted-foreground text-xs font-medium">Accent</span>
        <div role="radiogroup" aria-labelledby="my-theme-accent" class="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="radio"
            :aria-checked="!choice.accent"
            aria-label="Default accent"
            title="Default"
            class="ring-offset-background flex size-7 items-center justify-center rounded-full border bg-primary text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
            :class="!choice.accent && 'ring-2 ring-ring ring-offset-2'"
            @click="set({ accent: null })"
          >
            <CheckIcon v-if="!choice.accent" class="size-3.5" />
          </button>
          <button
            v-for="p in ACCENTS"
            :key="p.name"
            type="button"
            role="radio"
            :aria-checked="choice.accent === p.name"
            :aria-label="`${p.name} accent`"
            :title="p.name"
            data-accent
            class="ring-offset-background flex size-7 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
            :class="choice.accent === p.name && 'ring-2 ring-ring ring-offset-2'"
            :style="{ background: hexOf(p.name) }"
            @click="set({ accent: p.name })"
          >
            <CheckIcon v-if="choice.accent === p.name" class="size-3.5 text-white" />
          </button>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="flex flex-col gap-2">
          <span id="my-theme-radius" class="text-muted-foreground text-xs font-medium">Radius</span>
          <div role="radiogroup" aria-labelledby="my-theme-radius" class="kliping-segmented flex items-center">
            <button v-for="r in RADII" :key="r.value" type="button" role="radio" :aria-checked="(choice.radius ?? DEFAULT_RADIUS) === r.value" :class="segment((choice.radius ?? DEFAULT_RADIUS) === r.value)" @click="set({ radius: r.value === DEFAULT_RADIUS ? null : r.value })">
              {{ r.label }}
            </button>
          </div>
        </div>
        <label class="flex flex-col gap-2">
          <span class="text-muted-foreground text-xs font-medium">Font</span>
          <select
            :value="choice.font ?? ''"
            class="border-input bg-background h-8 rounded-md border px-2 text-base md:text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-11"
            @change="set({ font: ($event.target as HTMLSelectElement).value || null })"
          >
            <option value="">
              Default (Plus Jakarta Sans)
            </option>
            <option v-for="f in SANS_FONTS" :key="f.id" :value="f.id">
              {{ f.label }}
            </option>
          </select>
        </label>
      </div>
    </div>

    <!-- Contoh hidup: komponen sungguhan di dalam wadah yang dikenai tema. -->
    <div data-my-theme class="bg-background flex flex-col gap-3 rounded-lg border p-4" aria-label="Theme preview">
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-medium">Preview</span>
        <Badge>New</Badge>
      </div>
      <Input placeholder="Email address" aria-label="Email address (preview)" />
      <div class="flex items-center gap-2">
        <Switch default-value aria-label="Notifications (preview)" />
        <span class="text-muted-foreground text-sm">Notifications</span>
      </div>
      <Progress :model-value="64" aria-label="Progress (preview)" />
      <div class="flex gap-2">
        <Button size="sm" class="flex-1">
          Save
        </Button>
        <Button size="sm" variant="outline" class="flex-1">
          Cancel
        </Button>
      </div>
    </div>
  </section>
</template>
