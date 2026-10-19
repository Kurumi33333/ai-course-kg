<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import { gsap } from 'gsap'
import { useReducedMotion } from '@/design/useReducedMotion'
import AppBrandMark from '@/components/primitives/AppBrandMark.vue'
import TearTicket from '@/components/vuebits/TearTicket.vue'
import { routePaths } from '@/lib/routes'
import { sfx } from '@/lib/sound'
import { LEARNING_PATH, SOURCE_SEGMENT } from './landingDemo'

/*
 * 收尾屏的入场券：这门课的「票」，撕下票根即进入登录。
 * 票面数字与前面各屏一致（42 个片段、19 个知识点、8 条关系、5 站学习路径）。
 * 撕开动画结束时 TearTicket 才派发 tear，这里再稍等一拍让票根落下，然后跳转。
 */
const router = useRouter()
const reducedMotion = useReducedMotion()
const figureRef = ref<HTMLElement | null>(null)
let timer = 0

const TICKET_WIDTH = 460
const TICKET_HEIGHT = 230
const STUB_SIZE = 132

/*
 * 撕票引导：空闲时票根绕撕裂线底端「扯两下」（外拉 + 翘起，再弹性回位），隔几秒重复，
 * 提示文字同步亮一下。鼠标移到票上时暂停；一旦按下开始撕，就永久停止并清掉内联 transform，
 * 把票根交还给 TearTicket 自己的物理模拟（它在按下后每帧写同一个元素的 transform）。
 */
let hint: gsap.core.Timeline | null = null
let engaged = false

function stubElement() {
  return figureRef.value?.querySelector<HTMLElement>('.landing-ticket-stub')?.closest<HTMLElement>('[role="button"]') ?? null
}

/* 由收尾屏在 play() 里调用：动画因此归入该屏的 context，转场时一起暂停、离开时一起还原。 */
function startHint() {
  const stub = stubElement()
  const caption = figureRef.value?.querySelector('.landing-ticket-hint')
  if (!stub || engaged || reducedMotion.value) return null
  hint = gsap.timeline({ repeat: -1, repeatDelay: 2.6, delay: 2.2 })
  hint.set(stub, { transformOrigin: `${TICKET_WIDTH - STUB_SIZE}px ${TICKET_HEIGHT}px` })
  for (let tug = 0; tug < 2; tug += 1) {
    hint.to(stub, { x: 7, rotation: -5, duration: 0.16, ease: 'power2.out' })
      .to(stub, { x: 0, rotation: 0, duration: 0.55, ease: 'elastic.out(1.1, 0.35)' })
  }
  if (caption) hint.fromTo(caption, { opacity: 0.55 }, { opacity: 1, duration: 0.3, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 0)
  return hint
}

function stopHint() {
  hint?.kill()
  hint = null
  const stub = stubElement()
  if (stub) gsap.set(stub, { clearProps: 'transform' })
}

function onPointerDown() {
  engaged = true
  sfx.slip()
  stopHint()
}

function onPointerEnter() {
  hint?.pause()
}

function onPointerLeave() {
  if (!engaged) hint?.resume()
}

defineExpose({ startHint, stopHint })

function enter() {
  sfx.tear()
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    void router.push(routePaths.login)
  }, 320)
}

onBeforeUnmount(() => {
  window.clearTimeout(timer)
  hint?.kill()
})
</script>

<template>
  <figure
    ref="figureRef"
    class="landing-ticket"
    @pointerdown.capture="onPointerDown"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
  >
    <TearTicket
      :width="TICKET_WIDTH"
      :height="TICKET_HEIGHT"
      :stub-size="STUB_SIZE"
      :radius="14"
      :holes="10"
      :rotate="-4"
      :tilt-max="7"
      background="var(--landing-paper)"
      color="var(--landing-paper-ink)"
      border-color="color-mix(in srgb, var(--landing-paper-ink) 14%, transparent)"
      stub-background="var(--landing-paper-stub)"
      aria-label="撕下票根，进入登录"
      @tear="enter"
    >
      <div class="landing-ticket-body">
        <p class="landing-ticket-kicker">
          <span class="landing-ticket-brand">
            <AppBrandMark class="landing-ticket-mark" />
            知序 · 入场券
          </span>
          <span>No. 2026-0312</span>
        </p>
        <p class="landing-ticket-title">
          <span class="landing-ticket-title-text">{{ SOURCE_SEGMENT.course }}</span>
        </p>
        <p class="landing-ticket-sub">
          {{ SOURCE_SEGMENT.file.replace('.pdf', '') }} · 42 个片段
        </p>
        <div
          class="landing-ticket-seal"
          aria-hidden="true"
        >
          <span>已审核</span>
          <span class="landing-ticket-seal-sub">知序</span>
        </div>
        <dl class="landing-ticket-facts">
          <div>
            <dt>知识点</dt>
            <dd>19</dd>
          </div>
          <div>
            <dt>关系</dt>
            <dd>8</dd>
          </div>
          <div>
            <dt>学习路径</dt>
            <dd>{{ LEARNING_PATH.length }}<small>站</small></dd>
          </div>
        </dl>
      </div>
      <template #stub>
        <div class="landing-ticket-stub">
          <span class="landing-ticket-stub-cap">凭此票根</span>
          <span class="landing-ticket-stub-main">撕开<br>入场</span>
          <span class="landing-ticket-stub-go">
            <span>登录</span>
            <span aria-hidden="true">→</span>
          </span>
          <span
            class="landing-ticket-barcode"
            aria-hidden="true"
          />
        </div>
      </template>
    </TearTicket>
    <figcaption class="landing-ticket-hint">
      按住票根往外撕，直接进入登录
    </figcaption>
  </figure>
</template>
