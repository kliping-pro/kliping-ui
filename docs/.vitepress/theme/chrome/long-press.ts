/**
 * Penjaga tekan lama untuk menu konteks di layar sentuh (UI-7.7).
 *
 * Reka membuka menu setelah jari ditahan 700 ms; saat jari diangkat, sebagian
 * peramban tetap mengirim `click` ke baris/kartu di bawahnya — menu langsung
 * tertutup dan halamannya terbuka. Klik pertama setelah menu terbuka dari
 * sentuhan dibuang; tanda itu dihapus oleh `pointerdown` berikutnya, jadi klik
 * biasa (dan menu dari mouse / keyboard) tidak kena.
 */
export function useLongPressGuard() {
  let touch = false
  let swallow = false
  return {
    /** Pasang di `@update:open` ContextMenu. */
    onOpen: (open: boolean) => {
      if (open && touch)
        swallow = true
    },
    /** Pasang di `@pointerdown.capture` pemicu. */
    onPointerDown: (event: PointerEvent) => {
      touch = event.pointerType === 'touch' || event.pointerType === 'pen'
      swallow = false
    },
    /**
     * Pasang di `@touchend.capture` pemicu: membatalkan `touchend` mencegah
     * peramban membuat mousedown/mouseup/click tiruan dari sentuhan itu.
     */
    onTouchEnd: (event: TouchEvent) => {
      if (swallow && event.cancelable)
        event.preventDefault()
    },
    /** Pasang di `@click.capture` pemicu (cadangan bila `touchend` tidak bisa dibatalkan). */
    onClick: (event: MouseEvent) => {
      if (!swallow)
        return
      swallow = false
      event.preventDefault()
      event.stopPropagation()
    },
  }
}
