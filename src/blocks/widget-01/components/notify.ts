// Notifikasi sistem opsional untuk widget (bukan pengganti bunyi): pengguna yang
// menyalakannya, izin diminta saat itu juga, dan notifikasi hanya muncul bila
// halaman tidak terlihat — saat terlihat, bunyi dan tampilan sudah cukup.
// Gagal aman: peramban tanpa Notification API (atau Chrome Android, yang butuh
// service worker) tidak memunculkan galat.

export type NotifyPermission = NotificationPermission | 'unsupported'

/** Whether this browser has the Notification API. */
export const notifySupported = () => typeof window !== 'undefined' && 'Notification' in window

/** The current permission, or `unsupported`. */
export const notifyPermission = (): NotifyPermission => (notifySupported() ? Notification.permission : 'unsupported')

/** A system notification is shown only when the user opted in, the browser allows it, and the page is hidden. */
export const shouldNotify = (enabled: boolean, permission: NotifyPermission, hidden: boolean) =>
  enabled && permission === 'granted' && hidden

/** Asks for permission once (only while it is still `default`) and returns the result. */
export async function requestNotify(): Promise<NotifyPermission> {
  if (!notifySupported())
    return 'unsupported'
  if (Notification.permission !== 'default')
    return Notification.permission
  try {
    return await Notification.requestPermission()
  }
  catch {
    return 'denied'
  }
}

/** Shows one notification; `tag` replaces an older one from the same widget. */
export function showNotification(title: string, body: string, tag: string) {
  try {
    // eslint-disable-next-line no-new
    new Notification(title, { body, tag })
  }
  catch {}
}

/** Message for the live region after the user tried to turn notifications on. */
export const notifyResult = (permission: NotifyPermission, on: string) =>
  permission === 'granted'
    ? on
    : permission === 'unsupported'
      ? 'This browser cannot show system notifications.'
      : 'Notifications are blocked in this browser\'s site settings.'
