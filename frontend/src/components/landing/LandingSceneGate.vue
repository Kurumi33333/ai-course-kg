<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { gsap } from 'gsap'
import { sfx } from '@/lib/sound'
import HoldButton from '@/components/vuebits/HoldButton.vue'
import LandingScene from './LandingScene.vue'
import { DEMO_CANDIDATES, formatConfidence, type DemoNodeKey } from './landingDemo'

/*
 * 场景三「老师点头，才进图谱」。
 *
 * 候选在闸门左侧排队，图谱一侧预留了虚线槽位。按住中间的按钮（或等一会儿自动演示），
 * 候选逐个过闸：先滑到闸门前、被「扫描」时闸门亮起、自己变成已确认，再弧线落进对应槽位，
 * 槽位随之点亮。低置信的那条撞上闸门被弹回、抖动、标红划掉。
 *
 * 阶段：idle（静态最终态，也是 reduced-motion 的样子）→ waiting（等待放行）→ running → done。
 */
type Phase = 'idle' | 'waiting' | 'running' | 'done'

const accepted = DEMO_CANDIDATES.filter(c => c.confidence >= 0.6).slice(0, 5)
const rejected = DEMO_CANDIDATES.filter(c => c.confidence < 0.6)
const queue = [...accepted.slice(0, 3), ...rejected, ...accepted.slice(3)]

const phase = ref<Phase>('idle')
const filled = ref(new Set<DemoNodeKey>(accepted.map(c => c.key)))
const rejectedMarked = ref(true)
const progress = ref(0)

const root = ref<InstanceType<typeof LandingScene> | null>(null)
let ctx: gsap.Context | null = null
let autoCall: gsap.core.Tween | null = null

const statusText = computed(() => {
  if (phase.value === 'running') return `逐条核对中 · ${progress.value} / ${queue.length}`
  if (phase.value === 'waiting') return '按住 1 秒，放行这一批候选'
  return `${accepted.length} 个知识点写入图谱 · ${rejected.length} 个被拦下`
})

function sceneEl() {
  return root.value?.$el as HTMLElement | undefined
}

