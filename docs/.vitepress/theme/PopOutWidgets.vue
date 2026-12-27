<script setup lang="ts">
import { ActivityIcon, TimerIcon, XIcon } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import FocusTimer from '@/blocks/widget-01/components/FocusTimer.vue'
import { durationsFromMinutes, formatTime, isRunning, remaining, restore } from '@/blocks/widget-01/components/timer'
import MoveRoutine from '@/blocks/widget-02/components/MoveRoutine.vue'
import WaterTracker from '@/blocks/widget-03/components/WaterTracker.vue'
import RoutineChecklist from '@/blocks/widget-04/components/RoutineChecklist.vue'
import { Button } from '@/components/ui/button'

/**
 * Widget di jendela pop-out `/explore` (KLIPING-ROADMAP-UI.md › Widgets di jendela
 * pop-out): Focus, Move, Water, Routine (`widget-01`…`widget-04`) — item registry
 * Kliping sendiri, dipakai di situsnya sendiri.
 *
 * - Tersembunyi secara default; tombol "Widgets" membukanya, satu klik menutupnya.
 *   Pilihan buka/tutup dan tab terakhir diingat (`kliping:v1:popout-widgets`).
 * - Panel ditutup tapi timer berjalan → hanya indikator kecil sisa waktu.
 * - Panelnya tetap terpasang (`v-show`) supaya timer dan bunyinya tetap jalan.
 * - Istirahat Focus menawarkan Move; tidak ada yang dipaksa.
 * - Hidup hanya selama pop-out terbuka: tanpa pengingat latar belakang.
 */
const STORAGE_KEY = 'kliping:v1:popout-widgets'
const TIMER_KEY = 'kliping:v1:focus-timer'
const TABS = [
  { key: 'focus', label: 'Focus' },
  { key: 'move', label: 'Move' },
  { key: 'water', label: 'Water' },
  { key: 'routine', label: 'Routine' },
] as const
type Tab = typeof TABS[number]['key']

const open = ref(false)
const tab = ref<Tab>('focus')
const indicator = ref('')
let poll: ReturnType<typeof setInterval> | undefined

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ open: open.value, tab: tab.value }))
  }
  catch {}
}

function readIndicator() {
  try {
    const durations = durationsFromMinutes(25, 5, 15)
    const state = restore(JSON.parse(localStorage.getItem(TIMER_KEY) ?? 'null'), durations)
    indicator.value = isRunning(state) ? `${state.phase === 'focus' ? 'Focus' : 'Break'} ${formatTime(remaining(state, Date.now()))}` : ''
  }
  catch {
    indicator.value = ''
  }
}

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    open.value = saved?.open === true
    tab.value = TABS.find(t => t.key === saved?.tab)?.key ?? 'focus'
  }
  catch {}
  readIndicator()
  poll = setInterval(readIndicator, 1000)
})
onBeforeUnmount(() => clearInterval(poll))

const toggle = () => {
  open.value = !open.value
  save()
}
const show = (next: Tab) => {
  tab.value = next
  open.value = true
  save()
}
const label = computed(() => (open.value ? 'Hide widgets' : 'Show widgets'))
</script>

<template>
  <div class="contents">
    <Button
      variant="ghost"
      size="sm"
      class="min-h-11 gap-1.5 px-2 sm:min-h-8"
      :aria-expanded="open"
      aria-controls="popout-widgets"
      :title="label"
      @click="toggle"
    >
      <TimerIcon />
      <span v-if="!open && indicator" class="font-mono text-xs tabular-nums">{{ indicator }}</span>
      <span v-else class="sr-only">{{ label }}</span>
    </Button>

    <section
      v-show="open"
      id="popout-widgets"
      aria-label="Widgets"
      class="bg-background/95 fixed inset-x-0 top-0 z-40 flex max-h-svh flex-col items-center gap-3 overflow-y-auto border-b px-4 pt-3 pb-4 backdrop-blur"
    >
      <div class="flex w-full max-w-xs items-center justify-between">
        <div role="tablist" aria-label="Widget" class="kliping-segmented bg-muted flex items-center p-1">
          <button
            v-for="t in TABS"
            :key="t.key"
            type="button"
            role="tab"
            :aria-selected="tab === t.key"
            class="min-h-11 px-3 text-sm font-medium sm:min-h-8"
            :class="tab === t.key ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'"
            @click="show(t.key)"
          >
            {{ t.label }}
          </button>
        </div>
        <Button variant="ghost" size="icon" class="size-11 sm:size-8" aria-label="Hide widgets" @click="toggle">
          <XIcon />
        </Button>
      </div>

      <div v-show="tab === 'focus'" class="flex w-full justify-center">
        <FocusTimer :storage-key="TIMER_KEY">
          <template #break>
            <Button variant="outline" class="w-full gap-1.5 shadow-none" @click="show('move')">
              <ActivityIcon />
              Move for 2 minutes
            </Button>
          </template>
        </FocusTimer>
      </div>
      <div v-show="tab === 'move'" class="flex w-full justify-center">
        <MoveRoutine />
      </div>
      <div v-show="tab === 'water'" class="flex w-full justify-center">
        <WaterTracker />
      </div>
      <div v-show="tab === 'routine'" class="flex w-full justify-center">
        <RoutineChecklist />
      </div>
    </section>
  </div>
</template>
