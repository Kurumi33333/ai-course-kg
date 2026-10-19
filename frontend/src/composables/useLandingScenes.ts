import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { gsap } from 'gsap'
import { Observer } from 'gsap/Observer'
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin'
import { SplitText } from 'gsap/SplitText'
import { sfx } from '@/lib/sound'

gsap.registerPlugin(Observer, SplitText, ScrambleTextPlugin)

/*
 * Landing 的全屏场景引擎（motion-guidelines「Landing showcase」例外）。
 *
 * 页面是 N 个满屏场景叠在一起，不再是一条长滚动：
 * 滚轮一格 / 一次滑动 / 方向键 = 切换一屏，所以「吸附」是天然的，页面也只有 N 屏长。
 * 切换本身是一段 GSAP 转场：新场景带圆角从下方推入、内层反向位移，旧场景后退变暗，
 * 到位后标题逐字揭示、导语解码，再交给场景自己的 play()。
 *
 * reduced-motion 下不注册任何东西：场景按普通文档流纵向排列，内容即最终静态状态。
 */

const GLYPHS = '知序讲义候选审核图谱原文出处关系前置片段证据确认'
const TRANSITION_SECONDS = 1.15
const COOLDOWN_MS = 220

export interface LandingSceneHandle {
  /**
   * 建立并播放入场动画；from 是来源场景序号（首次加载为 -1），用于做跨场景衔接。
   * 返回动画所在的 gsap.Context：引擎在转场开始时就调用 play() 并立刻暂停这些动画，
   * 让元素从滑入第一帧起就停在入场起点，到达时刻再放开（见 prepareArrival）。
   */
  play?: (from: number) => gsap.Context | Array<gsap.Context | null | undefined> | null | undefined | void
  reset?: () => void
}

/* context 里直接挂在全局时间线上的动画（整条时间线或独立补间）；子补间随父级一起暂停/恢复。 */
function topLevelAnimations(context: gsap.Context): gsap.core.Animation[] {
  const data = (context as unknown as { data?: unknown[] }).data ?? []
  return data.filter((entry): entry is gsap.core.Animation =>
    entry instanceof gsap.core.Animation && entry.parent === gsap.globalTimeline)
}

interface SceneOptions {
  root: Ref<HTMLElement | null>
  count: number
  scenes: Ref<Array<LandingSceneHandle | null>>
  /** 转场时间线建好后调用，页面可以往里加跨场景的补间（例如元素从一屏飞到下一屏）。 */
  onTransition?: (from: number, to: number, timeline: gsap.core.Timeline) => void
}

