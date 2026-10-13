<script setup lang="ts">
import type { TabsListProps, TabsTriggerProps } from "reka-ui"
import type { HTMLAttributes } from "vue"
import { reactiveOmit } from "@vueuse/core"
import { animate, motionValue, type MotionValue } from "motion-v"
import { injectTabsRootContext, TabsList as RekaTabsList } from "reka-ui"
import { computed, nextTick, onMounted, onUnmounted, provide, ref, shallowRef, watch } from "vue"
import { useReducedMotion } from "@/design/useReducedMotion"
import { cn } from "@/lib/utils"
import TabsIndicator from "./TabsIndicator.vue"
import { tabsLabelRegistryKey, tabsValueKey, type TabsLabelEntry, type TabsLabelRegistry, type TabsLabelSlot } from "./tabs-label-registry"

type TabValue = TabsTriggerProps["value"]
type TabSlot = {
  element: HTMLElement
  left: number
  right: number
  top: number
  height: number
  value: TabValue
}
type PointerSample = [time: number, x: number]
type DragState = {
  pointerId: number
  slotIndex: number
  startX: number
  onThumb: boolean
  live: boolean
  offset: number
  width: number
  history: PointerSample[]
}

const props = withDefaults(defineProps<TabsListProps & {
  class?: HTMLAttributes["class"]
  draggable?: boolean
}>(), {
  draggable: true,
})

const delegatedProps = reactiveOmit(props, "class", "draggable")
const tabsContext = injectTabsRootContext()
const reducedMotion = useReducedMotion()
const tabs = ref<TabSlot[]>([])
const tabElements = ref<HTMLElement[]>([])
const indicatorVisible = ref(false)
const held = ref(false)
const edgeLeft = motionValue(0)
const edgeRight = motionValue(0)
const innerWidth = motionValue(0)
const registeredLabels = shallowRef<TabsLabelEntry[]>([])

const STRETCH = 100
const SQUASH = 3
const DILATE = 0.19
const HANDOFF = 0.15
const FLICK = 110
const MAX_VELOCITY = 2000
const DEADZONE = 4
const SLOP = 10
const GLIDE = 75
const RUBBER = 0.55
const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]
const SPRING_UI = { type: "spring" as const, duration: 0.3, bounce: 0 }
const SPRING_MOMENTUM = { type: "spring" as const, duration: 0.4, bounce: 0.2 }
const SPRING_RELAX = { type: "spring" as const, duration: 0.16, bounce: 0 }

let trackOriginX = 0
let trackOriginY = 0
let trackWidth = 0
let trackInset: number | null = null
let drag: DragState | null = null
let handoff: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | undefined
let generation = 0
let initialized = false
let skipNextModelAnimation = false
let keyboardNavigation = false
let committedValue: TabValue | undefined
let hasCommittedValue = false
let resizeObservedElements: HTMLElement[] = []

const indicatorSlots = computed<TabsLabelSlot[]>(() => tabs.value.map(slot => ({
  valueKey: tabsValueKey(slot.value as string | number),
  left: slot.left,
  top: slot.top,
  width: slot.right - slot.left,
  height: slot.height,
})))

function replaceLabelEntry(entry: TabsLabelEntry) {
  const index = registeredLabels.value.findIndex(candidate => candidate.id === entry.id)
  registeredLabels.value = index < 0
    ? [...registeredLabels.value, entry]
    : registeredLabels.value.map((candidate, candidateIndex) => candidateIndex === index ? entry : candidate)
}

const labelRegistry: TabsLabelRegistry = {
  entries: registeredLabels,
  register: replaceLabelEntry,
  update: replaceLabelEntry,
  unregister(id) {
    const next = registeredLabels.value.filter(entry => entry.id !== id)
    if (next.length === registeredLabels.value.length) return
    registeredLabels.value = next
  },
}

provide(tabsLabelRegistryKey, labelRegistry)

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const rubber = (over: number, dimension: number) => (over * dimension * RUBBER) / (dimension + RUBBER * Math.abs(over))
const project = (velocity: number) => {
  const decay = 1 - 0.1 * Math.pow(0.05, GLIDE / 100)
  return ((velocity / 1000) * decay) / (1 - decay)
}

