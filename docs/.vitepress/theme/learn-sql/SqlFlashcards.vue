<script setup lang="ts">
import type { Flashcard, GroupFilter } from './flashcards-logic'
import { computed, ref, shallowRef } from 'vue'
import { FLASHCARDS } from './flashcards'
import { countByGroup, FAMILY_LABELS, filterCards, GROUPS, shuffle } from './flashcards-logic'

/**
 * Kartu hafalan Learn SQL. Depan = syntax; kartu dibuka dengan klik, Enter,
 * atau Spasi untuk melihat belakangnya. Urutan awal sama di server dan
 * peramban (mengacak hanya lewat tombol), supaya hidrasi tidak berselisih.
 */

const counts = countByGroup(FLASHCARDS)
const syntaxCount = FLASHCARDS.length - counts.traps
const groupLabel = Object.fromEntries(GROUPS.map(g => [g.id, g.label]))

const filters = computed<{ id: GroupFilter, label: string, count: number }[]>(() => [
  { id: 'all', label: 'All', count: FLASHCARDS.length },
  { id: 'syntax', label: 'Syntax', count: syntaxCount },
  ...GROUPS.map(g => ({ id: g.id, label: g.label, count: counts[g.id] })),
])

const filter = ref<GroupFilter>('all')
const order = shallowRef<Flashcard[]>(FLASHCARDS)
const shuffled = ref(false)
const open = shallowRef<Set<string>>(new Set())

const visible = computed(() => filterCards(order.value, filter.value))
const openCount = computed(() => visible.value.filter(c => open.value.has(c.id)).length)
const allOpen = computed(() => visible.value.length > 0 && openCount.value === visible.value.length)

function toggle(id: string) {
  const next = new Set(open.value)
  if (next.has(id))
    next.delete(id)
  else
    next.add(id)
  open.value = next
}

function toggleAll() {
  const next = new Set(open.value)
  for (const c of visible.value) {
    if (allOpen.value)
      next.delete(c.id)
    else
      next.add(c.id)
  }
  open.value = next
}

function reshuffle() {
  order.value = shuffle(FLASHCARDS)
  shuffled.value = true
  open.value = new Set()
}

function resetOrder() {
  order.value = FLASHCARDS
  shuffled.value = false
  open.value = new Set()
}

const tagOf = (c: Flashcard) => c.family ? `${groupLabel[c.group]} · ${FAMILY_LABELS[c.family]}` : groupLabel[c.group]
</script>

<template>
  <section class="not-prose my-6 flex flex-col gap-4" aria-label="SQL flashcards">
    <div class="flex flex-col gap-3">
      <div class="kliping-segmented flex flex-wrap gap-1.5" role="group" aria-label="Filter by group">
        <button
          v-for="f in filters"
          :key="f.id"
          type="button"
          :aria-pressed="filter === f.id"
          class="h-8 border px-3 text-sm transition-colors"
          :class="filter === f.id ? 'border-input bg-pill font-medium text-foreground' : 'border-border text-muted-foreground hover:text-foreground'"
          @click="filter = f.id"
        >
          {{ f.label }} <span class="tabular-nums" :class="filter === f.id ? 'text-foreground' : 'text-muted-foreground'">{{ f.count }}</span>
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="toggleAll">
          {{ allOpen ? 'Close all' : 'Open all' }}
        </button>
        <button type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="reshuffle">
          Shuffle
        </button>
        <button v-if="shuffled" type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="resetOrder">
          Original order
        </button>
        <span class="ml-auto tabular-nums text-muted-foreground" aria-live="polite">
          {{ openCount }} of {{ visible.length }} open
        </span>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div
        v-for="c in visible"
        :key="c.id"
        :class="open.has(c.id) && 'md:col-span-2'"
      >
        <article class="kliping-card overflow-hidden" :data-active="open.has(c.id) || undefined">
          <button
            :id="`card-${c.id}`"
            type="button"
            class="flex w-full items-start gap-3 p-4 text-left"
            :aria-expanded="open.has(c.id)"
            :aria-controls="`card-${c.id}-back`"
            @click="toggle(c.id)"
          >
            <span class="flex min-w-0 flex-1 flex-col gap-1.5">
              <span class="text-xs text-muted-foreground">{{ tagOf(c) }}</span>
              <span :class="c.group === 'traps' ? 'text-sm font-medium' : 'break-words font-mono text-sm font-medium'">{{ c.front }}</span>
            </span>
            <span class="mt-0.5 shrink-0 text-xs text-muted-foreground">{{ open.has(c.id) ? 'Hide' : 'Show' }}</span>
          </button>

          <div
            v-show="open.has(c.id)"
            :id="`card-${c.id}-back`"
            role="region"
            :aria-labelledby="`card-${c.id}`"
            class="flex flex-col gap-3 border-t px-4 pt-3 pb-4 text-sm"
          >
            <div>
              <div class="text-xs font-medium text-muted-foreground">
                {{ c.group === 'traps' ? 'Why it goes wrong' : 'What it does' }}
              </div>
              <div class="mt-1">
                {{ c.what }}
              </div>
            </div>
            <div v-if="c.when">
              <div class="text-xs font-medium text-muted-foreground">
                When to use it
              </div>
              <div class="mt-1">
                {{ c.when }}
              </div>
            </div>
            <div v-if="c.trap">
              <div class="text-xs font-medium text-muted-foreground">
                ⚠️ Watch out
              </div>
              <div class="mt-1">
                {{ c.trap }}
              </div>
            </div>
            <div class="flex flex-col gap-3">
              <div class="min-w-0">
                <div class="text-xs font-medium text-muted-foreground">
                  {{ c.group === 'traps' ? 'Mistake' : 'Example' }}
                </div>
                <pre tabindex="0" class="mt-1 overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ c.example }}</code></pre>
              </div>
              <div class="min-w-0">
                <div class="text-xs font-medium text-muted-foreground">
                  Result in PostgreSQL 16
                </div>
                <pre tabindex="0" class="mt-1 overflow-x-auto rounded-lg border p-3 font-mono text-xs"><code>{{ c.result }}</code></pre>
              </div>
            </div>
            <div v-if="c.fix" class="flex flex-col gap-3">
              <div class="min-w-0">
                <div class="text-xs font-medium text-muted-foreground">
                  Fix
                </div>
                <pre tabindex="0" class="mt-1 overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ c.fix }}</code></pre>
              </div>
              <div class="min-w-0">
                <div class="text-xs font-medium text-muted-foreground">
                  Result after the fix
                </div>
                <pre tabindex="0" class="mt-1 overflow-x-auto rounded-lg border p-3 font-mono text-xs"><code>{{ c.fixResult }}</code></pre>
              </div>
            </div>
            <a :href="c.link.href" class="self-start text-sm font-medium underline underline-offset-4">
              Learn more: {{ c.link.label }}
            </a>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
