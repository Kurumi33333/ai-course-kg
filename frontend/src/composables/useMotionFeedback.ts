import { useAnimate } from 'motion-v'
import { useReducedMotion } from './useReducedMotion'
import { motionTokens } from '../design/motion'

type FeedbackPose = 'press' | 'rest'

export function useMotionFeedback() {
  const [scope, animate] = useAnimate<HTMLElement>()
  const reducedMotion = useReducedMotion()
  const pressedTargets = new WeakSet<HTMLElement>()

  function setPose(event: Event, requestedPose: FeedbackPose) {
    const target = event.currentTarget
    if (!(target instanceof HTMLElement)) return
    if (requestedPose !== 'rest' && target.matches(':disabled, [aria-disabled="true"], [data-disabled]')) return
    if (requestedPose === 'press' && pressedTargets.has(target)) return
    if (requestedPose === 'rest' && !pressedTargets.has(target)) return

    if (requestedPose === 'press') pressedTargets.add(target)
    else pressedTargets.delete(target)

    const pose = reducedMotion.value ? 'rest' : requestedPose
    scope.value = target
    const values = { scale: pose === 'press' ? motionTokens.scale.controlPress : 1 }
    const transition = {
      duration: reducedMotion.value
        ? 0
        : pose === 'press' ? motionTokens.duration.micro : motionTokens.duration.quick,
      ease: motionTokens.easing.out,
    }

    animate(target, values, transition)
  }

  function pointerLeave(event: PointerEvent) {
    setPose(event, 'rest')
  }

  function pointerDown(event: PointerEvent) {
    if (event.button === 0) setPose(event, 'press')
  }

  function pointerUp(event: PointerEvent) {
    setPose(event, 'rest')
  }

  function pointerCancel(event: PointerEvent) {
    setPose(event, 'rest')
  }

  function keyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') setPose(event, 'press')
  }

  function keyUp(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') setPose(event, 'rest')
  }

  function blur(event: FocusEvent) {
    setPose(event, 'rest')
  }

  return { pointerLeave, pointerDown, pointerUp, pointerCancel, keyDown, keyUp, blur }
}