function velocityOf(history: PointerSample[], now: number) {
  const recent = history.filter(([time]) => now - time <= 100)
  if (recent.length < 2) return 0
  const [startTime, startX] = recent[0]!
  const [endTime, endX] = recent[recent.length - 1]!
  return endTime - startTime >= 8 ? ((endX - startX) / (endTime - startTime)) * 1000 : 0
}

function stopMotion() {
  clearTimeout(handoff)
  edgeLeft.stop()
  edgeRight.stop()
  generation += 1
}

function jumpTo(slot: TabSlot) {
  stopMotion()
  indicatorVisible.value = true
  edgeLeft.jump(slot.left)
  edgeRight.jump(slot.right)
  initialized = true
  committedValue = slot.value
  hasCommittedValue = true
}

function currentSlot() {
  return tabs.value.find(slot => slot.element.dataset.state === "active")
}

function measureTrack(track: HTMLElement) {
  const rect = track.getBoundingClientRect()
  if (trackInset === null) {
    trackInset = Number.parseFloat(window.getComputedStyle(track).getPropertyValue("--workspace-tabs-inset")) || 0
  }

  trackOriginX = rect.left + trackInset
  trackOriginY = rect.top + trackInset
  trackWidth = Math.max(0, rect.width - trackInset * 2)
  if (innerWidth.get() !== trackWidth) innerWidth.set(trackWidth)
}

function readTabs() {
  const track = tabsContext.tabsList.value
  if (!track) {
    trackOriginX = 0
    trackWidth = 0
    tabs.value = []
    if (tabElements.value.length) tabElements.value = []
    innerWidth.jump(0)
    return
  }

  measureTrack(track)
  const elements = Array.from(track.querySelectorAll<HTMLElement>(
    '[role="tab"][data-tabs-value]',
  ))
  const elementsChanged = elements.length !== tabElements.value.length
    || elements.some((element, index) => element !== tabElements.value[index])
  if (elementsChanged) tabElements.value = elements
  tabs.value = elements.flatMap((element) => {
    if (element.hasAttribute("disabled") || element.hasAttribute("data-disabled")) return []
    const rawValue = element.dataset.tabsValue
    if (rawValue === undefined) return []

    const numericValue = element.dataset.tabsValueType === "number"
    const value = numericValue ? Number(rawValue) : rawValue
    if (numericValue && !Number.isFinite(value)) return []

    const rect = element.getBoundingClientRect()
    return [{
      element,
      left: rect.left - trackOriginX,
      right: rect.right - trackOriginX,
      top: rect.top - trackOriginY,
      height: rect.height,
      value,
    }]
  })
}

function refreshObservedTabs() {
  if (!resizeObserver) return

  const track = tabsContext.tabsList.value
  const elements = track ? [track, ...tabElements.value] : []
  const targetsUnchanged = elements.length === resizeObservedElements.length
    && elements.every((element, index) => element === resizeObservedElements[index])
  if (targetsUnchanged) return

  resizeObserver.disconnect()
  resizeObservedElements = elements
  for (const element of elements) resizeObserver.observe(element)
}

function land(slot: TabSlot, velocity: number | null, flick: boolean, withSquash: boolean) {
  const generationAtStart = ++generation
  committedValue = slot.value
  hasCommittedValue = true
  const direction = Math.sign((slot.left + slot.right) / 2 - (edgeLeft.get() + edgeRight.get()) / 2) || 1
  const [lead, leadTo, trail, trailTo] = direction > 0
    ? [edgeRight, slot.right, edgeLeft, slot.left]
    : [edgeLeft, slot.left, edgeRight, slot.right]
  const velocityFor = (motionValueToRead: MotionValue<number>) =>
    clamp(velocity === null ? motionValueToRead.getVelocity() : velocity, -MAX_VELOCITY, MAX_VELOCITY)

  animate(lead, leadTo, {
    ...(flick ? SPRING_MOMENTUM : SPRING_UI),
    duration: flick ? 0.4 : 0.3,
    velocity: velocityFor(lead),
  })

  const trailVelocity = velocityFor(trail)
  if (!withSquash) {
    animate(trail, trailTo, { ...SPRING_UI, duration: 0.3, velocity: trailVelocity })
    return
  }

  animate(trail, trailTo + direction * SQUASH, {
    ...SPRING_UI,
    duration: 0.3,
    velocity: trailVelocity,
  }).then(() => {
    if (generationAtStart === generation) {
      animate(trail, trailTo, { ...SPRING_RELAX, duration: 0.16 })
    }
  })
}

