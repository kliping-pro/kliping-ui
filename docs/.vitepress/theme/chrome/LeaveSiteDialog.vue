<script setup lang="ts">
import { ExternalLinkIcon } from '@lucide/vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import { externalTarget, isPlainActivation, LEAVE_SITE_KEY, readSkip } from './leave-site'

/**
 * Dialog sebelum meninggalkan situs (UI-11.6): setiap klik tautan ke situs lain
 * (GitHub, npm, sumber kredit, …) dicegat di satu tempat — fase capture di
 * `document` — lalu pembaca diberi tahu ke mana ia akan dibawa. Klik tengah
 * dan klik kanan dibiarkan (pembaca sudah memilih sendiri). Ctrl/⌘-klik dan
 * tautan `target="_blank"` dilanjutkan ke tab baru. "Don't ask again" disimpan
 * di peramban ini saja.
 */
const open = ref(false)
const target = ref<URL>()
const newTab = ref(false)
const dontAsk = ref(false)

function skip() {
  try {
    return readSkip(localStorage.getItem(LEAVE_SITE_KEY))
  }
  catch {
    return false
  }
}

function onClick(event: MouseEvent) {
  if (!isPlainActivation(event))
    return
  const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!link || link.hasAttribute('download') || link.closest('[data-leave-site="off"]'))
    return
  const url = externalTarget(link.getAttribute('href'), window.location.href)
  if (!url || skip())
    return
  event.preventDefault()
  target.value = url
  newTab.value = link.target === '_blank' || event.ctrlKey || event.metaKey || event.shiftKey
  dontAsk.value = false
  open.value = true
}

function proceed() {
  if (!target.value)
    return
  if (dontAsk.value) {
    try {
      localStorage.setItem(LEAVE_SITE_KEY, JSON.stringify({ skip: true }))
    }
    catch {}
  }
  if (newTab.value)
    window.open(target.value.href, '_blank', 'noopener,noreferrer')
  else
    window.location.assign(target.value.href)
}

onMounted(() => document.addEventListener('click', onClick, true))
onBeforeUnmount(() => document.removeEventListener('click', onClick, true))
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent class="sm:max-w-md">
      <AlertDialogHeader>
        <AlertDialogTitle>You are leaving kliping.pro</AlertDialogTitle>
        <AlertDialogDescription>
          This link takes you to <strong class="text-foreground font-medium">{{ target?.hostname }}</strong>, a site Kliping does not run. Its content and privacy rules are its own.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <p data-leave-url class="bg-muted text-muted-foreground truncate rounded-md px-3 py-2 font-mono text-xs" :title="target?.href">
        {{ target?.href }}
      </p>
      <label class="text-muted-foreground flex w-fit cursor-pointer items-center gap-2 text-sm">
        <Checkbox v-model="dontAsk" />
        Don't ask again
      </label>
      <AlertDialogFooter>
        <AlertDialogCancel>Stay here</AlertDialogCancel>
        <AlertDialogAction @click="proceed">
          Continue
          <ExternalLinkIcon class="size-4" />
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
