import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Particles from './Particles.vue'

// jsdom tidak mengimplementasikan konteks 2D. Yang dipalsukan di sini hanya
// permukaan yang benar-benar dipakai komponennya; kalau ia memanggil sesuatu di
// luar daftar ini, ujinya gagal dengan galat yang menyebut namanya.
function fakeContext() {
  return {
    clearRect: vi.fn(),
    translate: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    setTransform: vi.fn(),
    fillStyle: '',
  }
}

let context: ReturnType<typeof fakeContext>
let disconnectCalled = 0

beforeEach(() => {
  context = fakeContext()
  disconnectCalled = 0

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as unknown as CanvasRenderingContext2D)

  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {
      disconnectCalled += 1
    }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('particles', () => {
  it('menggambar sebanyak quantity saat dipasang', () => {
    mount(Particles, { props: { quantity: 12 } })
    expect(context.arc).toHaveBeenCalledTimes(12)
  })

  // Ini yang paling penting dari seluruh komponen ini. Di sumbernya gelung
  // rAF-nya memanggil dirinya sendiri selamanya dan tidak pernah dibatalkan:
  // berpindah halaman meninggalkannya tetap berjalan, menggambar ke kanvas yang
  // sudah tidak ada di dokumen.
  it('menghentikan gelung animasinya saat dilepas', () => {
    const cancel = vi.spyOn(globalThis, 'cancelAnimationFrame')

    const wrapper = mount(Particles)
    wrapper.unmount()

    expect(cancel).toHaveBeenCalledTimes(1)
  })

  it('melepas pendengar tetikus dan pengamat ukurannya saat dilepas', () => {
    const unmount = vi.spyOn(window, 'removeEventListener')

    const wrapper = mount(Particles)
    wrapper.unmount()

    expect(unmount).toHaveBeenCalledWith('mousemove', expect.any(Function))
    expect(disconnectCalled).toBe(1)
  })

  it('mengubah warna tanpa menjalankan gelung kedua', async () => {
    const request = vi.spyOn(globalThis, 'requestAnimationFrame')

    const wrapper = mount(Particles, { props: { color: '#ffffff' } })
    const before = request.mock.calls.length

    await wrapper.setProps({ color: '#ff0000' })

    // Warna barunya cuma dicatat; gelungnya yang sudah berjalan tidak digandakan.
    expect(request.mock.calls.length).toBe(before)
  })

  it('meneruskan warna CSS apa pun apa adanya', () => {
    // Kegelapan partikel diatur lewat globalAlpha, jadi warnanya tidak perlu
    // diurai: hex tiga digit, oklch(), dan nama warna sama-sama berlaku.
    for (const color of ['#f00', 'oklch(0.7 0.1 200)', 'tomato']) {
      const wrapper = mount(Particles, { props: { color, quantity: 1 } })
      expect(context.fillStyle).toBe(color)
      wrapper.unmount()
    }
  })

  it('tanpa color memakai warna teks wadahnya', () => {
    mount(Particles, { props: { quantity: 1 }, attrs: { style: 'color: rgb(22, 22, 21)' } })
    expect(context.fillStyle).toBe('rgb(22, 22, 21)')
  })
})
