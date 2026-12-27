import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CrudPageDemo from './CrudPageDemo.vue'

// Resep CRUD agen (`llms/recipes/crud-page.md`) menyisipkan demo ini — uji ini
// memastikan alurnya benar-benar jalan: muat → cari → validasi → tambah → hapus.
async function mounted() {
  vi.useFakeTimers()
  const wrapper = mount(CrudPageDemo, { attachTo: document.body })
  expect(wrapper.find('[aria-label="Loading items"]').exists()).toBe(true)
  await vi.advanceTimersByTimeAsync(500)
  await flushPromises()
  return wrapper
}
const rows = () => document.querySelectorAll('tbody tr')
const button = (name: string) => [...document.querySelectorAll('button')].find(b => b.textContent?.trim() === name)!

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('crud page recipe', () => {
  it('loads, then filters by the search box', async () => {
    const wrapper = await mounted()
    expect(rows()).toHaveLength(3)
    await wrapper.find('input[type="search"]').setValue('beta')
    expect(rows()).toHaveLength(1)
    await wrapper.find('input[type="search"]').setValue('nothing like this')
    expect(document.querySelector('tbody')!.textContent).toContain('Nothing matches the filter.')
  })

  it('validates, then adds an item from the dialog', async () => {
    const wrapper = await mounted()
    button('New item').click()
    await flushPromises()
    const form = document.querySelector<HTMLFormElement>('#item-form')!
    form.requestSubmit()
    await flushPromises()
    expect(document.querySelector('#item-title-error')!.textContent).toContain('Enter a title.')
    expect(document.querySelector('#item-title')!.getAttribute('aria-invalid')).toBe('true')

    const title = document.querySelector<HTMLInputElement>('#item-title')!
    title.value = 'Ship the recipe'
    title.dispatchEvent(new Event('input'))
    await flushPromises()
    form.requestSubmit()
    await vi.advanceTimersByTimeAsync(500)
    await flushPromises()
    expect(rows()).toHaveLength(4)
    expect(rows()[0].textContent).toContain('Ship the recipe')
    wrapper.unmount()
  })

  it('shows the empty state once the last item is deleted', async () => {
    const wrapper = await mounted()
    const vm = wrapper.vm as unknown as { deleting: unknown, items: unknown[] }
    for (let i = 0; i < 3; i++) {
      vm.deleting = vm.items[0]
      await flushPromises()
      button('Delete').click()
      await flushPromises()
    }
    expect(document.body.textContent).toContain('No items yet')
    expect(wrapper.find('table').exists()).toBe(false)
  })
})
