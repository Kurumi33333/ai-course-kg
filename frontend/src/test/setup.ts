import { afterEach, vi } from 'vitest'
import { config, enableAutoUnmount } from '@vue/test-utils'

config.global.stubs = {
  RouterLink: {
    template: '<a :href="typeof to === \'string\' ? to : \'#\'"><slot /></a>',
    props: ['to'],
  },
  RouterView: true,
}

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

if (!HTMLElement.prototype.requestFullscreen) {
  HTMLElement.prototype.requestFullscreen = vi.fn().mockResolvedValue(undefined)
}

if (!document.exitFullscreen) {
  document.exitFullscreen = vi.fn().mockResolvedValue(undefined)
}

if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = vi.fn()
}

// Use one hook so Teleport anchors still exist when components unmount.
// Clearing DOM first leaves Vue unable to clean up dialogs and listeners.
enableAutoUnmount((unmount) => {
  afterEach(() => {
    unmount()
    localStorage.clear()
    sessionStorage.clear()
    vi.useRealTimers()
    document.body.style.overflow = ''
    document.body.innerHTML = ''
  })
})
