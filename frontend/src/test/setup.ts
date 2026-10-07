import { afterEach, beforeEach, vi } from 'vitest'
import { config } from '@vue/test-utils'

config.global.stubs = {
  RouterLink: {
    template: '<a :href="typeof to === \'string\' ? to : \'#\'"><slot /></a>',
    props: ['to'],
  },
  RouterView: true,
}

beforeEach(() => {
  if (document.getElementById('app')) return
  const app = document.createElement('div')
  app.id = 'app'
  document.body.append(app)
})

if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  })
}

if (typeof globalThis.IntersectionObserver === 'undefined') {
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    configurable: true,
    writable: true,
    value: class {
      constructor(_callback: IntersectionObserverCallback, _options?: IntersectionObserverInit) {}
      observe(_target: Element) {}
      unobserve(_target: Element) {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] { return [] }
    },
  })
}

if (!HTMLElement.prototype.requestFullscreen) {
  HTMLElement.prototype.requestFullscreen = vi.fn().mockResolvedValue(undefined)
}

if (!document.exitFullscreen) {
  document.exitFullscreen = vi.fn().mockResolvedValue(undefined)
}

if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = vi.fn()
}

afterEach(() => {
  document.body.style.overflow = ''
  document.body.innerHTML = ''
})
