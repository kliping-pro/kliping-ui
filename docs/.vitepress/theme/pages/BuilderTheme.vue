<script setup lang="ts">
import type { MyThemeChoice } from '../my-theme'
import { CheckIcon, PaletteIcon } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { getPalettes } from '@/lib/colors'
import { MY_THEME_KEY, NO_THEME, projectThemeCss, readMyTheme, updateMyTheme } from '../my-theme'
import { FONTS } from './typeset/data'

/**
 * Tema warna di Builder (Template Builder Landing & Dashboard, Block Builder):
 * pemilih aksen yang menulis ke "My theme" (UI-10.9), jadi kanvas iframe ikut
 * berubah lewat event `storage`, dan radius/fon pilihan di halaman Color tetap.
 * `css` / `fontImport` = CSS untuk project pemakai, ditampilkan di Setup.
 */
const palettes = getPalettes()
const ACCENTS = palettes.filter(p => !['slate', 'gray', 'zinc', 'neutral', 'stone'].includes(p.name))

const choice = ref<MyThemeChoice>({ ...NO_THEME })
function read() {
  try {
    const t = readMyTheme(localStorage.getItem(MY_THEME_KEY))
    choice.value = t ? { accent: t.accent, radius: t.radius, font: t.font } : { ...NO_THEME }
  }
  catch {}
}
const onStorage = (e: StorageEvent) => {
  if (e.key === MY_THEME_KEY)
    read()
}
onMounted(() => {
  read()
  window.addEventListener('storage', onStorage)
})
onBeforeUnmount(() => window.removeEventListener('storage', onStorage))

function pick(accent: string | null) {
  choice.value = updateMyTheme(choice.value, { accent }, palettes, FONTS)
}

const hexOf = (name: string) => palettes.find(p => p.name === name)?.colors.find(c => c.scale === 600)?.hex
const current = computed(() => choice.value.accent)
const project = computed(() => projectThemeCss(choice.value, palettes, FONTS))

// Setup memakai CSS project ini — juga saat tema diubah di jendela lain (halaman Color).
const emit = defineEmits<{ change: [project: { css: string, fontImport: string | null }] }>()
watch(project, value => emit('change', value), { immediate: true })
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="ghost" size="icon-sm" class="max-sm:size-11" :aria-label="`Theme color: ${current ?? 'default'}`" title="Theme color">
        <span v-if="current" class="size-4 rounded-full border" :style="{ background: hexOf(current) }" data-theme-dot />
        <PaletteIcon v-else />
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" class="w-64">
      <p id="builder-theme-label" class="mb-1 text-sm font-medium">
        Theme color
      </p>
      <p class="text-muted-foreground mb-3 text-xs">
        Applies to the canvas and to the CSS in Setup.
      </p>
      <div role="radiogroup" aria-labelledby="builder-theme-label" class="flex flex-wrap gap-1.5">
        <button
          type="button"
          role="radio"
          :aria-checked="!current"
          aria-label="Default color"
          title="Default"
          class="ring-offset-background bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-full border outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
          :class="!current && 'ring-2 ring-ring ring-offset-2'"
          @click="pick(null)"
        >
          <CheckIcon v-if="!current" class="size-3.5" />
        </button>
        <button
          v-for="p in ACCENTS"
          :key="p.name"
          type="button"
          role="radio"
          :aria-checked="current === p.name"
          :aria-label="`${p.name} color`"
          :title="p.name"
          class="ring-offset-background flex size-7 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11"
          :class="current === p.name && 'ring-2 ring-ring ring-offset-2'"
          :style="{ background: hexOf(p.name) }"
          @click="pick(p.name)"
        >
          <CheckIcon v-if="current === p.name" class="size-3.5 text-white" />
        </button>
      </div>
    </PopoverContent>
  </Popover>
</template>
