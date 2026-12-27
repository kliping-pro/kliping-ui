import type { Component } from 'vue'
import type { CustomizeConfig } from './customize'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Toggle } from '@/components/ui/toggle'

/**
 * Komponen yang punya panel Customize (UI-11.10): yang bagian utamanya berdiri
 * sendiri dan propnya cukup diatur dengan kontrol sederhana. Komponen bertingkat
 * (Dialog, Select, …) tidak — contoh-contohnya di halaman lebih jujur.
 */
export interface CustomizeEntry extends CustomizeConfig {
  tag: string
  component: Component
  /** Isi slot bawaan, juga dipakai di potongan kode. */
  slot?: string
  /** Kelas pembungkus pratinjau (lebar input dan progress). */
  frame?: string
}

const disabled = { name: 'disabled', kind: 'boolean', default: false } as const

export const CUSTOMIZE: Record<string, CustomizeEntry> = {
  button: { tag: 'Button', component: Button, slot: 'Button', props: ['variant', 'size'], extra: [disabled], defaults: { variant: 'default', size: 'default' } },
  badge: { tag: 'Badge', component: Badge, slot: 'Badge', props: ['variant'], defaults: { variant: 'default' } },
  toggle: { tag: 'Toggle', component: Toggle, slot: 'Bold', props: ['variant', 'size', 'disabled'], defaults: { variant: 'default', size: 'default' } },
  switch: { tag: 'Switch', component: Switch, props: ['defaultValue', 'disabled'] },
  checkbox: { tag: 'Checkbox', component: Checkbox, props: ['disabled'] },
  progress: { tag: 'Progress', component: Progress, props: ['modelValue', 'max'], defaults: { modelValue: 40, max: 100 }, frame: 'w-full max-w-sm' },
  input: { tag: 'Input', component: Input, props: [], extra: [{ name: 'placeholder', kind: 'text', default: 'Email' }, disabled], frame: 'w-full max-w-sm' },
  textarea: { tag: 'Textarea', component: Textarea, props: [], extra: [{ name: 'placeholder', kind: 'text', default: 'Type your message here.' }, disabled], frame: 'w-full max-w-sm' },
}
