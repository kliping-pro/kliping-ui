import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'

/**
 * Penunjuk bersama untuk efek Home (UI-11.9): `spotlight-grid` dan `glow-bento`.
 * Posisi kursor diikuti dengan peredam, lalu ditulis sebagai `--px` / `--py`
 * (piksel, relatif terhadap tiap elemen sasaran) supaya CSS yang menggambar.
 */

const FRAME_MS = 1000 / 60

/**
 * Langkah peredam: `damping` 0 = langsung di sasaran, mendekati 1 = makin
 * lambat. Tidak bergantung laju bingkai (dihitung per 1/60 detik).
 */
export function damp(current: number, target: number, damping: number, dtMs: number): number {
  if (damping <= 0 || dtMs <= 0)
    return damping <= 0 ? target : current
  const next = target + (current - target) * damping ** (dtMs / FRAME_MS)
  return Math.abs(next - target) < 0.1 ? target : next
}

/** Titik layar relatif terhadap kotak sebuah elemen. */
export function localPoint(x: number, y: number, rect: Pick<DOMRect, 'left' | 'top'>) {
  return { x: x - rect.left, y: y - rect.top }
}

export function usePointerField(root: Ref<HTMLElement | undefined>, selector: string, damping: number) {
  /** Kursor sedang di atas wadah. */
  const lit = ref(false)
  let target = { x: 0, y: 0 }
  let current = { x: 0, y: 0 }
  let frame = 0
  let last = 0
  let reduced = false

  function paint() {
    for (const el of root.value?.querySelectorAll<HTMLElement>(selector) ?? []) {
      const p = localPoint(current.x, current.y, el.getBoundingClientRect())
      el.style.setProperty('--px', `${p.x}px`)
      el.style.setProperty('--py', `${p.y}px`)
    }
  }

  function tick(now: number) {
    const dt = last ? now - last : FRAME_MS
    last = now
    const d = reduced ? 0 : damping
    current = { x: damp(current.x, target.x, d, dt), y: damp(current.y, target.y, d, dt) }
    paint()
    frame = current.x === target.x && current.y === target.y ? 0 : requestAnimationFrame(tick)
  }

  function onMove(event: PointerEvent) {
    target = { x: event.clientX, y: event.clientY }
    if (!lit.value) {
      // Masuk: mulai tepat di kursor, tidak meluncur dari posisi lama.
      current = { ...target }
      lit.value = true
    }
    if (!frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    }
  }

  function onLeave() {
    lit.value = false
  }

  // Menggulir menggeser kartu di bawah kursor yang diam.
  function onScroll() {
    if (lit.value)
      paint()
  }

  onMounted(() => {
    reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    window.addEventListener('scroll', onScroll, { passive: true })
  })
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', onScroll)
  })

  return { lit, onMove, onLeave }
}
