<script setup lang="ts">
import type { DrillMode, Progress, RetypeCheck } from './drill-logic'
import type { Flashcard } from './flashcards-logic'
import { computed, onMounted, ref, shallowRef } from 'vue'
import { DRILL_PREDICT, DRILL_WRITE } from './drill'
import {
  buildChoices,
  buildSession,
  checkCloze,
  checkMustWords,
  checkRetype,
  choosable,
  choosePool,
  clozeTarget,
  grade,
  isoDate,
  maskExample,
  MODES,
  modeStats,
  progressKey,
  retypeable,
  shuffle,
} from './drill-logic'
import { FLASHCARDS } from './flashcards'

/**
 * SQL Drill: tujuh mode latihan dengan ulang berjarak. Progres disimpan di
 * localStorage peramban ini saja; tanpa penyimpanan (mode privat) latihan
 * tetap berjalan, hanya tidak diingat.
 */

const STORAGE_KEY = 'kliping-sql-drill:v1'
const SESSION_SIZE = 10

const cards = new Map(FLASHCARDS.map(c => [c.id, c]))
const predicts = new Map(DRILL_PREDICT.map(q => [q.id, q]))
const tasks = new Map(DRILL_WRITE.map(t => [t.id, t]))
const traps = FLASHCARDS.filter(c => c.group === 'traps')

const pools: Record<DrillMode, string[]> = {
  recall: FLASHCARDS.map(c => c.id),
  retype: FLASHCARDS.filter(retypeable).map(c => c.id),
  cloze: FLASHCARDS.filter(c => clozeTarget(c)).map(c => c.id),
  choose: FLASHCARDS.filter(choosable).map(c => c.id),
  predict: DRILL_PREDICT.map(q => q.id),
  spot: traps.map(c => c.id),
  write: DRILL_WRITE.map(t => t.id),
}

const mode = ref<DrillMode>('recall')
const progress = shallowRef<Progress>({})
const today = ref('')
const storageOk = ref(true)

onMounted(() => {
  today.value = isoDate(new Date())
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    progress.value = raw ? JSON.parse(raw) : {}
  }
  catch {
    storageOk.value = false
  }
})

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress.value))
  }
  catch {
    storageOk.value = false
  }
}

const stats = computed(() => Object.fromEntries(MODES.map(m => [m.id, today.value ? modeStats(m.id, pools[m.id], progress.value, today.value) : null])))
const modeInfo = computed(() => MODES.find(m => m.id === mode.value)!)

// ── Sesi ──────────────────────────────────────────────────────────
type Phase = 'choose' | 'ask' | 'summary'
const phase = ref<Phase>('choose')
const queue = ref<string[]>([])
const pos = ref(0)
const answered = ref(false)
const correct = ref<boolean | null>(null)
const score = ref({ right: 0, wrong: 0 })
const repeated = new Set<string>()
const nothingDue = ref(false)

// Keadaan per soal.
const choices = ref<string[]>([])
const picked = ref<string | null>(null)
const typed = ref('')
const revealed = ref(false)
const retypeHidden = ref(false)
const retypeResult = ref<RetypeCheck | null>(null)

const currentId = computed(() => queue.value[pos.value])
const card = computed<Flashcard | undefined>(() => cards.get(currentId.value))
const predict = computed(() => predicts.get(currentId.value))
const task = computed(() => tasks.get(currentId.value))
const target = computed(() => card.value ? clozeTarget(card.value) : null)
const masked = computed(() => card.value && target.value ? maskExample(card.value, target.value) : '')
const mustCheck = computed(() => task.value ? checkMustWords(task.value.must, typed.value) : [])

function start(practiceAnyway = false) {
  const ids = pools[mode.value]
  const session = practiceAnyway
    ? shuffle(ids).slice(0, SESSION_SIZE)
    : buildSession(mode.value, ids, progress.value, today.value, SESSION_SIZE)
  nothingDue.value = session.length === 0
  if (!session.length)
    return
  queue.value = session
  pos.value = 0
  score.value = { right: 0, wrong: 0 }
  repeated.clear()
  phase.value = 'ask'
  prepare()
}

