/**
 * Customize di halaman komponen (UI-11.10) — logika murni: kontrol prop dari
 * data API Reference (vue-component-meta, `generate:api`) dan potongan kode
 * yang mengikuti pilihan pembaca.
 */

export interface PropMeta {
  name: string
  type: string
  default?: string
}

export type ControlValue = string | number | boolean

export interface Control {
  name: string
  kind: 'select' | 'boolean' | 'number' | 'text'
  options?: string[]
  default: ControlValue
}

const BARE = / \| (?:undefined|null)/g

/** Kontrol untuk satu prop, atau null bila tipenya tidak bisa diatur dengan kontrol sederhana. */
export function controlOf(prop: PropMeta): Omit<Control, 'default'> | null {
  const type = prop.type.replace(BARE, '').trim()
  const parts = type.split(' | ')
  if (parts.length > 1 && parts.every(p => /^"[^"]*"$/.test(p)))
    return { name: prop.name, kind: 'select', options: parts.map(p => p.slice(1, -1)) }
  if (type === 'boolean')
    return { name: prop.name, kind: 'boolean' }
  if (type === 'number')
    return { name: prop.name, kind: 'number' }
  if (type === 'string')
    return { name: prop.name, kind: 'text' }
  return null
}

/** Nilai bawaan dari meta (`"outline"`, `true`, `3`), dengan cadangan per jenis kontrol. */
function defaultOf(control: Omit<Control, 'default'>, raw?: string): ControlValue {
  const value = raw?.trim()
  if (control.kind === 'boolean')
    return value === 'true'
  if (control.kind === 'number')
    return value !== undefined && !Number.isNaN(Number(value)) ? Number(value) : 0
  if (value && /^["'].*["']$/.test(value))
    return value.slice(1, -1)
  if (control.kind === 'select')
    return control.options!.includes('default') ? 'default' : control.options![0]
  return ''
}

export interface CustomizeConfig {
  /** Prop yang ditawarkan, berurutan. */
  props: string[]
  /** Kontrol tambahan yang bukan prop komponen (atribut bawaan: `disabled`, `placeholder`). */
  extra?: Control[]
  /** Bawaan yang lebih berguna untuk pratinjau daripada bawaan komponennya. */
  defaults?: Record<string, ControlValue>
}

export function controlsFor(meta: readonly PropMeta[], config: CustomizeConfig): Control[] {
  const out: Control[] = []
  for (const name of config.props) {
    const prop = meta.find(p => p.name === name)
    const control = prop && controlOf(prop)
    if (control)
      out.push({ ...control, default: config.defaults?.[name] ?? defaultOf(control, prop.default) })
  }
  return [...out, ...(config.extra ?? []).map(c => ({ ...c, default: config.defaults?.[c.name] ?? c.default }))]
}

const kebab = (s: string) => s.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)

/** Atribut template untuk nilai yang berbeda dari bawaannya. */
export function attributes(controls: readonly Control[], values: Readonly<Record<string, ControlValue>>, baseline: Readonly<Record<string, ControlValue>> = {}): string[] {
  const out: string[] = []
  for (const c of controls) {
    const value = values[c.name] ?? c.default
    const base = c.name in baseline ? baseline[c.name] : c.kind === 'boolean' ? false : undefined
    if (value === base || (c.kind === 'text' && value === ''))
      continue
    const name = kebab(c.name)
    if (c.kind === 'boolean')
      out.push(value ? name : `:${name}="false"`)
    else if (c.kind === 'number')
      out.push(`:${name}="${value}"`)
    else
      out.push(`${name}="${String(value).replace(/"/g, '&quot;')}"`)
  }
  return out
}

/** Potongan kode komponen dengan pilihan pembaca — satu baris bila pendek. */
export function snippet(tag: string, attrs: readonly string[], slot?: string): string {
  const open = attrs.length > 2 ? `<${tag}\n${attrs.map(a => `  ${a}`).join('\n')}\n` : `<${tag}${attrs.map(a => ` ${a}`).join('')}`
  if (!slot)
    return `${open}${attrs.length > 2 ? '' : ' '}/>`
  return `${open}>${attrs.length > 2 ? '\n  ' : ''}${slot}${attrs.length > 2 ? '\n' : ''}</${tag}>`
}
