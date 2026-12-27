import { ref } from 'vue'

/**
 * Dialog pencarian situs (Ctrl K) — dibagi supaya bagian lain bisa membukanya,
 * mis. tombol `+` di bilah tab workspace. Di server selalu tertutup.
 */
export const searchOpen = ref(false)
