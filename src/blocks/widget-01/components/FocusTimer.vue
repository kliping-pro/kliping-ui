<script setup lang="ts">
import type { FocusPhase, FocusState } from '@/blocks/widget-01/components/timer'
import { BellIcon, BellOffIcon, PauseIcon, PlayIcon, RotateCcwIcon, SkipForwardIcon, Volume2Icon, VolumeXIcon } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  advance,
  durationsFromMinutes,
  formatTime,
  initialState,
  isRunning,
  pause,
  phaseLength,
  remaining,
  reset,
  restore,
  SESSIONS_PER_SET,
  start,
  tick,
} from '@/blocks/widget-01/components/timer'
import { notifyPermission, notifyResult, requestNotify, shouldNotify, showNotification } from '@/blocks/widget-01/components/notify'
import { Button } from '@/components/ui/button'

// Timer fokus (specs/widget-01.md). Keadaan disimpan sebagai `endsAt`, jadi
// menutup lalu membuka halaman tetap menunjukkan sisa waktu yang benar. Selama
// halaman tertutup tidak ada yang berjalan dan tidak ada bunyi.
const props = withDefaults(defineProps<{
  /** Length of a focus session in minutes. */
  focusMinutes?: number
  /** Length of a short break in minutes. */
  breakMinutes?: number
  /** Length of the break after every fourth session in minutes. */
  longBreakMinutes?: number
  /** localStorage key for the timer state; an empty string disables saving. */
  storageKey?: string
}>(), {
  focusMinutes: 25,
  breakMinutes: 5,
  longBreakMinutes: 15,
  storageKey: 'kliping:v1:focus-timer',
})

const emit = defineEmits<{
  phaseEnd: [payload: { phase: FocusPhase, next: FocusPhase }]
}>()

const durations = computed(() => durationsFromMinutes(props.focusMinutes, props.breakMinutes, props.longBreakMinutes))
const state = ref<FocusState>(initialState(durations.value))
const now = ref(Date.now())
const announcement = ref('')
// Notifikasi sistem — pilihan pengguna, disimpan terpisah dari keadaan timer.
const notify = ref(false)
const notifyKey = computed(() => (props.storageKey ? `${props.storageKey}:notify` : ''))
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
  if (state.value.muted)
    return
  try {
    const audio = new AudioContext()
    const tone = audio.createOscillator()
    const gain = audio.createGain()
    tone.type = 'sine'
    tone.frequency.value = 660
    gain.gain.setValueAtTime(0.0001, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 1.2)
    tone.connect(gain).connect(audio.destination)
    tone.start()
    tone.stop(audio.currentTime + 1.2)
    tone.onended = () => audio.close()
  }
  catch {}
}

function finish(ended: FocusPhase, silent: boolean) {
  const next = state.value.phase
  announcement.value = ended === 'focus' ? 'Focus finished. Break is ready.' : 'Break finished. Focus is ready.'
  if (!silent)
    chime()
  if (!silent && shouldNotify(notify.value, notifyPermission(), document.visibilityState === 'hidden'))
    showNotification(ended === 'focus' ? 'Focus finished' : 'Break finished', ended === 'focus' ? 'Your break is ready.' : 'Ready for the next focus session.', 'kliping-focus-timer')
  save()
  emit('phaseEnd', { phase: ended, next })
}

function check(silent = false) {
  now.value = Date.now()
  const result = tick(state.value, durations.value, now.value)
  if (result.ended) {
    state.value = result.state
    finish(result.ended, silent)
  }
  sync()
}

function sync() {
  const running = isRunning(state.value)
  if (running && !timer)
    timer = setInterval(() => check(), 250)
  else if (!running && timer) {
    clearInterval(timer)
    timer = undefined
  }
}

function toggle() {
  now.value = Date.now()
  state.value = isRunning(state.value) ? pause(state.value, now.value) : start(state.value, now.value)
  announcement.value = ''
  save()
  sync()
}

function skip() {
  const ended = state.value.phase
  state.value = advance(state.value, durations.value)
  finish(ended, true)
  sync()
}

function restart() {
  state.value = reset(state.value, durations.value)
  announcement.value = ''
  save()
  sync()
}

