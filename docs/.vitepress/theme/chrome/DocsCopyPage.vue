<script setup lang="ts">
import { BotIcon, CheckIcon, ChevronDownIcon, CopyIcon, ExternalLinkIcon, FileTextIcon } from '@lucide/vue'
import { useData, useRoute, withBase } from 'vitepress'
import { computed, ref } from 'vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'vue-sonner'
import { klipingAdd } from '../../kliping-command.mjs'
import { useSaved } from '../saved'
import { docsAgentPrompt, docsItemOf } from './agent-prompt'

/**
 * Menyerahkan halaman ini ke model bahasa.
 *
 * Yang disalin sumber markdown-nya, bukan teks yang tampil: itu yang memuat
 * frontmatter, blok kode dengan pagar dan bahasanya, serta struktur heading —
 * bentuk yang paling mudah dicerna model.
 *
 * Berkasnya disalin ke `/raw/` saat build, jadi permintaannya ke aset statis di
 * origin yang sama. Tidak ada server yang menjalankannya, dan tidak ada layanan
 * luar yang dihubungi sampai pembaca sendiri memilih membukanya di sana.
 */
const { page } = useData()

/**
 * Jalur berkasnya diambil dari `page.filePath`, bukan disusun ulang dari URL.
 *
 * Menyusunnya dari URL sempat membuat halaman indeks salah alamat: `/directory`
 * dan `/directory/` menunjuk ke halaman yang sama, tapi menghasilkan tebakan
 * yang berbeda — dan yang ditautkan menu navigasi justru yang tanpa garis
 * miring, alias yang meleset. `filePath` menyebut berkas sumbernya apa adanya,
 * dan hook penyalin di config memakai jalur relatif yang sama persis.
 */
const rawPath = computed(() => withBase(`/raw/${page.value.filePath}`))

const pageUrl = computed(() => (typeof window === 'undefined' ? '' : window.location.href))

function promptUrl(baseUrl: string) {
  return `${baseUrl}?q=${encodeURIComponent(
    `Saya sedang membaca dokumentasi Kliping ini: ${pageUrl.value}\n`
    + 'Bantu saya memahami cara memakainya: boleh menjelaskan konsepnya, memberi contoh, '
    + 'atau membantu menelusuri masalah berdasarkan halaman itu. Jawab dalam Bahasa Indonesia.',
  )}`
}

/**
 * Halaman dokumentasi sebuah item registry juga menawarkan "Copy prompt for
 * agent" (UI-10.3): satu klik → tempel ke Claude Code/Cursor, dan agennya
 * diarahkan ke halaman API `llms/` alih-alih menebak prop.
 */
const route = useRoute()
const saved = useSaved()
const item = computed(() => docsItemOf(route.path, saved.pageOf))

async function copyAgentPrompt() {
  if (!item.value)
    return
  try {
    await navigator.clipboard.writeText(docsAgentPrompt(item.value, 'https://kliping.pro', klipingAdd(item.value.name)))
    toast.success('Prompt copied', { description: 'Paste it into Claude Code, Cursor or any coding agent.' })
  }
  catch {
    toast('Could not copy to the clipboard')
  }
}

const copied = ref(false)
const failed = ref(false)

async function copyMarkdown() {
  failed.value = false
  try {
    const markdown = await fetch(rawPath.value).then(r => r.text())
    await navigator.clipboard.writeText(markdown)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  }
  catch {
    // Klip bisa ditolak peramban, dan berkasnya bisa saja belum ada saat
    // dokumentasi dijalankan dari dev server. Keduanya bukan alasan untuk
    // membiarkan tombolnya diam tanpa kabar.
    failed.value = true
    setTimeout(() => (failed.value = false), 3000)
  }
}
</script>

<template>
  <DropdownMenu>
    <!-- Satu tombol belah: kiri menyalin, panah membuka pilihan lain. -->
    <div role="group" aria-label="Copy page" class="bg-secondary flex h-8 items-center rounded-md md:h-7">
      <Button variant="ghost" size="sm" class="h-full gap-1.5 rounded-r-none px-2.5 text-xs" @click="copyMarkdown">
        <CheckIcon v-if="copied" class="size-3.5" />
        <CopyIcon v-else class="size-3.5" />
        {{ failed ? 'Copy failed' : copied ? 'Copied' : 'Copy Markdown' }}
      </Button>
      <span class="bg-border h-4 w-px" aria-hidden="true" />
      <DropdownMenuTrigger as-child>
        <Button variant="ghost" size="icon" class="h-full w-7 rounded-l-none" aria-label="More copy options">
          <ChevronDownIcon class="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
    </div>

    <DropdownMenuContent align="end" class="w-56">
      <DropdownMenuItem as-child>
        <a :href="rawPath" target="_blank" rel="noreferrer">
          <FileTextIcon /> View as Markdown
        </a>
      </DropdownMenuItem>
      <DropdownMenuItem v-if="item" data-agent-prompt @select="copyAgentPrompt">
        <BotIcon /> Copy prompt for agent
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem as-child>
        <a :href="promptUrl('https://claude.ai/new')" target="_blank" rel="noreferrer">
          <ExternalLinkIcon /> Open in Claude
        </a>
      </DropdownMenuItem>
      <DropdownMenuItem as-child>
        <a :href="promptUrl('https://chatgpt.com')" target="_blank" rel="noreferrer">
          <ExternalLinkIcon /> Open in ChatGPT
        </a>
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
