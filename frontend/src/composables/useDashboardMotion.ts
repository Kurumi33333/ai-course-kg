import { useAnimate } from 'motion-v'
import { useReducedMotion } from './useReducedMotion'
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
    animate(target, { y: hovered && !reducedMotion.value ? motionTokens.hover.card.y : 0 },
      reducedMotion.value ? { duration: 0 } : motionTokens.spring.smooth)
  }

  function pressButton(event: PointerEvent, pressed: boolean) {
    if (pressed && event.button !== 0) return
    const target = event.currentTarget
    if (!(target instanceof HTMLElement) || target.matches(':disabled, [aria-disabled="true"]')) return
    animate(target, { scale: pressed && !reducedMotion.value ? motionTokens.press.button.scale : 1 },
      reducedMotion.value ? { duration: 0 } : pressed ? motionTokens.spring.buttonPress : motionTokens.spring.buttonRelease)
  }

  function hoverArrow(event: PointerEvent, hovered: boolean) {
    if (event.pointerType !== 'mouse') return
    const target = event.currentTarget
    if (!(target instanceof HTMLElement)) return
    const arrow = target.querySelector<SVGElement>('[data-motion-arrow]')
    if (!arrow) return
    animate(arrow, { x: hovered && !reducedMotion.value ? motionTokens.hover.arrow.x : 0 },
      reducedMotion.value ? { duration: 0 } : motionTokens.spring.snappy)
  }

  return { scope, bindScope, hoverCard, pressButton, hoverArrow }
}
