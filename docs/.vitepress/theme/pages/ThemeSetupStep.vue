<script setup lang="ts">
import { CheckIcon, CopyIcon } from '@lucide/vue'
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { useClipboard } from '@/composables/use-clipboard'

/**
 * Langkah "Theme" di dialog Setup Builder: CSS tema (pilihan Theme color / My
 * theme) untuk project pemakai — tempel di akhir `src/style.css`; baris `@import`
 * fon web di awal. Tidak tampil bila tema bawaan.
 */
const props = defineProps<{
  /** CSS to append to the project's `src/style.css`. */
  css: string
  /** `@import` line for a web font, placed first in the file. */
  fontImport: string | null
}>()

const text = computed(() => (props.fontImport ? `/* First line of src/style.css */\n${props.fontImport}\n\n/* End of src/style.css */\n${props.css}` : props.css))
const { copy, copied } = useClipboard()
</script>

<template>
  <div v-if="css" data-theme-setup class="flex min-w-0 flex-col gap-2 text-sm">
    <p>
      <span class="font-medium">Theme.</span>
      Add your theme color to <code>src/style.css</code> — at the end of the file{{ fontImport ? ', and the font import as its first line' : '' }}:
    </p>
    <div class="relative">
      <pre class="max-h-56 overflow-auto rounded-lg bg-(--code) p-4 font-mono text-xs leading-relaxed text-(--code-foreground)"><code>{{ text }}</code></pre>
      <Button variant="ghost" size="icon-sm" class="absolute top-2 right-2" :aria-label="copied ? 'Theme CSS copied' : 'Copy theme CSS'" @click="copy(text)">
        <CheckIcon v-if="copied" />
        <CopyIcon v-else />
      </Button>
    </div>
  </div>
</template>
