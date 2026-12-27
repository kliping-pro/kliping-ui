<script setup lang="ts">
import type { WaterState } from '@/blocks/widget-03/components/water'
import { BellIcon, BellOffIcon, BellRingIcon, GlassWaterIcon, SettingsIcon, Undo2Icon } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  addGlass,
  goalReached,
  hourly,
  initialState,
  reminderDue,
  restore,
  rollover,
  totalMl,
  undoGlass,
} from '@/blocks/widget-03/components/water'
import { notifyPermission, notifyResult, requestNotify, shouldNotify, showNotification } from '@/blocks/widget-03/components/notify'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Pencatat air minum (specs/widget-03.md). Target adalah angka milik pengguna;
// tanpa klaim kesehatan. Pengingat lembut hanya selama halaman terbuka.
const props = withDefaults(defineProps<{
  /** localStorage key for the tracker state; an empty string disables saving. */
  storageKey?: string
}>(), {
  storageKey: 'kliping:v1:water',
})

const emit = defineEmits<{
  goal: []
}>()

const state = ref<WaterState>(initialState(Date.now()))
const now = ref(Date.now())
const openedAt = ref(Date.now())
const showSettings = ref(false)
const chimed = ref(false)
// Notifikasi sistem untuk pengingat — pilihan pengguna, disimpan terpisah.
const notify = ref(false)
const notifyKey = computed(() => (props.storageKey ? `${props.storageKey}:notify` : ''))
const announcement = ref('')
let timer: ReturnType<typeof setInterval> | undefined

function save() {
  if (!props.storageKey)
    return
  try {
    localStorage.setItem(props.storageKey, JSON.stringify(state.value))
  }
  catch {}
}

function chime() {
  try {
    const audio = new AudioContext()
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.type = 'sine'
    tone.frequency.value = 520
    gain.gain.setValueAtTime(0.0001, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.06, audio.currentTime + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 1)
    tone.connect(gain).connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 1)
    tone.onended = () => audio.close()
  }
  catch {}
}

function check() {
  now.value = Date.now()
  const next = rollover(state.value, now.value)
  if (next !== state.value) {
    state.value = next
    save()
  }
  if (due.value && !chimed.value) {
    chimed.value = true
    chime()
    if (shouldNotify(notify.value, notifyPermission(), document.visibilityState === 'hidden'))
      showNotification('Time for a glass of water?', `No glass in the last ${state.value.remindMinutes} minutes.`, 'kliping-water')
  }
}

function add() {
  const before = goalReached(state.value)
  now.value = Date.now()
  state.value = addGlass(state.value, now.value)
  chimed.value = false
  save()
  if (!before && goalReached(state.value))
    emit('goal')
}

function undo() {
  now.value = Date.now()
  state.value = undoGlass(state.value, now.value)
  save()
}

function setNumber(key: 'goalMl' | 'glassMl' | 'remindMinutes', value: string, min: number, max: number) {
  const n = Math.round(Number(value))
  if (Number.isFinite(n) && n >= min && n <= max) {
    state.value = { ...state.value, [key]: n }
    save()
  }
}

function toggleReminder() {
  state.value = { ...state.value, remind: !state.value.remind }
  openedAt.value = Date.now()
  chimed.value = false
  save()
}

async function toggleNotify() {
  if (notify.value) {
    notify.value = false
    announcement.value = 'System notifications off.'
  }
  else {
    const permission = await requestNotify()
    notify.value = permission === 'granted'
    announcement.value = notifyResult(permission, 'The reminder will also show as a system notification while this page is hidden.')
  }
  try {
    if (notifyKey.value)
      localStorage.setItem(notifyKey.value, notify.value ? '1' : '0')
  }
  catch {}
}

onMounted(() => {
  if (props.storageKey) {
    try {
      state.value = restore(JSON.parse(localStorage.getItem(props.storageKey) ?? 'null'), Date.now())
    }
    catch {}
    try {
      notify.value = localStorage.getItem(notifyKey.value) === '1' && notifyPermission() === 'granted'
    }
    catch {}
  }
  check()
  timer = setInterval(check, 30_000)
})

onBeforeUnmount(() => clearInterval(timer))

