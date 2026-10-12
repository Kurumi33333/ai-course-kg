import type { Directive } from 'vue'

type PointerSpotlightHandlers = {
  handleMove: (event: PointerEvent) => void
  handleLeave: () => void
  handleMotionPreferenceChange: () => void
  motionPreference: MediaQueryList
}

const handlersByElement = new WeakMap<HTMLElement, PointerSpotlightHandlers>()

function deactivate(element: HTMLElement) {
  element.dataset.pointerSpotlightActive = 'false'
}

export const vPointerSpotlight: Directive<HTMLElement> = {
  mounted(element) {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMove = (event: PointerEvent) => {
      if (motionPreference.matches || event.pointerType === 'touch') {
        deactivate(element)
        return
      }

      const bounds = element.getBoundingClientRect()
      if (!bounds.width || !bounds.height) return

      element.style.setProperty('--pointer-spotlight-x', `${event.clientX - bounds.left}px`)
      element.style.setProperty('--pointer-spotlight-y', `${event.clientY - bounds.top}px`)
      element.dataset.pointerSpotlightActive = 'true'
    }
    const handleLeave = () => deactivate(element)
    const handleMotionPreferenceChange = () => {
      if (motionPreference.matches) deactivate(element)
    }

    element.dataset.pointerSpotlight = 'true'
    deactivate(element)
    element.addEventListener('pointermove', handleMove, { passive: true })
    element.addEventListener('pointerleave', handleLeave)
    motionPreference.addEventListener('change', handleMotionPreferenceChange)
    handlersByElement.set(element, {
      handleMove,
      handleLeave,
      handleMotionPreferenceChange,
      motionPreference,
    })
  },

  beforeUnmount(element) {
    const handlers = handlersByElement.get(element)
    if (!handlers) return

    element.removeEventListener('pointermove', handlers.handleMove)
    element.removeEventListener('pointerleave', handlers.handleLeave)
    handlers.motionPreference.removeEventListener('change', handlers.handleMotionPreferenceChange)
    delete element.dataset.pointerSpotlight
    delete element.dataset.pointerSpotlightActive
    element.style.removeProperty('--pointer-spotlight-x')
    element.style.removeProperty('--pointer-spotlight-y')
    handlersByElement.delete(element)
  },
}
