import { useAnimate } from 'motion-v'
import { useReducedMotion } from '../design/useReducedMotion'
import { motionTokens } from '../design/motion'

export function useDashboardMotion() {
  const [scope, animate] = useAnimate<HTMLElement>()
  const reducedMotion = useReducedMotion()

  function bindScope(element: unknown) {
    scope.value = element as HTMLElement
  }

  function hoverCard(event: PointerEvent, hovered: boolean) {
    if (event.pointerType !== 'mouse') return
    const target = event.currentTarget
    if (!(target instanceof HTMLElement)) return
    animate(target, { y: hovered && !reducedMotion.value ? -motionTokens.distance.cardHover : 0 },
      reducedMotion.value ? { duration: 0 } : { duration: motionTokens.duration.quick, ease: motionTokens.easing.out })
  }

  function hoverArrow(event: PointerEvent, hovered: boolean) {
    if (event.pointerType !== 'mouse') return
    const target = event.currentTarget
    if (!(target instanceof HTMLElement)) return
    const arrow = target.querySelector<SVGElement>('[data-motion-arrow]')
    if (!arrow) return
    animate(arrow, { x: hovered && !reducedMotion.value ? motionTokens.distance.arrowHover : 0 },
      reducedMotion.value ? { duration: 0 } : { duration: motionTokens.duration.quick, ease: motionTokens.easing.out })
  }

  return { scope, bindScope, hoverCard, hoverArrow }
}