function travel(from: TabSlot, slot: TabSlot) {
  stopMotion()
  if (reducedMotion.value) {
    jumpTo(slot)
    return
  }

  committedValue = slot.value
  hasCommittedValue = true
  const stretch = STRETCH / 100
  const tween = { duration: DILATE, ease: EASE_OUT }

  animate(edgeLeft, slot.left + (Math.min(from.left, slot.left) - slot.left) * stretch, tween)
  animate(edgeRight, slot.right + (Math.max(from.right, slot.right) - slot.right) * stretch, tween)
  handoff = setTimeout(() => land(slot, null, false, true), HANDOFF * 1000)
}

function syncToActive(animateSelection: boolean) {
  readTabs()
  refreshObservedTabs()
  const active = currentSlot()
  if (!active) {
    stopMotion()
    indicatorVisible.value = false
    initialized = false
    hasCommittedValue = false
    committedValue = undefined
    return
  }

  if (!initialized || !indicatorVisible.value || !animateSelection || reducedMotion.value) {
    jumpTo(active)
    return
  }

  const previous = hasCommittedValue
    ? tabs.value.find(slot => Object.is(slot.value, committedValue))
    : undefined
  if (!previous || Object.is(previous.value, active.value)) {
    jumpTo(active)
    return
  }

  travel(previous, active)
}

function localX(event: { clientX: number }) {
  return event.clientX - trackOriginX
}

function handlePointerDown(event: PointerEvent) {
  if (!props.draggable || drag || event.button !== 0) return
  const eventTarget = event.target
  const element = eventTarget instanceof HTMLElement
    ? eventTarget.closest<HTMLElement>('[role="tab"][data-tabs-value]')
    : null
  if (!element) return

  const slotIndex = tabs.value.findIndex(slot => slot.element === element)
  if (slotIndex < 0) return

  const track = tabsContext.tabsList.value
  if (track) measureTrack(track)
  const x = localX(event)
  const onThumb = x >= edgeLeft.get() && x <= edgeRight.get()

  try {
    element.setPointerCapture(event.pointerId)
  }
  catch {
    // Pointer capture is optional; the track still receives bubbled events.
  }

  drag = {
    pointerId: event.pointerId,
    slotIndex,
    startX: x,
    onThumb,
    live: false,
    offset: 0,
    width: 0,
    history: [[event.timeStamp, x]],
  }

  if (onThumb) stopMotion()
}

function handlePointerMove(event: PointerEvent) {
  const state = drag
  if (!state || event.pointerId !== state.pointerId || !state.onThumb) return

  const x = localX(event)
  state.history.push([event.timeStamp, x])
  if (state.history.length > 8) state.history.shift()

  if (!state.live) {
    if (Math.abs(x - state.startX) < DEADZONE) return
    state.live = true
    held.value = true
    state.offset = x - edgeLeft.get()
    state.width = edgeRight.get() - edgeLeft.get()
  }

  const minLeft = 0
  const maxLeft = Math.max(minLeft, trackWidth - state.width)
  const left = x - state.offset
  if (reducedMotion.value) {
    const nextLeft = clamp(left, minLeft, maxLeft)
    edgeLeft.set(nextLeft)
    edgeRight.set(nextLeft + state.width)
  }
  else if (left < minLeft) {
    edgeLeft.set(minLeft)
    edgeRight.set(minLeft + state.width - rubber(minLeft - left, state.width))
  }
  else if (left > maxLeft) {
    edgeRight.set(trackWidth)
    edgeLeft.set(maxLeft + rubber(left - maxLeft, state.width))
  }
  else {
    edgeLeft.set(left)
    edgeRight.set(left + state.width)
  }
}

function releaseDrag() {
  const state = drag
  drag = null
  held.value = false
  return state
}

function nearestSlotIndex(center: number) {
  let bestIndex = 0
  for (let index = 1; index < tabs.value.length; index += 1) {
    const slot = tabs.value[index]
    const best = tabs.value[bestIndex]
    if (!slot || !best) continue
    if (Math.abs((slot.left + slot.right) / 2 - center) < Math.abs((best.left + best.right) / 2 - center)) {
      bestIndex = index
    }
  }
  return bestIndex
}

