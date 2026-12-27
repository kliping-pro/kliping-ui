import { withBase } from 'vitepress'
import { toast } from 'vue-sonner'
import { klipingAdd } from '../../kliping-command.mjs'
import { markdownCandidates } from './view-mode'
import { absoluteUrl } from './workspace-bus'

/**
 * Aksi salin/buka untuk satu halaman (menu tab dan menu pohon, UI-7.5): satu
 * tempat untuk Copy Link / Path / Command / as Markdown dan Open in Browser Tab.
 * `url` = pathname + query tanpa base (bentuk URL tab).
 */

export async function copy(text: string | Promise<string>, done: string) {
  try {
    // Safari hanya mengizinkan salin di dalam klik pengguna: isi yang masih
    // dimuat (Markdown) diberikan sebagai janji lewat ClipboardItem.
    if (typeof text !== 'string' && typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then(t => new Blob([t], { type: 'text/plain' })) })])
    }
    else {
      await navigator.clipboard.writeText(await text)
    }
    toast(done)
  }
  catch {
    toast('Could not copy to the clipboard')
  }
}

/** Markdown halaman: sumber pertama yang benar-benar Markdown (bukan halaman HTML cadangan server). */
export async function fetchMarkdown(url: string): Promise<string> {
  for (const candidate of markdownCandidates(url)) {
    try {
      const response = await fetch(withBase(candidate))
      if (response.ok && !(response.headers.get('content-type') ?? '').includes('text/html'))
        return await response.text()
    }
    catch {}
  }
  throw new Error(`No Markdown source for ${url}`)
}

export const pagePath = (url: string) => url.split(/[?#]/)[0]

export const copyLink = (url: string) => copy(absoluteUrl(withBase(url)), 'Link copied')
export const copyPath = (url: string) => copy(pagePath(url), 'Path copied')
export const copyCommand = (name: string) => copy(klipingAdd(name), 'Command copied')
export const copyMarkdown = (url: string) => copy(fetchMarkdown(url), 'Markdown copied')
export const openInBrowser = (url: string) => window.open(withBase(url), '_blank', 'noopener')
