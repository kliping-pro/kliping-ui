<script setup lang="ts">
import type { ControlValue } from './customize'
import { CheckIcon, CopyIcon, RotateCcwIcon } from '@lucide/vue'
import { useClipboard } from '@vueuse/core'
import { computed, ref } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Switch } from '@/components/ui/switch'
import { CUSTOMIZE } from './config'
import { attributes, controlsFor, snippet } from './customize'
import { data } from './customize.data'

/**
 * Panel Customize halaman komponen (UI-11.10): komponen yang sama dengan
 * contohnya, dengan kontrol untuk tiap prop sederhana — dibaca dari data API
 * Reference, jadi ikut berubah saat propnya berubah — dan potongan kode yang
 * mengikuti pilihan.
 */
const props = defineProps<{
  /** Component name, e.g. `button`. */
  name: string
}>()

const entry = computed(() => CUSTOMIZE[props.name])
const controls = computed(() => entry.value ? controlsFor(data[props.name] ?? [], entry.value) : [])
const values = ref<Record<string, ControlValue>>({})
const valueOf = (name: string) => values.value[name] ?? controls.value.find(c => c.name === name)?.default
const bound = computed(() => Object.fromEntries(controls.value.map(c => [c.name, valueOf(c.name)])))
const code = computed(() => entry.value ? snippet(entry.value.tag, attributes(controls.value, bound.value, entry.value.defaults), entry.value.slot) : '')
const changed = computed(() => Object.keys(values.value).length > 0)

function set(name: string, value: ControlValue) {
  values.value = { ...values.value, [name]: value }
}
function reset() {
  values.value = {}
}

const { copy, copied } = useClipboard({ legacy: true })
const id = (name: string) => `customize-${props.name}-${name}`
</script>

<template>
  <div v-if="entry && controls.length" data-customize class="grid md:grid-cols-[minmax(0,1fr)_15rem]">
    <div class="flex min-w-0 flex-col">
      <div class="flex min-h-72 items-center justify-center p-10">
        <div :class="entry.frame">
          <!-- Dipasang ulang tiap pilihan berubah: prop `default*` hanya dibaca saat dipasang. -->
          <component :is="entry.component" :key="JSON.stringify(bound)" v-bind="bound">
            <template v-if="entry.slot">
              {{ entry.slot }}
            </template>
          </component>
        </div>
      </div>
      <div class="bg-muted/40 relative border-t">
        <pre class="overflow-x-auto p-4 pr-12 text-[0.8125rem] leading-relaxed"><code data-customize-code>{{ code }}</code></pre>
        <Button size="icon-sm" variant="ghost" class="absolute top-2 right-2" :aria-label="copied ? 'Copied' : 'Copy code'" @click="copy(code)">
          <CheckIcon v-if="copied" />
          <CopyIcon v-else />
        </Button>
      </div>
    </div>
    <div class="flex flex-col gap-4 border-t p-4 md:border-t-0 md:border-l">
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium">Properties</span>
        <Button size="xs" variant="ghost" :disabled="!changed" @click="reset">
          <RotateCcwIcon />
          Reset
        </Button>
      </div>
      <div v-for="c in controls" :key="c.name" class="flex flex-col gap-1.5">
        <template v-if="c.kind === 'boolean'">
          <div class="flex items-center justify-between gap-2">
            <Label :for="id(c.name)" class="font-mono text-xs">{{ c.name }}</Label>
            <Switch :id="id(c.name)" :model-value="!!valueOf(c.name)" @update:model-value="set(c.name, !!$event)" />
          </div>
        </template>
        <template v-else>
          <Label :for="id(c.name)" class="font-mono text-xs">{{ c.name }}</Label>
          <NativeSelect v-if="c.kind === 'select'" :id="id(c.name)" :model-value="String(valueOf(c.name))" class="w-full" @update:model-value="set(c.name, String($event))">
            <NativeSelectOption v-for="o in c.options" :key="o" :value="o">
              {{ o }}
            </NativeSelectOption>
          </NativeSelect>
          <Input v-else-if="c.kind === 'number'" :id="id(c.name)" type="number" :model-value="Number(valueOf(c.name))" @update:model-value="set(c.name, Number($event))" />
          <Input v-else :id="id(c.name)" :model-value="String(valueOf(c.name))" @update:model-value="set(c.name, String($event))" />
        </template>
      </div>
    </div>
  </div>
</template>
