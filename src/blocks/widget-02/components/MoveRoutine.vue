<script setup lang="ts">
import type { MoveState, MoveStep } from '@/blocks/widget-02/components/routine'
import { PauseIcon, PlayIcon, SkipForwardIcon, SquareIcon } from '@lucide/vue'
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  DEFAULT_STEPS,
  idle,
  pauseRoutine,
  resumeRoutine,
  skipStep,
  startRoutine,
  stepRemaining,
  tickRoutine,
  totalSeconds,
} from '@/blocks/widget-02/components/routine'
import { Button } from '@/components/ui/button'

// Gerak ringan 1–3 menit (specs/widget-02.md): tanpa skor, tanpa streak, tanpa
// klaim kesehatan. Tidak ada yang disimpan — menutup kartu mengakhiri rutinitas.
const props = withDefaults(defineProps<{
  /** Steps of the routine, in order. */
  steps?: MoveStep[]
}>(), {
  steps: () => DEFAULT_STEPS,
})

const emit = defineEmits<{
  done: []
  stop: []
}>()

const state = ref<MoveState>(idle())
const now = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

function run() {
  clearInterval(timer)
  timer = setInterval(() => {
    now.value = Date.now()
    const result = tickRoutine(state.value, props.steps, now.value)
    if (result.changed) {
      state.value = result.state
      if (state.value.status === 'done') {
        clearInterval(timer)
        emit('done')
      }
    }
  }, 250)
}

function begin() {
  now.value = Date.now()
  state.value = startRoutine(props.steps, now.value)
  run()
}

function togglePause() {
  now.value = Date.now()
  state.value = state.value.status === 'running' ? pauseRoutine(state.value, now.value) : resumeRoutine(state.value, now.value)
}

function skip() {
  now.value = Date.now()
  state.value = skipStep(state.value, props.steps, now.value)
  if (state.value.status === 'done') {
    clearInterval(timer)
    emit('done')
  }
}

function stop() {
  clearInterval(timer)
  state.value = idle()
  emit('stop')
}

onBeforeUnmount(() => clearInterval(timer))

const active = computed(() => state.value.status === 'running' || state.value.status === 'paused')
const step = computed(() => props.steps[state.value.index])
const seconds = computed(() => Math.ceil(stepRemaining(state.value, now.value) / 1000))
const stepProgress = computed(() => (step.value ? 1 - stepRemaining(state.value, now.value) / (step.value.seconds * 1000) : 0))
const minutes = computed(() => Math.max(1, Math.round(totalSeconds(props.steps) / 60)))
</script>

<template>
  <div class="bg-card text-card-foreground flex w-full max-w-xs flex-col gap-4 rounded-lg border p-6">
    <div class="flex items-center justify-between text-sm">
      <span class="font-medium">Move</span>
      <span v-if="active" class="text-muted-foreground">Step {{ state.index + 1 }} of {{ props.steps.length }}</span>
      <span v-else class="text-muted-foreground">About {{ minutes }} min</span>
    </div>

    <template v-if="state.status === 'idle'">
      <p class="text-sm">
        A few light movements while you wait. No equipment needed.
      </p>
      <ul class="text-muted-foreground flex flex-col gap-1 text-sm">
        <li v-for="s in props.steps" :key="s.name" class="flex justify-between gap-2">
          <span>{{ s.name }}</span>
          <span class="tabular-nums">{{ s.seconds }}s</span>
        </li>
      </ul>
      <Button class="gap-1.5" @click="begin">
        <PlayIcon />
        Start
      </Button>
    </template>

    <template v-else-if="active && step">
      <div role="timer" :aria-label="`${step.name}, ${seconds} seconds left`" class="flex flex-col items-center gap-1 py-2 text-center">
        <span class="text-xl font-semibold">{{ step.name }}</span>
        <span class="font-mono text-5xl font-medium tabular-nums">{{ seconds }}</span>
        <span class="text-muted-foreground text-sm">{{ step.instruction }}</span>
      </div>
      <div class="bg-muted h-1.5 w-full overflow-hidden rounded-full" aria-hidden="true">
        <div class="bg-primary h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none" :style="{ width: `${stepProgress * 100}%` }" />
      </div>
      <div class="flex items-center justify-center gap-2">
        <Button variant="outline" class="gap-1.5 shadow-none" @click="togglePause">
          <PlayIcon v-if="state.status === 'paused'" />
          <PauseIcon v-else />
          {{ state.status === 'paused' ? 'Resume' : 'Pause' }}
        </Button>
        <Button variant="ghost" size="icon" aria-label="Skip this step" title="Skip step" @click="skip">
          <SkipForwardIcon />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Stop the routine" title="Stop" @click="stop">
          <SquareIcon />
        </Button>
      </div>
    </template>

    <template v-else>
      <p class="py-2 text-center text-lg font-semibold">
        Done. Nice break.
      </p>
      <Button variant="outline" class="gap-1.5 shadow-none" @click="begin">
        <PlayIcon />
        Start again
      </Button>
    </template>

    <p class="text-muted-foreground text-xs">
      Light movement only. Stop if anything hurts.
    </p>
    <p class="sr-only" aria-live="polite">
      {{ active && step ? `${step.name}. ${step.instruction}` : state.status === 'done' ? 'Routine finished.' : '' }}
    </p>
  </div>
</template>
