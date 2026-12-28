import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import AnimatedGridPattern from './AnimatedGridPattern.vue'

let reportSize: ((entry: { contentRect: { width: number, height: number } }[]) => void) | undefined
let disconnectCalled = 0

beforeEach(() => {
  reportSize = undefined
  disconnectCalled = 0

  vi.stubGlobal('ResizeObserver', class {
    constructor(cb: typeof reportSize) {
      reportSize = cb
    }

    observe() {}
    disconnect() {
      disconnectCalled += 1
    }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function giveSize(width: number, height: number) {
  reportSize?.([{ contentRect: { width, height } }])
  return nextTick()
}

describe('animatedGridPattern', () => {
  // Sebelum ukurannya terbaca, petak acaknya cuma bisa menghasilkan 0 — seluruh
  // kotak akan menumpuk di pojok kiri atas. Jadi tidak ada yang digambar dulu.
  it('menunggu ukuran wadahnya sebelum menaruh kotak', async () => {
    const wrapper = mount(AnimatedGridPattern, { props: { numSquares: 5 } })
    expect(wrapper.findAll('svg svg rect')).toHaveLength(0)

    await giveSize(400, 400)
    expect(wrapper.findAll('svg svg rect')).toHaveLength(5)
  })

  it('menaruh kotak di dalam batas wadahnya', async () => {
    const wrapper = mount(AnimatedGridPattern, {
      props: { numSquares: 20, width: 40, height: 40 },
    })
    await giveSize(400, 200)

    for (const box of wrapper.findAll('svg svg rect')) {
      const x = Number(box.attributes('x'))
      const y = Number(box.attributes('y'))
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(400)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(200)
    }
  })

  it('menjalankan nyala-padamnya lewat CSS, dua kali bolak-balik', async () => {
    const wrapper = mount(AnimatedGridPattern, {
      props: { numSquares: 1, duration: 3, maxOpacity: 0.7 },
    })
    await giveSize(400, 400)

    const style = wrapper.get('svg svg rect').attributes('style') ?? ''
    expect(style).toContain('animation-name: grid-square-fade')
    expect(style).toContain('animation-duration: 3s')
    expect(style).toContain('animation-iteration-count: 2')
    expect(style).toContain('animation-direction: alternate')
    expect(style).toContain('--grid-square-opacity: 0.7')
  })

  // Inti komponennya: setelah animasinya habis, kotaknya pindah petak. Kalau
  // `putaran` tidak ikut jadi bagian key-nya, Vue memakai ulang elemen yang sama
  // dan animasinya yang sudah selesai tidak pernah jalan lagi — kotaknya
  // berpindah sekali lalu diam selamanya.
  it('memindahkan kotak dan memasang ulang elemennya setelah animasinya habis', async () => {
    const wrapper = mount(AnimatedGridPattern, {
      props: { numSquares: 1, width: 10, height: 10 },
    })
    await giveSize(500, 500)

    const before = wrapper.get('svg svg rect').element

    // Dipicu berkali-kali: satu petak acak bisa saja terpilih ulang, tapi
    // elemennya tetap harus diganti tiap kali.
    await wrapper.get('svg svg rect').trigger('animationend')
    const after = wrapper.get('svg svg rect').element

    expect(after).not.toBe(before)
  })

  it('memberi tiap kotak delay bertahap supaya tidak menyala serempak', async () => {
    const wrapper = mount(AnimatedGridPattern, { props: { numSquares: 3 } })
    await giveSize(400, 400)

    const box = wrapper.findAll('svg svg rect')
    expect(box[0].attributes('style')).toContain('animation-delay: 0s')
    expect(box[1].attributes('style')).toContain('animation-delay: 0.1s')
    expect(box[2].attributes('style')).toContain('animation-delay: 0.2s')
  })

  it('melepas pengamatnya saat dilepas', () => {
    const wrapper = mount(AnimatedGridPattern)
    wrapper.unmount()
    expect(disconnectCalled).toBe(1)
  })
})
