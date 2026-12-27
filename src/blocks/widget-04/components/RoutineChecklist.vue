<script setup lang="ts">
import type { RoutineList, RoutineState } from '@/blocks/widget-04/components/checklist'
import { PlusIcon, XIcon } from '@lucide/vue'
import { computed, onMounted, ref } from 'vue'
import { addItem, initialState, MAX_ITEMS, MAX_LABEL, progress, removeItem, restore, rollover, toggle } from '@/blocks/widget-04/components/checklist'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

// Daftar rutinitas harian (specs/widget-04.md): centang direset tiap hari,
// isi daftar tetap. Tanpa skor dan streak.
const props = withDefaults(defineProps<{
  /** localStorage key for the routine state; an empty string disables saving. */
  storageKey?: string
}>(), {
  storageKey: 'kliping:v1:routine',
})

const emit = defineEmits<{
  complete: [payload: { list: RoutineList }]
}>()

const LISTS: { key: RoutineList, label: string }[] = [
  { key: 'morning', label: 'Morning' },
  { key: 'evening', label: 'Evening' },
]

const state = ref<RoutineState>(initialState(Date.now()))
// Render server selalu 'morning'; daftar sesuai jam dipilih setelah terpasang (hidrasi tidak berselisih).
const list = ref<RoutineList>('morning')
const draft = ref('')

function save() {
  if (!props.storageKey)
    return
  try {
    localStorage.setItem(props.storageKey, JSON.stringify(state.value))
  }
  catch {}
}

onMounted(() => {
  if (new Date().getHours() >= 15)
    list.value = 'evening'
  if (props.storageKey) {
    try {
      state.value = restore(JSON.parse(localStorage.getItem(props.storageKey) ?? 'null'), Date.now())
    }
    catch {}
  }
})

function tick(id: string) {
  const before = progress(state.value, list.value)
  state.value = toggle(state.value, id, Date.now())
  save()
  const after = progress(state.value, list.value)
  if (after.total && after.done === after.total && before.done !== before.total)
    emit('complete', { list: list.value })
}

function add() {
  const next = addItem(rollover(state.value, Date.now()), list.value, draft.value, Date.now())
  if (next.items[list.value].length !== state.value.items[list.value].length) {
    state.value = next
    draft.value = ''
    save()
  }
}

function remove(id: string) {
  state.value = removeItem(state.value, list.value, id)
  save()
}

const items = computed(() => state.value.items[list.value])
const count = computed(() => progress(state.value, list.value))
const full = computed(() => items.value.length >= MAX_ITEMS)
</script>

<template>
  <div class="bg-card text-card-foreground flex w-full max-w-xs flex-col gap-4 rounded-lg border p-6">
    <div class="flex items-center justify-between gap-2">
      <span class="text-sm font-medium">Routine</span>
      <div role="tablist" aria-label="Routine list" class="bg-muted flex items-center rounded-full p-1">
        <button
          v-for="l in LISTS"
          :key="l.key"
          type="button"
          role="tab"
          :aria-selected="list === l.key"
          class="rounded-md px-3 py-1 text-xs font-medium"
          :class="list === l.key ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'"
          @click="list = l.key"
        >
          {{ l.label }}
        </button>
      </div>
    </div>

    <p class="text-muted-foreground text-sm" aria-live="polite">
      {{ count.done }} of {{ count.total }} done today
    </p>

    <ul class="flex flex-col gap-1">
      <li v-for="item in items" :key="item.id" class="group flex min-h-9 items-center gap-2">
        <Checkbox :id="`routine-${item.id}`" :model-value="state.done.includes(item.id)" @update:model-value="tick(item.id)" />
        <Label :for="`routine-${item.id}`" class="flex-1 font-normal" :class="state.done.includes(item.id) ? 'text-muted-foreground line-through' : ''">
          {{ item.label }}
        </Label>
        <Button variant="ghost" size="icon" class="size-8 opacity-60 hover:opacity-100" :aria-label="`Remove ${item.label}`" @click="remove(item.id)">
          <XIcon />
        </Button>
      </li>
    </ul>

    <form class="flex gap-2" @submit.prevent="add">
      <Input v-model="draft" :maxlength="MAX_LABEL" :disabled="full" :placeholder="full ? 'List is full' : 'Add a step'" aria-label="New routine step" />
      <Button type="submit" variant="outline" size="icon" class="shrink-0 shadow-none" :disabled="full || !draft.trim()" aria-label="Add step">
        <PlusIcon />
      </Button>
    </form>
  </div>
</template>