function prepare() {
  answered.value = false
  correct.value = null
  picked.value = null
  typed.value = ''
  revealed.value = false
  retypeHidden.value = false
  retypeResult.value = null
  if (mode.value === 'choose' && card.value)
    choices.value = buildChoices(card.value.front, choosePool(card.value, FLASHCARDS))
  else if (mode.value === 'spot' && card.value)
    choices.value = buildChoices(card.value.front, traps.map(t => t.front))
  else if (mode.value === 'predict' && predict.value)
    choices.value = shuffle(predict.value.options)
  else
    choices.value = []
}

function record(ok: boolean) {
  const key = progressKey(mode.value, currentId.value)
  progress.value = { ...progress.value, [key]: grade(progress.value[key], ok, today.value) }
  save()
  answered.value = true
  correct.value = ok
  if (ok) {
    score.value.right++
  }
  else {
    score.value.wrong++
    // Yang salah muncul sekali lagi di akhir sesi ini.
    if (!repeated.has(currentId.value)) {
      repeated.add(currentId.value)
      queue.value = [...queue.value, currentId.value]
    }
  }
}

function next() {
  if (pos.value + 1 >= queue.value.length) {
    phase.value = 'summary'
    return
  }
  pos.value++
  prepare()
}

function pick(option: string) {
  if (answered.value)
    return
  picked.value = option
  const right = mode.value === 'predict' ? predict.value!.answer : card.value!.front
  record(option === right)
}

function selfGrade(ok: boolean) {
  record(ok)
  if (mode.value === 'recall')
    next()
}

function checkTyped() {
  if (mode.value === 'retype' && card.value) {
    retypeResult.value = checkRetype(card.value.example, typed.value)
    record(retypeResult.value.ok)
  }
  else if (mode.value === 'cloze' && target.value) {
    record(checkCloze(target.value, typed.value))
  }
}

function backToModes() {
  phase.value = 'choose'
  nothingDue.value = false
}

function resetProgress() {
  // eslint-disable-next-line no-alert
  if (!window.confirm('Reset your SQL Drill progress on this browser?'))
    return
  progress.value = {}
  save()
}

const choiceClass = (option: string) => {
  if (!answered.value)
    return 'border-border hover:bg-accent'
  const right = mode.value === 'predict' ? predict.value?.answer : card.value?.front
  if (option === right)
    return 'border-foreground bg-pill font-medium'
  if (option === picked.value)
    return 'border-border line-through opacity-70'
  return 'border-border opacity-60'
}
</script>