export function useLandingScenes(options: SceneOptions) {
  const current = ref(0)
  const enabled = ref(false)
  let animating = false
  let observer: Observer | null = null
  let mm: gsap.MatchMedia | null = null
  const splits = new Map<Element, SplitText>()
  let sections: HTMLElement[] = []

  function querySections() {
    sections = Array.from(options.root.value?.querySelectorAll<HTMLElement>('.landing-scene') ?? [])
  }
  let restoreOverflow = ''

  function part(index: number, selector: string) {
    return sections[index]?.querySelector<HTMLElement>(selector) ?? null
  }

  /*
   * 准备到达某一屏：标题逐字揭示、导语解码、场景自己的 play() 都在这里建好并立刻暂停。
   * 根因：转场开始时新的一屏已经可见，若等到到达时刻才建入场动画，元素会先以最终状态
   * 随整屏滑入，到达瞬间被设回起点（消失），再重新入场 —— 看起来就是「提前渲染、闪一下」。
   * 先建好、先停在起点，到达时刻再放开，动画本身与节奏都不变。返回「放开」函数。
   */
  function prepareArrival(index: number, from: number) {
    const held: gsap.core.Animation[] = []
    const hold = (animation: gsap.core.Animation) => {
      animation.pause()
      held.push(animation)
    }
    const section = sections[index]
    let decodes = false
    section?.querySelectorAll('[data-scene-heading]').forEach((heading) => {
      let split = splits.get(heading)
      if (!split) {
        split = SplitText.create(heading, { type: 'lines,chars', mask: 'lines' })
        splits.set(heading, split)
      }
      hold(gsap.fromTo(split.chars,
        { yPercent: 115, rotation: 6 },
        { yPercent: 0, rotation: 0, duration: 1, ease: 'expo.out', stagger: 0.028, overwrite: true }))
    })
    section?.querySelectorAll<HTMLElement>('[data-scene-lead]').forEach((lead) => {
      decodes = true
      const text = lead.dataset.text ?? lead.textContent ?? ''
      lead.dataset.text = text
      hold(gsap.to(lead, {
        duration: 1.3,
        ease: 'none',
        overwrite: true,
        scrambleText: { text, chars: GLYPHS, speed: 0.6, revealDelay: 0.2 },
      }))
    })
    const result = options.scenes.value[index]?.play?.(from)
    const contexts = (Array.isArray(result) ? result : [result])
      .filter((context): context is gsap.Context => Boolean(context))
    contexts.forEach(context => topLevelAnimations(context).forEach(hold))
    return () => {
      held.forEach(animation => animation.paused(false))
      // 导语解码时落一串很轻的逐字音。
      if (decodes) sfx.typeRun(6, 90, 300)
    }
  }

  function goTo(target: number) {
    const index = gsap.utils.clamp(0, options.count - 1, target)
    const previous = current.value
    if (!enabled.value) {
      document.querySelectorAll('.landing-scene')[index]?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    if (animating || index === previous) return
    animating = true
    const direction = index > previous ? 1 : -1
    current.value = index
    sfx.scene(direction)

    // 每次都重新取场景元素：开发时热更新会整块替换某个场景的 DOM，缓存的引用会失效。
    querySections()
    const incoming = sections[index]
    const outgoing = sections[previous]
    if (!incoming || !outgoing) {
      animating = false
      return
    }
    // 新的一屏可见之前，先把它的入场动画建好并停在起点。
    const release = prepareArrival(index, previous)
    // 平时由 CSS 按 data-current 决定显示哪一屏；转场这一秒里两屏都要可见，临时用内联样式接管。
    gsap.set(incoming, { visibility: 'visible', zIndex: 2 })
    gsap.set(outgoing, { visibility: 'visible', zIndex: 1 })

    const timeline = gsap.timeline({
      defaults: { duration: TRANSITION_SECONDS, ease: 'power3.inOut' },
      onComplete: () => {
        gsap.set([incoming, outgoing], { clearProps: 'visibility,zIndex' })
        gsap.set(part(previous, '.landing-scene-inner'), { clearProps: 'transform,opacity' })
        options.scenes.value[previous]?.reset?.()
        window.setTimeout(() => { animating = false }, COOLDOWN_MS)
      },
    })
      .fromTo(part(index, '.landing-scene-outer'),
        { yPercent: 100 * direction, borderRadius: 56 },
        { yPercent: 0, borderRadius: 0 }, 0)
      .fromTo(part(index, '.landing-scene-inner'), { yPercent: -100 * direction }, { yPercent: 0 }, 0)
      .to(part(previous, '.landing-scene-inner'), { yPercent: -16 * direction, scale: 0.92, opacity: 0.3 }, 0)
      .call(release, [], TRANSITION_SECONDS * 0.45)
    options.onTransition?.(previous, index, timeline)
  }

  function onKey(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, [contenteditable="true"]')) return
    const next = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 }[event.key]
    if (next) {
      event.preventDefault()
      goTo(current.value + (event.shiftKey && event.key === ' ' ? -1 : next))
    } else if (event.key === 'Home') {
      event.preventDefault()
      goTo(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      goTo(options.count - 1)
    }
  }

  onMounted(() => {
    const root = options.root.value
    if (!root) return
    mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      querySections()
      if (!sections.length) return
      enabled.value = true
      restoreOverflow = document.documentElement.style.overflow
      document.documentElement.style.overflow = 'hidden'

      observer = Observer.create({
        target: window,
        type: 'wheel,touch',
        wheelSpeed: -1,
        tolerance: 12,
        preventDefault: true,
        // 揉讲义、长按放行这类触摸手势不应翻页；滚轮不受影响。
        ignoreCheck: (event: Event, isTouchOrPointer: boolean) =>
          isTouchOrPointer && Boolean((event.target as HTMLElement | null)?.closest?.('[data-landing-no-swipe]')),
        onDown: () => goTo(current.value - 1),
        onUp: () => goTo(current.value + 1),
      })
      window.addEventListener('keydown', onKey)
      prepareArrival(0, -1)()

      return () => {
        observer?.kill()
        observer = null
        window.removeEventListener('keydown', onKey)
        splits.forEach(split => split.revert())
        splits.clear()
        document.documentElement.style.overflow = restoreOverflow
        enabled.value = false
        animating = false
        current.value = 0
      }
    })
  })

  onBeforeUnmount(() => {
    mm?.revert()
    mm = null
  })

  return { current, enabled, goTo }
}