async function toggleNotify() {
  if (notify.value) {
    notify.value = false
    announcement.value = 'System notifications off.'
  }
  else {
    const permission = await requestNotify()
    notify.value = permission === 'granted'
    announcement.value = notifyResult(permission, 'You will get a system notification when a phase ends while this page is hidden.')
  }
  try {
    if (notifyKey.value)
      localStorage.setItem(notifyKey.value, notify.value ? '1' : '0')
  }
  catch {}
}

function toggleMute() {
  state.value = { ...state.value, muted: !state.value.muted }
  save()
}

const onVisible = () => {
  if (document.visibilityState === 'visible')
    check()
}

onMounted(() => {
  if (props.storageKey) {
    try {
      state.value = restore(JSON.parse(localStorage.getItem(props.storageKey) ?? 'null'), durations.value)
    }
    catch {}
    try {
      notify.value = localStorage.getItem(notifyKey.value) === '1' && notifyPermission() === 'granted'
    }
    catch {}
  }
  // Fase yang habis selama halaman tertutup berpindah tanpa bunyi.
  check(true)
  document.addEventListener('visibilitychange', onVisible)
})

onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', onVisible)
})

const left = computed(() => remaining(state.value, now.value))
const total = computed(() => phaseLength(state.value, durations.value))
const progress = computed(() => 1 - left.value / total.value)
const running = computed(() => isRunning(state.value))
const fresh = computed(() => !running.value && left.value === total.value)
const phaseLabel = computed(() => (state.value.phase === 'focus' ? 'Focus' : state.value.long ? 'Long break' : 'Break'))
const actionLabel = computed(() => (running.value ? 'Pause' : fresh.value ? `Start ${state.value.phase === 'focus' ? 'focus' : 'break'}` : 'Resume'))

const RADIUS = 44
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
</script>

<template>
  <div class="bg-card text-card-foreground flex w-full max-w-xs flex-col items-center gap-4 rounded-lg border p-6">
    <div class="flex w-full items-center justify-between text-sm">
      <span class="font-medium">{{ phaseLabel }}</span>
      <span class="text-muted-foreground flex items-center gap-1">
        Session {{ state.session }} of {{ SESSIONS_PER_SET }}
        <Button
          variant="ghost"
          size="icon-sm"
          class="pointer-coarse:size-11"
          :aria-pressed="notify"
          :aria-label="notify ? 'Turn system notifications off' : 'Notify me when a phase ends'"
          :title="notify ? 'Notifications on' : 'Notifications off'"
          @click="toggleNotify"
        >
          <BellIcon v-if="notify" />
          <BellOffIcon v-else />
        </Button>
      </span>
    </div>

    <div class="relative size-44">
      <svg viewBox="0 0 100 100" class="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" :r="RADIUS" fill="none" stroke-width="4" class="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          :r="RADIUS"
          fill="none"
          stroke-width="4"
          stroke-linecap="round"
          class="stroke-primary transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none"
          :stroke-dasharray="CIRCUMFERENCE"
          :stroke-dashoffset="CIRCUMFERENCE * (1 - progress)"
        />
      </svg>
      <div role="timer" :aria-label="`${phaseLabel}, ${formatTime(left)} left`" class="absolute inset-0 flex items-center justify-center font-mono text-4xl font-medium tabular-nums">
        {{ formatTime(left) }}
      </div>
    </div>

    <div v-if="state.phase === 'break'" class="w-full">
      <slot name="break" />
    </div>

    <div class="flex items-center gap-2">
      <Button class="min-w-32 gap-1.5" @click="toggle">
        <PauseIcon v-if="running" />
        <PlayIcon v-else />
        {{ actionLabel }}
      </Button>
      <Button variant="ghost" size="icon" aria-label="Skip to the next phase" title="Skip" @click="skip">
        <SkipForwardIcon />
      </Button>
      <Button variant="ghost" size="icon" aria-label="Reset the timer" title="Reset" @click="restart">
        <RotateCcwIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        :aria-pressed="state.muted"
        :aria-label="state.muted ? 'Unmute the chime' : 'Mute the chime'"
        :title="state.muted ? 'Unmute' : 'Mute'"
        @click="toggleMute"
      >
        <VolumeXIcon v-if="state.muted" />
        <Volume2Icon v-else />
      </Button>
    </div>

    <p class="sr-only" aria-live="polite">
      {{ announcement }}
    </p>
  </div>
</template>