<template>
  <section class="not-prose my-6 flex flex-col gap-4" aria-label="SQL drill">
    <!-- Pilih mode -->
    <div v-if="phase === 'choose'" class="flex flex-col gap-4">
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Drill mode">
        <button
          v-for="(m, i) in MODES"
          :key="m.id"
          type="button"
          role="radio"
          :aria-checked="mode === m.id"
          class="kliping-card flex flex-col gap-1 p-3 text-left"
          :data-active="mode === m.id || undefined"
          :class="mode === m.id && 'bg-pill'"
          @click="mode = m.id; nothingDue = false"
        >
          <span class="text-sm font-medium">{{ i + 1 }}. {{ m.label }}</span>
          <span class="text-xs text-muted-foreground">{{ m.hint }}</span>
          <span class="text-xs tabular-nums text-muted-foreground">
            <template v-if="stats[m.id]">
              {{ stats[m.id]!.due }} due · {{ stats[m.id]!.fresh }} new · {{ stats[m.id]!.mastered }} mastered
            </template>
            <template v-else>{{ pools[m.id].length }} items</template>
          </span>
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="h-8 rounded-md border bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50" :disabled="!today" @click="start()">
          Start: {{ modeInfo.label }}
        </button>
        <span v-if="!storageOk" class="text-xs text-muted-foreground">This browser is not saving progress (private mode?). You can still practise.</span>
      </div>
      <div v-if="nothingDue" class="kliping-card flex flex-col gap-2 p-4 text-sm" role="status">
        <div>Nothing is due in this mode today, and you have seen every item. Come back tomorrow, or practise anyway — extra rounds still count.</div>
        <button type="button" class="h-8 self-start rounded-md border px-3 hover:bg-accent" @click="start(true)">
          Practise anyway
        </button>
      </div>
    </div>

    <!-- Soal -->
    <div v-else-if="phase === 'ask'" class="flex flex-col gap-3">
      <div class="flex items-center gap-2 text-xs text-muted-foreground">
        <span class="font-medium text-foreground">{{ modeInfo.label }}</span>
        <span class="tabular-nums">{{ pos + 1 }} / {{ queue.length }}</span>
        <span class="ml-auto tabular-nums">✓ {{ score.right }} · ✗ {{ score.wrong }}</span>
        <button type="button" class="rounded-md border px-2 py-1 hover:bg-accent" @click="backToModes">
          Stop
        </button>
      </div>

      <div class="kliping-card flex flex-col gap-3 p-4 text-sm">
        <!-- 1. Kartu bolak-balik -->
        <template v-if="mode === 'recall' && card">
          <div class="text-xs text-muted-foreground">
            What does it do, when do you use it, and what is the trap?
          </div>
          <div :class="card.group === 'traps' ? 'text-base font-medium' : 'font-mono text-base font-medium'">
            {{ card.front }}
          </div>
          <button v-if="!revealed" type="button" class="h-8 self-start rounded-md border px-3 hover:bg-accent" @click="revealed = true">
            Show answer
          </button>
          <template v-else>
            <div>{{ card.what }}</div>
            <div v-if="card.when" class="text-muted-foreground">
              When: {{ card.when }}
            </div>
            <div v-if="card.trap">
              ⚠️ {{ card.trap }}
            </div>
            <pre tabindex="0" class="overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ card.example }}</code></pre>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="selfGrade(true)">
                I knew it
              </button>
              <button type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="selfGrade(false)">
                Not yet
              </button>
            </div>
          </template>
        </template>

        <!-- 2. Ketik ulang -->
        <template v-else-if="mode === 'retype' && card">
          <div class="text-xs text-muted-foreground">
            {{ retypeHidden ? 'Type the query from memory. Spaces and keyword case do not matter; text inside quotes does.' : 'Read the query. When you are ready, hide it and type it back.' }}
          </div>
          <pre v-if="!retypeHidden || answered" class="overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ card.example }}</code></pre>
          <button v-if="!retypeHidden" type="button" class="h-8 self-start rounded-md border px-3 hover:bg-accent" @click="retypeHidden = true">
            Hide and type
          </button>
          <form v-else-if="!answered" class="flex flex-col gap-2" @submit.prevent="checkTyped">
            <label class="sr-only" for="drill-retype">Your query</label>
            <textarea id="drill-retype" v-model="typed" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" class="border-input w-full rounded-md border bg-background p-2 font-mono text-base md:text-xs" />
            <button type="submit" class="h-8 self-start rounded-md border px-3 hover:bg-accent">
              Check
            </button>
          </form>
          <div v-if="answered && retypeResult && !retypeResult.ok" class="flex flex-col gap-1 font-mono text-xs">
            <div class="font-sans text-muted-foreground">
              First difference (normalised):
            </div>
            <div>expected: {{ retypeResult.expected.slice(0, retypeResult.at) }}<mark class="bg-pill text-foreground">{{ retypeResult.expected.slice(retypeResult.at, retypeResult.at + 12) || '(end)' }}</mark></div>
            <div>you typed: {{ retypeResult.typed.slice(0, retypeResult.at) }}<mark class="bg-pill text-foreground">{{ retypeResult.typed.slice(retypeResult.at, retypeResult.at + 12) || '(end)' }}</mark></div>
          </div>
        </template>

        <!-- 3. Isi yang kosong -->
        <template v-else-if="mode === 'cloze' && card">
          <div class="text-xs text-muted-foreground">
            Which keyword goes in the blank? Every blank is the same word.
          </div>
          <pre tabindex="0" class="overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ answered ? card.example : masked }}</code></pre>
          <form v-if="!answered" class="flex flex-wrap gap-2" @submit.prevent="checkTyped">
            <label class="sr-only" for="drill-cloze">Missing keyword</label>
            <input id="drill-cloze" v-model="typed" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" class="h-8 min-w-0 flex-1 border-input rounded-md border bg-background px-2 font-mono text-base md:text-sm">
            <button type="submit" class="h-8 rounded-md border px-3 hover:bg-accent">
              Check
            </button>
          </form>
          <div v-else class="font-mono text-xs">
            Answer: {{ target }}
          </div>
        </template>

        <!-- 4. Pilih senjata -->
        <template v-else-if="mode === 'choose' && card">
          <div class="text-xs text-muted-foreground">
            Which syntax does this?
          </div>
          <div class="text-base">
            {{ card.what }}
          </div>
          <div v-if="card.when" class="text-muted-foreground">
            Typical request: {{ card.when }}
          </div>
        </template>

        <!-- 5. Tebak hasil -->
        <template v-else-if="mode === 'predict' && predict">
          <div class="text-xs text-muted-foreground">
            What does PostgreSQL return? (Course data: employees, departments, orders.)
          </div>
          <pre tabindex="0" class="overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ predict.sql }}</code></pre>
        </template>

        <!-- 6. Cari kesalahan -->
        <template v-else-if="mode === 'spot' && card">
          <div class="text-xs text-muted-foreground">
            This runs without an error, but the answer is wrong. Which trap is it?
          </div>
          <pre tabindex="0" class="overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ card.example }}</code></pre>
          <pre tabindex="0" class="overflow-x-auto rounded-lg border p-3 font-mono text-xs"><code>{{ card.result }}</code></pre>
        </template>

        <!-- 7. Tulis dari nol -->
        <template v-else-if="mode === 'write' && task">
          <div class="text-xs text-muted-foreground">
            Write the whole query. The page cannot run it, so you compare with the key and judge it yourself.
          </div>
          <div class="text-base">
            “{{ task.ask }}”
          </div>
          <template v-if="!revealed">
            <label class="sr-only" for="drill-write">Your query</label>
            <textarea id="drill-write" v-model="typed" rows="7" spellcheck="false" autocapitalize="off" autocomplete="off" class="border-input w-full rounded-md border bg-background p-2 font-mono text-base md:text-xs" />
            <button type="button" class="h-8 self-start rounded-md border px-3 hover:bg-accent" @click="revealed = true">
              Compare with the key
            </button>
          </template>
          <template v-else>
            <div class="flex flex-wrap gap-2 text-xs">
              <span v-for="w in mustCheck" :key="w.word" class="rounded-full border px-2 py-0.5 font-mono" :class="w.found ? 'bg-pill' : 'opacity-70'">
                {{ w.found ? '✓' : '✗' }} {{ w.word }}
              </span>
            </div>
            <div class="text-xs text-muted-foreground">
              Keywords are a hint, not a verdict: a different correct query may use other words.
            </div>
            <div class="grid gap-3 md:grid-cols-2">
              <div class="min-w-0">
                <div class="text-xs font-medium text-muted-foreground">
                  Your query
                </div>
                <pre tabindex="0" class="mt-1 overflow-x-auto rounded-lg border p-3 font-mono text-xs"><code>{{ typed || '(empty)' }}</code></pre>
              </div>
              <div class="min-w-0">
                <div class="text-xs font-medium text-muted-foreground">
                  Key
                </div>
                <pre tabindex="0" class="mt-1 overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ task.key }}</code></pre>
              </div>
            </div>
            <div class="text-xs font-medium text-muted-foreground">
              Result of the key in PostgreSQL 16
            </div>
            <pre tabindex="0" class="overflow-x-auto rounded-lg border p-3 font-mono text-xs"><code>{{ task.result }}</code></pre>
            <div>{{ task.note }}</div>
            <div v-if="!answered" class="flex flex-wrap gap-2">
              <button type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="selfGrade(true)">
                Mine does the same
              </button>
              <button type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="selfGrade(false)">
                Mine is off
              </button>
            </div>
          </template>
        </template>

        <!-- Pilihan ganda (mode 4, 5, 6) -->
        <div v-if="choices.length" class="grid grid-cols-1 gap-2" role="group" aria-label="Choices">
          <button
            v-for="o in choices"
            :key="o"
            type="button"
            class="rounded-md border px-3 py-2 text-left"
            :class="[choiceClass(o), mode === 'spot' ? '' : 'font-mono text-xs']"
            :disabled="answered"
            @click="pick(o)"
          >
            {{ o }}
          </button>
        </div>

        <!-- Umpan balik -->
        <div v-if="answered && mode !== 'recall'" class="flex flex-col gap-2 border-t pt-3" role="status" aria-live="polite">
          <div class="font-medium">
            {{ correct ? '✓ Correct' : '✗ Not this time — it comes back at the end of this round and again tomorrow.' }}
          </div>
          <template v-if="mode === 'predict' && predict">
            <div>{{ predict.why }}</div>
            <a :href="predict.link.href" class="self-start underline underline-offset-4">Learn more: {{ predict.link.label }}</a>
          </template>
          <template v-else-if="mode === 'spot' && card">
            <div>{{ card.what }}</div>
            <div class="text-xs font-medium text-muted-foreground">
              Fix
            </div>
            <pre tabindex="0" class="overflow-x-auto rounded-md bg-(--code) p-3 font-mono text-xs text-(--code-foreground)"><code>{{ card.fix }}</code></pre>
            <pre tabindex="0" class="overflow-x-auto rounded-lg border p-3 font-mono text-xs"><code>{{ card.fixResult }}</code></pre>
            <a :href="card.link.href" class="self-start underline underline-offset-4">Learn more: {{ card.link.label }}</a>
          </template>
          <template v-else-if="mode === 'write' && task">
            <a :href="task.link.href" class="self-start underline underline-offset-4">Learn more: {{ task.link.label }}</a>
          </template>
          <template v-else-if="card">
            <div v-if="mode === 'choose'" class="font-mono">
              {{ card.front }}
            </div>
            <div v-if="card.trap">
              ⚠️ {{ card.trap }}
            </div>
            <a :href="card.link.href" class="self-start underline underline-offset-4">Learn more: {{ card.link.label }}</a>
          </template>
          <button type="button" class="h-8 self-start rounded-md border bg-primary px-3 text-primary-foreground" @click="next">
            {{ pos + 1 >= queue.length ? 'Finish' : 'Next' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Ringkasan -->
    <div v-else class="kliping-card flex flex-col gap-3 p-4 text-sm" role="status">
      <div class="text-base font-medium">
        Round finished: {{ modeInfo.label }}
      </div>
      <div class="tabular-nums">
        ✓ {{ score.right }} · ✗ {{ score.wrong }}
      </div>
      <div class="text-muted-foreground">
        Missed items come back tomorrow; the ones you got right come back later each time (3, 7, 14, then 30 days).
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="h-8 rounded-md border bg-primary px-3 text-primary-foreground" @click="start()">
          Another round
        </button>
        <button type="button" class="h-8 rounded-md border px-3 hover:bg-accent" @click="backToModes">
          Choose another mode
        </button>
      </div>
    </div>

    <div v-if="phase === 'choose'" class="text-xs text-muted-foreground">
      Progress is kept in this browser only.
      <button type="button" class="underline underline-offset-4" @click="resetProgress">
        Reset progress
      </button>
    </div>
  </section>
</template>