function selectDraggedSlot(slot: TabSlot, velocity: number, flick: boolean, isTap = false) {
  const isValueChange = !Object.is(slot.value, tabsContext.modelValue.value)
  if (isValueChange) {
    skipNextModelAnimation = true
    tabsContext.changeModelValue(slot.value)
  }
  slot.element.focus()

  if (reducedMotion.value) jumpTo(slot)
  else if (isTap) {
    const from = tabs.value.find(candidate => Object.is(candidate.value, committedValue))
    if (from) travel(from, slot)
    else jumpTo(slot)
  }
  else land(slot, velocity, flick, flick)
}

function handlePointerUp(event: PointerEvent) {
  const state = drag
  if (!state || event.pointerId !== state.pointerId) return
  releaseDrag()

  const x = localX(event)
  if (!state.live) {
    const activeIndex = tabs.value.findIndex(slot => slot.element.dataset.state === "active")
    if (Math.abs(x - state.startX) <= SLOP && state.slotIndex !== activeIndex) {
      const slot = tabs.value[state.slotIndex]
      if (slot) selectDraggedSlot(slot, 0, false, true)
    }
    return
  }

  const velocity = velocityOf(state.history, event.timeStamp)
  const flick = Math.abs(velocity) > FLICK
  const projectedCenter = (edgeLeft.get() + edgeRight.get()) / 2 + project(velocity)
  let targetIndex = nearestSlotIndex(projectedCenter)
  const activeIndex = tabs.value.findIndex(slot => slot.element.dataset.state === "active")
  if (flick && targetIndex === activeIndex) {
    targetIndex = clamp(targetIndex + Math.sign(velocity), 0, tabs.value.length - 1)
  }

  const slot = tabs.value[targetIndex]
  if (slot) selectDraggedSlot(slot, velocity, flick)
}

function handlePointerCancel(event: PointerEvent) {
  const state = drag
  if (!state || event.pointerId !== state.pointerId) return
  releaseDrag()
  if (!state.live) return

  const active = currentSlot()
  if (!active) return
  if (reducedMotion.value) jumpTo(active)
  else land(active, null, false, false)
}

function handleKeydownCapture(event: KeyboardEvent) {
  const target = event.target
  if (!(target instanceof Element) || !target.closest('[role="tab"][data-tabs-value]')) return
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return

  keyboardNavigation = true
  window.setTimeout(() => {
    keyboardNavigation = false
  }, 0)
}

onMounted(async () => {
  await nextTick()
  syncToActive(false)

  const track = tabsContext.tabsList.value
  if (!track) return

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      if (!drag?.live) syncToActive(false)
    })
    refreshObservedTabs()
  }

})

watch(registeredLabels, async () => {
  await nextTick()
  if (!drag?.live) syncToActive(false)
}, { flush: "post" })

watch(() => tabsContext.modelValue.value, () => {
  if (skipNextModelAnimation) {
    skipNextModelAnimation = false
    return
  }
  const shouldAnimate = !keyboardNavigation
  keyboardNavigation = false
  syncToActive(shouldAnimate)
}, { flush: "post" })

watch(reducedMotion, (isReduced) => {
  if (!isReduced) return
  const active = currentSlot()
  if (active) jumpTo(active)
})

onUnmounted(() => {
  stopMotion()
  resizeObserver?.disconnect()
  resizeObservedElements = []
})
</script>

<template>
  <RekaTabsList
    data-slot="tabs-list"
    data-rubber
    :data-draggable="props.draggable ? '' : undefined"
    :data-held="held ? '' : undefined"
    v-bind="delegatedProps"
    :class="cn('workspace-tabs-list', props.class)"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerCancel"
    @lostpointercapture="handlePointerCancel"
    @keydown.capture="handleKeydownCapture"
  >
    <slot />
    <TabsIndicator
      :edge-left="edgeLeft"
      :edge-right="edgeRight"
      :inner-width="innerWidth"
      :slots="indicatorSlots"
      :labels="registeredLabels"
      :visible="indicatorVisible"
    />
  </RekaTabsList>
</template>
