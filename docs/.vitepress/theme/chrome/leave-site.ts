/**
 * Dialog "keluar dari situs" (UI-11.6, permintaan pemilik 28 Okt 2026): logika
 * murni untuk memutuskan apakah sebuah klik tautan meninggalkan kliping.pro.
 */

export const LEAVE_SITE_KEY = 'kliping:v1:leave-site'

/** Host yang dianggap situs ini sendiri, di samping asal halaman yang sedang dibuka. */
const OWN_HOSTS = new Set(['kliping.pro', 'www.kliping.pro'])

/**
 * Alamat tujuan bila tautan membawa pembaca ke situs lain; `undefined` bila
 * tetap di situs ini, bukan http(s) (mailto:, tel:, javascript:), atau tidak sah.
 */
export function externalTarget(href: string | null | undefined, origin: string): URL | undefined {
  if (!href)
    return undefined
  let url: URL
  try {
    url = new URL(href, origin)
  }
  catch {
    return undefined
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:')
    return undefined
  if (url.origin === new URL(origin).origin || OWN_HOSTS.has(url.hostname))
    return undefined
  return url
}

/** Klik yang ditangani peramban sendiri (klik kanan/tengah) tidak dicegat. */
export function isPlainActivation(event: Pick<MouseEvent, 'button' | 'defaultPrevented'>): boolean {
  return event.button === 0 && !event.defaultPrevented
}

/** Pembaca yang memilih "Don't ask again" tidak ditanya lagi di peramban ini. */
export function readSkip(raw: string | null): boolean {
  try {
    return JSON.parse(raw ?? '{}').skip === true
  }
  catch {
    return false
  }
}
