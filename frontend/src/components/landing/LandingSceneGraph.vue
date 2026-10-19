<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { gsap } from 'gsap'
import { sfx } from '@/lib/sound'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import LandingScene from './LandingScene.vue'
import {
  DEMO_CANDIDATES,
  DEMO_RELATIONS,
  SOURCE_SEGMENT,
  formatConfidence,
  splitByEvidence,
  type DemoNodeKey,
} from './landingDemo'

gsap.registerPlugin(DrawSVGPlugin)

/*
 * 场景四「图上每条线，都点得回原文」：左边是确认过的知识点连成的图谱，
 * 右边是讲义原页；一条弧线从选中的节点连到纸上高亮的证据句。
 * 点别的节点：旧线收回 → 高亮扫到新的证据句 → 新线从节点画过去。
 *
 * 连线画在覆盖整个舞台的 SVG 里，坐标按像素实时量取（节点右缘 → 证据句首行左缘），
 * 视口变化时重算；窄屏堆叠布局下不画连线。
 */
const nodes = DEMO_CANDIDATES.filter(c => c.confidence >= 0.6)
const byKey = new Map(nodes.map(n => [n.key, n]))
const edges = DEMO_RELATIONS
  .filter(r => byKey.has(r.source) && byKey.has(r.target))
  .map(r => ({ ...r, from: byKey.get(r.source)!, to: byKey.get(r.target)! }))

const selectedKey = ref<DemoNodeKey>('nn')
const selected = computed(() => byKey.get(selectedKey.value)!)
const sourceParts = computed(() => splitByEvidence(SOURCE_SEGMENT.text, selected.value.evidence))

/* 选中节点在图里的关系，写成一句话：「监督学习 —前置→ 神经网络」。 */
const relationLines = computed(() => DEMO_RELATIONS
  .filter(r => r.source === selectedKey.value || r.target === selectedKey.value)
  .filter(r => byKey.has(r.source) && byKey.has(r.target))
  .map(r => ({
    key: `${r.source}-${r.target}`,
    from: byKey.get(r.source)!.name,
    type: r.type.replace('关系', ''),
    to: byKey.get(r.target)!.name,
  })))

const root = ref<InstanceType<typeof LandingScene> | null>(null)
const linkPath = ref('')
const linkStart = ref({ x: 0, y: 0 })
const linkEnd = ref({ x: 0, y: 0 })
const stageSize = ref({ width: 0, height: 0 })
let ctx: gsap.Context | null = null
let switching = false

function sceneEl() {
  return root.value?.$el as HTMLElement | undefined
}

/* 量出节点与证据句的位置，生成一条横向 S 形弧线。 */
function measureLink() {
  const el = sceneEl()
  const stage = el?.querySelector<HTMLElement>('.landing-k-stage')
  const node = el?.querySelector<HTMLElement>(`.landing-k-node[data-key="${selectedKey.value}"]`)
  const mark = el?.querySelector<HTMLElement>('.landing-k-paper mark')
  if (!stage || !node || !mark) return false
  const frame = stage.getBoundingClientRect()
  const nodeRect = node.getBoundingClientRect()
  const markRect = mark.getClientRects()[0] ?? mark.getBoundingClientRect()
  const start = { x: nodeRect.right - frame.left + 6, y: nodeRect.top + nodeRect.height / 2 - frame.top }
  const end = { x: markRect.left - frame.left - 8, y: markRect.top + markRect.height / 2 - frame.top }
  const bend = Math.max(60, (end.x - start.x) * 0.45)
  stageSize.value = { width: frame.width, height: frame.height }
  linkStart.value = start
  linkEnd.value = end
  linkPath.value = `M ${start.x} ${start.y} C ${start.x + bend} ${start.y}, ${end.x - bend} ${end.y}, ${end.x} ${end.y}`
  return true
}

/* 新线：高亮从左往右扫开，随后弧线从节点一侧画到证据句，两端的点依次亮起。 */
function drawLink(tl: gsap.core.Timeline, at = 0) {
  tl.call(sfx.link, [], at)
    .fromTo('.landing-k-paper mark', { '--landing-x-sweep': 0 }, { '--landing-x-sweep': 1, duration: 0.45, ease: 'power2.inOut', immediateRender: false }, at)
    .fromTo('.landing-k-link-start', { attr: { r: 0 } }, { attr: { r: 4 }, duration: 0.3, ease: 'back.out(3)', immediateRender: false }, at)
    .fromTo('.landing-k-link', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7, ease: 'power2.inOut', immediateRender: false }, at + 0.15)
    .fromTo('.landing-k-link-end', { attr: { r: 0 } }, { attr: { r: 5 }, duration: 0.35, ease: 'back.out(3)', immediateRender: false }, at + 0.8)
  return tl
}

