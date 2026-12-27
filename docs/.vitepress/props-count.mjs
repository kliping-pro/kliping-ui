/**
 * Plugin markdown-it situs (UI-11.10): di atas tiap tabel prop API Reference
 * (kolom pertama "Prop") ditulis jumlahnya — "4 properties". Hanya di situs:
 * dokumen agen (`llms/`) membaca sumber markdown-nya, jadi tidak ikut berubah.
 */
export function propsCount(md) {
  md.core.ruler.push('kliping_props_count', (state) => {
    const tokens = state.tokens
    for (let i = tokens.length - 1; i >= 0; i--) {
      if (tokens[i].type !== 'table_open')
        continue
      const firstHeader = tokens.slice(i, i + 6).find(t => t.type === 'inline')
      if (firstHeader?.content.trim() !== 'Prop')
        continue
      // Baris isi = `tr` sesudah `tbody` (baris judul di `thead` tidak dihitung).
      let body = 0
      let inBody = false
      for (let j = i; j < tokens.length && tokens[j].type !== 'table_close'; j++) {
        if (tokens[j].type === 'tbody_open')
          inBody = true
        else if (inBody && tokens[j].type === 'tr_open')
          body++
      }
      const count = new state.Token('html_block', '', 0)
      count.content = `<p class="kliping-props-count">${body} ${body === 1 ? 'property' : 'properties'}</p>\n`
      tokens.splice(i, 0, count)
    }
  })
}
