import { onBeforeUnmount } from 'vue'
import { useAnimate } from 'motion-v'
import { useReducedMotion } from '../design/useReducedMotion'
import { motionTokens } from '../design/motion'

export function usePageEntryMotion() {
  const [scope, animate] = useAnimate<HTMLElement>()
  const reducedMotion = useReducedMotion()
  let activeAnimation: { stop: () => void } | null = null

  function stop() {
    activeAnimation?.stop()
    activeAnimation = null
  }

  function reset(element = scope.value as HTMLElement | undefined) {
    stop()
    element?.style.removeProperty('transform')
  }

  function enter(element = scope.value as HTMLElement | undefined) {
    if (!element?.isConnected) return

    stop()
    element.style.removeProperty('transform')

    if (reducedMotion.value) {
      element.style.opacity = '1'
      return
    }

    const visibleOpacity = Number.parseFloat(getComputedStyle(element).opacity)
    activeAnimation = animate(element, {
      opacity: [Math.min(Math.max(Number.isFinite(visibleOpacity) ? visibleOpacity : 1, 0.88), 0.9), 1],
      transform: [`translateX(${motionTokens.distance.pageTransition}px)`, 'translateX(0px)'],
    }, {
      duration: motionTokens.duration.pageTransition,
      ease: motionTokens.easing.out,
    })
  }

  onBeforeUnmount(stop)

  return { scope, enter, reset }
}