function play() {
  ctx?.revert()
  const el = sceneEl()
  if (!el) return null
  ctx = gsap.context(() => {
    gsap.set('.landing-k-link', { drawSVG: '0%' })
    // 端点只动半径（attr r），不用 scale：SVG 的 transform 会被 GSAP 的 smoothOrigin 钉在旧圆心上。
    gsap.set('.landing-k-link-start, .landing-k-link-end', { attr: { r: 0 } })
    const tl = gsap.timeline({ delay: 0.3 })
      .from('.landing-k-node', { scale: 0, opacity: 0, duration: 0.9, stagger: 0.1, ease: 'elastic.out(1, 0.55)' })
      .call(() => el.querySelectorAll('.landing-k-node').forEach((_, index) => sfx.node(index)), [], 0)
      .fromTo('.landing-k-edge', { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.7, stagger: 0.12, ease: 'power2.inOut' }, 0.4)
      .from('.landing-k-paper', { x: 60, rotation: 4, opacity: 0, duration: 1, ease: 'power3.out' }, 0.3)
      .call(sfx.slip, [], 0.3)
      // 入场动画在转场进行到一半时才放开，此时整屏还在滑动；等转场和纸张入场都结束后再量连线坐标。
      .call(() => { measureLink() }, [], 1.25)
    drawLink(tl, 1.3)
  }, el)
  return ctx
}

async function select(key: DemoNodeKey) {
  if (key === selectedKey.value || switching) return
  const el = sceneEl()
  if (!el || !ctx) {
    selectedKey.value = key
    await nextTick()
    measureLink()
    return
  }
  switching = true
  sfx.click()
  // 旧线朝证据句一端收回，端点消失。
  await gsap.timeline()
    .to('.landing-k-link-end', { attr: { r: 0 }, duration: 0.15, ease: 'power2.in' }, 0)
    .to('.landing-k-link', { drawSVG: '100% 100%', duration: 0.3, ease: 'power2.in' }, 0)
    .to('.landing-k-link-start', { attr: { r: 0 }, duration: 0.15, ease: 'power2.in' }, 0.2)
  selectedKey.value = key
  await nextTick()
  measureLink()
  ctx.add(() => {
    drawLink(gsap.timeline({ onComplete: () => { switching = false } }))
  })
}

function reset() {
  ctx?.revert()
  ctx = null
  switching = false
  void nextTick(measureLink)
}

const onResize = () => window.requestAnimationFrame(measureLink)
onMounted(() => {
  void nextTick(measureLink)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  ctx?.revert()
})
defineExpose({ play, reset })
</script>

<template>
  <LandingScene
    ref="root"
    tone="paper"
    label="课程图谱与出处"
  >
    <div class="landing-shell landing-k">
      <header class="landing-scene-head">
        <h2
          class="landing-heading"
          data-scene-heading
        >
          图上每条线，都点得回原文
        </h2>
        <p
          class="landing-lead"
          data-scene-lead
        >
          确认过的知识点连成课程图谱。点任意一个节点，看它出自讲义的哪一句。
        </p>
      </header>

      <div class="landing-k-stage">
        <div
          class="landing-k-canvas"
          data-landing-no-swipe
        >
          <svg
            class="landing-k-edges"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line
              v-for="edge in edges"
              :key="`${edge.source}-${edge.target}`"
              class="landing-k-edge"
              :data-type="edge.type"
              :x1="edge.from.x"
              :y1="edge.from.y"
              :x2="edge.to.x"
              :y2="edge.to.y"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <button
            v-for="node in nodes"
            :key="node.key"
            type="button"
            class="landing-k-node"
            :data-key="node.key"
            :style="{ left: `${node.x}%`, top: `${node.y}%` }"
            :aria-pressed="node.key === selectedKey"
            :aria-label="`${node.name}，查看出处`"
            @click="select(node.key)"
          >
            {{ node.name }}
          </button>
        </div>

        <article
          class="landing-k-paper"
          aria-live="polite"
        >
          <header class="landing-k-paper-head">
            <p class="landing-k-paper-node">
              {{ selected.name }}
              <span>{{ selected.type }} · 置信度 {{ formatConfidence(selected.confidence) }}</span>
            </p>
            <ul class="landing-k-relations">
              <li
                v-for="line in relationLines"
                :key="line.key"
              >
                {{ line.from }} <span>—{{ line.type }}→</span> {{ line.to }}
              </li>
            </ul>
          </header>
          <p class="landing-k-paper-meta">
            {{ SOURCE_SEGMENT.course }} · {{ SOURCE_SEGMENT.file }} · {{ SOURCE_SEGMENT.location }}
          </p>
          <p class="landing-k-paper-title">
            3.1 什么是机器学习
          </p>
          <p class="landing-k-paper-text">
            <template
              v-for="(item, index) in sourceParts"
              :key="index"
            >
              <mark v-if="item.marked">{{ item.text }}</mark><span v-else>{{ item.text }}</span>
            </template>
          </p>
        </article>

        <svg
          v-if="linkPath"
          class="landing-k-link-layer"
          :viewBox="`0 0 ${stageSize.width} ${stageSize.height}`"
          aria-hidden="true"
        >
          <path
            class="landing-k-link"
            :d="linkPath"
          />
          <circle
            class="landing-k-link-start"
            :cx="linkStart.x"
            :cy="linkStart.y"
            r="4"
          />
          <circle
            class="landing-k-link-end"
            :cx="linkEnd.x"
            :cy="linkEnd.y"
            r="5"
          />
        </svg>
      </div>
    </div>
  </LandingScene>
</template>
