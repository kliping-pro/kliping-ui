<script setup lang="ts">
import type { MarkdownSource } from './view-mode'
import { CheckIcon, CopyIcon, ExternalLinkIcon } from '@lucide/vue'
import { withBase } from 'vitepress'
import { ref, watch } from 'vue'
import { Button } from '@/components/ui/button'
import { useClipboard } from '@/composables/use-clipboard'

/**
 * Mode Markdown (UI-7.3): teks halaman apa adanya, siap dibaca atau ditempel ke
 * agen AI. Diambil dari aset statis di origin yang sama (`llms/` atau `/raw/`),
 * tanpa layanan luar.
 */
const props = defineProps<{ source: MarkdownSource }>()

const text = ref('')
const url = ref('')
const state = ref<'loading' | 'ready' | 'failed'>('loading')

async function load() {
  state.value = 'loading'
  for (const candidate of [props.source.url, props.source.fallback]) {
    try {
      const response = await fetch(withBase(candidate))
      // Server statis mengembalikan halaman HTML (bukan 404) untuk berkas yang tidak ada.
      if (response.ok && !(response.headers.get('content-type') ?? '').includes('text/html')) {
        text.value = await response.text()
        url.value = withBase(candidate)
        state.value = 'ready'
        return
      }
    }
    catch {}
  }
  state.value = 'failed'
}

watch(() => props.source.url, load, { immediate: true })

const { copy, copied } = useClipboard({ copiedDuring: 1600 })
</script>

<template>
  <section aria-label="Markdown" class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-muted-foreground text-sm">
        {{ props.source.label }}
      </p>
      <div class="flex items-center gap-2">
        <Button v-if="state === 'ready'" as-child variant="ghost" size="sm" class="gap-1.5">
          <a :href="url" target="_blank" rel="noreferrer">
            <ExternalLinkIcon />
            Open file
          </a>
        </Button>
        <Button size="sm" variant="secondary" class="gap-1.5 shadow-none" :disabled="state !== 'ready'" @click="copy(text)">
          <CheckIcon v-if="copied" />
          <CopyIcon v-else />
          {{ copied ? 'Copied' : 'Copy as Markdown' }}
        </Button>
      </div>
    </div>
    <p v-if="state === 'loading'" class="text-muted-foreground text-sm" role="status">
      Loading…
    </p>
    <p v-else-if="state === 'failed'" class="text-muted-foreground text-sm" role="status">
      The Markdown file for this page is not available.
    </p>
    <pre
      v-else
      tabindex="0"
      class="kliping-card bg-muted/40 max-h-[75vh] overflow-auto rounded-lg border p-4 font-mono text-[0.8125rem] leading-relaxed whitespace-pre-wrap break-words"
    >{{ text }}</pre>
  </section>
</template>
