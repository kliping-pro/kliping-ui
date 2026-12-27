/**
 * Pop-out feed `/explore` untuk vibe coding (KLIPING-ROADMAP-UI.md › UI-6):
 * jendela kecil yang mengambang di atas editor, tanpa Alt+Tab.
 *
 * - Chrome/Edge desktop: **Document Picture-in-Picture** — selalu di atas.
 *   Jendelanya kosong saat dibuat; isinya satu iframe ke `/explore/pop`
 *   (halaman ringkas tanpa header), jadi tidak perlu menyalin DOM & CSS.
 * - Peramban lain: jendela popup biasa ke alamat yang sama (tidak selalu di atas).
 *
 * Tab utama diberi nama `kliping-main`: tautan "Open docs" di pop-out memakai
 * `target="kliping-main"`, jadi dokumentasi terbuka di tab utama, bukan di jendela
 * kecil. Saved tetap sinkron lewat `localStorage` (event `storage`).
 */
export const MAIN_WINDOW_NAME = 'kliping-main'
export const POP_OUT_SIZE = { width: 420, height: 760 } as const

interface DocumentPictureInPicture {
  requestWindow: (options: { width: number, height: number }) => Promise<Window>
  window: Window | null
}

export type PopOutMode = 'picture-in-picture' | 'popup'

export function popOutMode(win: Window): PopOutMode {
  return 'documentPictureInPicture' in win ? 'picture-in-picture' : 'popup'
}

/** Membuka pop-out berisi `url` (sudah lengkap dengan base). Mengembalikan jendelanya, atau null bila diblokir. */
export async function openPopOut(win: Window, url: string, title: string): Promise<Window | null> {
  win.name = MAIN_WINDOW_NAME
  if (popOutMode(win) === 'picture-in-picture') {
    const pip = (win as unknown as { documentPictureInPicture: DocumentPictureInPicture }).documentPictureInPicture
    // Satu pop-out saja: membuka lagi menutup yang lama.
    pip.window?.close()
    const pop = await pip.requestWindow({ ...POP_OUT_SIZE })
    const doc = pop.document
    doc.title = title
    const style = doc.createElement('style')
    style.textContent = 'html,body{margin:0;height:100%;overflow:hidden}iframe{display:block;width:100%;height:100%;border:0}'
    doc.head.append(style)
    const frame = doc.createElement('iframe')
    frame.src = url
    frame.title = title
    frame.allow = 'clipboard-write'
    doc.body.append(frame)
    return pop
  }
  return win.open(url, 'kliping-explore-pop', `popup,width=${POP_OUT_SIZE.width},height=${POP_OUT_SIZE.height}`)
}