function center(rect: DOMRect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function play() {
  autoCall?.kill()
  ctx?.revert()
  phase.value = 'waiting'
  filled.value = new Set()
  rejectedMarked.value = false
  progress.value = 0
  const el = sceneEl()
  if (!el) return null
  ctx = gsap.context(() => {
    gsap.from('.landing-g-queue .landing-g-chip', { x: -70, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', delay: 0.3 })
    gsap.from('.landing-g-slot', { opacity: 0, duration: 0.6, stagger: 0.07, delay: 0.5 })
    gsap.fromTo('.landing-g-gate', { scaleY: 0 }, { scaleY: 1, duration: 1.1, ease: 'expo.out', delay: 0.2 })
    gsap.from('.landing-g-cta', { y: 24, opacity: 0, duration: 0.8, ease: 'back.out(1.6)', delay: 0.9 })
    // 访客迟迟不操作时，自动演示一次。放在 context 里，转场中会随入场动画一起暂停。
    autoCall = gsap.delayedCall(7, release)
  }, el)
  return ctx
}

function release() {
  autoCall?.kill()
  const el = sceneEl()
  if (!el || phase.value !== 'waiting' || !ctx) return
  phase.value = 'running'
  sfx.stamp()

  ctx.add(() => {
    const gate = el.querySelector<HTMLElement>('.landing-g-gate')!
    const stage = el.querySelector<HTMLElement>('.landing-g-stage')!
    const gatePoint = center(gate.getBoundingClientRect())
    const stageRect = stage.getBoundingClientRect()
    const clones: HTMLElement[] = []
    const tl = gsap.timeline({ onComplete: () => { phase.value = 'done'; sfx.confirm() } })

    queue.forEach((candidate, index) => {
      const chip = el.querySelector<HTMLElement>(`.landing-g-queue [data-key="${candidate.key}"]`)
      if (!chip) return
      const startRect = chip.getBoundingClientRect()
      const start = center(startRect)
      const at = index * 0.42
      // 先滑到闸门前（芯片右缘贴住闸门）。
      const approachX = gatePoint.x - start.x - startRect.width / 2 - 10
      const approachY = (gatePoint.y - start.y) * 0.35

      if (candidate.confidence < 0.6) {
        // 被拦下：撞上闸门、闸门泛红、弹回、抖动、标红划掉，回到队列原位。
        tl.call(sfx.slip, [], at)
          .to(chip, { x: approachX, y: approachY, scale: 1.04, duration: 0.55, ease: 'power2.in' }, at)
          .call(() => { progress.value = index + 1; sfx.reject() }, [], at + 0.55)
          .fromTo(gate, { '--landing-gate-alert': 1 }, { '--landing-gate-alert': 0, duration: 0.8, ease: 'power2.out', immediateRender: false }, at + 0.55)
          .to(chip, { x: approachX - 90, scale: 1, duration: 0.5, ease: 'back.out(3)' }, at + 0.55)
          .to(chip, { x: '+=10', duration: 0.05, repeat: 5, yoyo: true, ease: 'none' }, at + 1.05)
          .call(() => { rejectedMarked.value = true }, [], at + 1.05)
          .to(chip, { x: 0, y: 0, duration: 0.7, ease: 'power3.inOut' }, at + 1.4)
        return
      }

      const slot = el.querySelector<HTMLElement>(`.landing-g-slot[data-key="${candidate.key}"]`)
      if (!slot) return
      const slotRect = slot.getBoundingClientRect()

      /*
       * 放行的候选由一个「替身」来飞：替身绝对定位在舞台里，不牵动队列排版，
       * 过闸时文字换成「已确认」、宽度过渡到槽位宽度，最后落点就是槽位的左上角 ——
       * 最后一帧和槽位逐像素重合，再无缝换成槽位本身。
       */
      const clone = chip.cloneNode(true) as HTMLElement
      clone.classList.add('landing-g-chip--flying')
      Object.assign(clone.style, {
        left: `${startRect.left - stageRect.left}px`,
        top: `${startRect.top - stageRect.top}px`,
        width: `${startRect.width}px`,
        height: `${startRect.height}px`,
        visibility: 'hidden',
      })
      stage.appendChild(clone)
      clones.push(clone)

      tl.call(sfx.slip, [], at)
        .set(clone, { visibility: 'visible' }, at)
        .set(chip, { autoAlpha: 0 }, at)
        .to(clone, {
          left: startRect.left - stageRect.left + approachX,
          top: startRect.top - stageRect.top + approachY,
          scale: 1.04,
          duration: 0.55,
          ease: 'power2.in',
        }, at)
        .call(() => { progress.value = index + 1 }, [], at + 0.55)
        // 过闸：闸门亮起，替身变成已确认，宽度同步过渡到槽位宽度。
        .fromTo(gate, { '--landing-gate-glow': 1 }, { '--landing-gate-glow': 0, duration: 0.7, ease: 'power2.out', immediateRender: false }, at + 0.5)
        .call(() => {
          sfx.pass()
          clone.setAttribute('data-passed', '')
          const meta = clone.querySelector('.landing-g-chip-meta')
          if (meta) meta.textContent = '已确认'
        }, [], at + 0.5)
        .to(clone, { width: slotRect.width, height: slotRect.height, duration: 0.45, ease: 'power2.out' }, at + 0.5)
        // 弧线落位：横向匀减速、纵向带回弹，终点是槽位左上角。
        .to(clone, { left: slotRect.left - stageRect.left, duration: 0.75, ease: 'power3.out' }, at + 0.55)
        .to(clone, { top: slotRect.top - stageRect.top, scale: 1, duration: 0.75, ease: 'back.out(2.2)' }, at + 0.55)
        .call(() => {
          filled.value = new Set([...filled.value, candidate.key])
          sfx.place(filled.value.size - 1)
          clone.style.visibility = 'hidden'
          gsap.fromTo(slot, { scale: 1.12 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
        // 比落位动画结束（at + 1.3）晚一点：先让替身停在槽位上的最终那一帧显示出来，再换成槽位。
        }, [], at + 1.42)
    })

    // context.revert() 时一并清掉替身。
    return () => clones.forEach(clone => clone.remove())
  })
}

/* 长按时随进度升调：HoldButton 把进度写在 --hb-p 上，这里轮询读取，不改动 vendored 组件。 */
let holdTimer = 0
let holdPeak = 0
function holdProgress(target: EventTarget | null) {
  const button = (target as HTMLElement | null)?.closest<HTMLElement>('.landing-g-hold')
  return button ? Number.parseFloat(button.style.getPropertyValue('--hb-p')) || 0 : 0
}
function holdStart(event: PointerEvent) {
  const button = (event.target as HTMLElement | null)?.closest<HTMLElement>('.landing-g-hold')
  if (!button || phase.value !== 'waiting') return
  window.clearInterval(holdTimer)
  holdPeak = 0
  holdTimer = window.setInterval(() => {
    holdPeak = holdProgress(button)
    if (holdPeak > 0 && holdPeak < 1) sfx.hold(holdPeak)
  }, 80)
}
function holdEnd() {
  if (!holdTimer) return
  window.clearInterval(holdTimer)
  holdTimer = 0
  if (holdPeak > 0.08 && holdPeak < 0.98 && phase.value === 'waiting') sfx.holdCancel()
}

function replay() {
  play()
}

function reset() {
  autoCall?.kill()
  ctx?.revert()
  ctx = null
  phase.value = 'idle'
  filled.value = new Set(accepted.map(c => c.key))
  rejectedMarked.value = true
}

onBeforeUnmount(() => {
  window.clearInterval(holdTimer)
  autoCall?.kill()
  ctx?.revert()
})
defineExpose({ play, reset })
</script>

<template>
  <LandingScene
    ref="root"
    tone="ink"
    label="人工审核"
  >
    <div class="landing-shell landing-g">
      <header class="landing-scene-head">
        <h2
          class="landing-heading"
          data-scene-heading
        >
          老师点头，才进图谱
        </h2>
        <p
          class="landing-lead"
          data-scene-lead
        >
          老师对照原文逐条核对，高置信的可以批量通过。被拒绝的，不会在图谱里留下任何痕迹。
        </p>
      </header>

      <div class="landing-g-stage">
        <p class="landing-g-zone-label">
          待审核
        </p>
        <p class="landing-g-zone-label landing-g-zone-label--graph">
          课程图谱
        </p>

        <ul class="landing-g-queue">
          <li
            v-for="chip in queue"
            :key="chip.key"
            class="landing-g-chip"
            :data-key="chip.key"
            :data-low="chip.confidence < 0.6 || undefined"
            :data-rejected="(chip.confidence < 0.6 && rejectedMarked) || undefined"
            :data-gone="(chip.confidence >= 0.6 && filled.has(chip.key)) || undefined"
          >
            <span>{{ chip.name }}</span>
            <span class="landing-g-chip-meta">{{ chip.confidence < 0.6 && rejectedMarked ? '已拒绝' : formatConfidence(chip.confidence) }}</span>
          </li>
        </ul>

        <div
          class="landing-g-gate"
          aria-hidden="true"
        />

        <ul class="landing-g-passed">
          <li
            v-for="chip in accepted"
            :key="chip.key"
            class="landing-g-chip landing-g-slot"
            :data-key="chip.key"
            :data-filled="filled.has(chip.key) || undefined"
          >
            <span>{{ chip.name }}</span>
            <span class="landing-g-chip-meta">{{ filled.has(chip.key) ? '已确认' : '待写入' }}</span>
          </li>
        </ul>
      </div>

      <div
        class="landing-g-cta"
        data-landing-no-swipe
        :data-phase="phase"
      >
        <span
          v-if="phase === 'waiting' || phase === 'running'"
          class="landing-g-hold-wrap"
          @pointerdown="holdStart"
          @pointerup="holdEnd"
          @pointercancel="holdEnd"
          @pointerleave="holdEnd"
        >
          <HoldButton
            size="lg"
            class-name="landing-g-hold"
            :hold-time="1000"
            :reset-after="100000"
            :disabled="phase === 'running'"
            background-color="var(--landing-ink-accent)"
            fill-color="var(--landing-ink-confirm)"
            text-color="var(--landing-ink-field)"
            fill-text-color="var(--landing-ink-field)"
            done-label="已放行"
            @hold="release"
          >
            按住，放行这一批
          </HoldButton>
        </span>
        <button
          v-else
          type="button"
          class="landing-g-replay"
          @click="replay"
        >
          再演示一次
        </button>
        <p
          class="landing-g-status"
          aria-live="polite"
        >
          {{ statusText }}
        </p>
      </div>
    </div>
  </LandingScene>
</template>