const total = computed(() => totalMl(state.value))
const reached = computed(() => goalReached(state.value))
const percent = computed(() => Math.min(100, Math.round((total.value / state.value.goalMl) * 100)))
const bars = computed(() => hourly(state.value))
const peak = computed(() => Math.max(1, ...bars.value.map(b => b.glasses)))
const due = computed(() => reminderDue(state.value, now.value, openedAt.value))
const ml = (n: number) => n.toLocaleString('en-US')
const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`
</script>

<template>
  <div
    class="bg-card text-card-foreground flex w-full max-w-xs flex-col gap-4 rounded-lg border p-6 transition-colors motion-reduce:transition-none"
    :class="due ? 'border-primary' : ''"
  >
    <div class="flex items-center justify-between text-sm">
      <span class="font-medium">Water</span>
      <Button variant="ghost" size="icon" :aria-expanded="showSettings" aria-label="Water settings" title="Settings" @click="showSettings = !showSettings">
        <SettingsIcon />
      </Button>
    </div>

    <p v-if="due" class="bg-muted rounded-md px-3 py-2 text-sm" role="status">
      Time for a glass of water?
    </p>

    <div class="flex flex-col gap-2">
      <p class="text-sm">
        <span class="text-2xl font-semibold tabular-nums">{{ ml(total) }}</span>
        <span class="text-muted-foreground"> of {{ ml(state.goalMl) }} ml</span>
      </p>
      <div class="bg-muted h-2 w-full overflow-hidden rounded-full" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100" aria-label="Today's water">
        <div class="bg-primary h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" :style="{ width: `${percent}%` }" />
      </div>
      <p v-if="reached" class="text-sm font-medium">
        Goal reached
      </p>
    </div>

    <div class="flex gap-2">
      <Button class="flex-1 gap-1.5" @click="add">
        <GlassWaterIcon />
        Glass
      </Button>
      <Button variant="outline" class="gap-1.5 shadow-none" :disabled="!state.entries.length" aria-label="Undo the last glass" @click="undo">
        <Undo2Icon />
        Undo
      </Button>
    </div>

    <div class="flex flex-col gap-1">
      <span class="text-muted-foreground text-xs">By hour</span>
      <div class="flex h-14 items-end gap-0.5" aria-hidden="true">
        <div
          v-for="bar in bars"
          :key="bar.hour"
          class="flex-1 rounded-t-sm transition-[height] duration-300 motion-reduce:transition-none"
          :class="bar.glasses ? 'bg-primary' : 'bg-muted'"
          :style="{ height: `${bar.glasses ? 20 + (bar.glasses / peak) * 80 : 8}%` }"
          :title="`${bar.glasses} at ${hourLabel(bar.hour)}`"
        />
      </div>
      <div class="text-muted-foreground flex justify-between text-[0.625rem] tabular-nums" aria-hidden="true">
        <span>06</span><span>12</span><span>18</span><span>23</span>
      </div>
      <ul class="sr-only">
        <li v-for="bar in bars.filter(b => b.glasses)" :key="bar.hour">
          {{ bar.glasses }} glass{{ bar.glasses === 1 ? '' : 'es' }} at {{ hourLabel(bar.hour) }}
        </li>
      </ul>
    </div>

    <div v-if="showSettings" class="flex flex-col gap-3 border-t pt-4">
      <div class="grid grid-cols-2 gap-2">
        <div class="flex flex-col gap-1.5">
          <Label for="water-goal">Goal (ml)</Label>
          <Input id="water-goal" type="number" min="250" max="10000" step="250" :model-value="state.goalMl" @change="setNumber('goalMl', ($event.target as HTMLInputElement).value, 250, 10000)" />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="water-glass">Glass (ml)</Label>
          <Input id="water-glass" type="number" min="50" max="1000" step="50" :model-value="state.glassMl" @change="setNumber('glassMl', ($event.target as HTMLInputElement).value, 50, 1000)" />
        </div>
      </div>
      <div class="flex items-center justify-between gap-2">
        <Button variant="outline" size="sm" class="gap-1.5 shadow-none" :aria-pressed="state.remind" @click="toggleReminder">
          <BellIcon v-if="state.remind" />
          <BellOffIcon v-else />
          Reminder {{ state.remind ? 'on' : 'off' }}
        </Button>
        <div v-if="state.remind" class="flex items-center gap-1.5">
          <Label for="water-every" class="text-muted-foreground font-normal">Every</Label>
          <Input id="water-every" type="number" min="15" max="240" step="15" class="w-20" :model-value="state.remindMinutes" @change="setNumber('remindMinutes', ($event.target as HTMLInputElement).value, 15, 240)" />
          <span class="text-muted-foreground text-sm">min</span>
        </div>
      </div>
      <Button v-if="state.remind" variant="ghost" size="sm" class="justify-start gap-1.5 self-start" :aria-pressed="notify" @click="toggleNotify">
        <BellRingIcon />
        System notification {{ notify ? 'on' : 'off' }}
      </Button>
      <p class="text-muted-foreground text-xs">
        The reminder only works while this page is open.
      </p>
    </div>
    <p class="sr-only" aria-live="polite">
      {{ announcement }}
    </p>
  </div>
</template>
