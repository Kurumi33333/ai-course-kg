/*
 * 知序的音效：全部由 Web Audio 现场合成，不带任何音频文件。
 * 目标是「桌面上的纸和笔」，再加一层明亮的拨奏（像拇指琴）让界面有光泽，不是游戏机：没有方波——
 *   纸张 = 稀疏脉冲串（沙沙、窸窣），笔触 = 起伏的带通噪声（沙沙划过），
 *   敲击 = 高 Q 带通噪声（木块一样的「嗒」），落章 / 落纸 = 低通闷响。
 * 每一次发声都带随机的音高、力度和间隔，所以连续触发不会听出重复的采样感。
 *
 * 浏览器在第一次用户手势前不允许出声，所以进入页面后由页面先询问一次是否开启：
 *   off  默认；用户没开，或明确选了「不用了」（只记这个选择，下次不再询问）
 *   on   用户点了「开启」，这次点击本身就解锁了音频
 */

import { STORAGE_KEYS } from '@/lib/storageKeys'

type Mode = 'off' | 'on'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let enabled = false
let answered = readDeclined()
const listeners = new Set<() => void>()

function readDeclined() {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.sound) === 'off'
  } catch {
    return false
  }
}

function writeDeclined(value: boolean) {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEYS.sound, 'off')
    else window.localStorage.removeItem(STORAGE_KEYS.sound)
  } catch {
    /* 隐私模式下写不进去也没关系，本次会话照常生效 */
  }
}

function ac(): AudioContext | null {
  if (!enabled) return null
  if (!ctx) {
    const Ctor = window.AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = 0.9
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/* ------------------------------------------------------------------ primitives */

const rand = (a: number, b: number) => a + Math.random() * (b - a)

function noiseBuffer(c: AudioContext, d: number) {
  const buffer = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * d)), c.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

interface NoiseOptions {
  d?: number
  v?: number
  from?: number
  to?: number
  kind?: BiquadFilterType
  q?: number
  attack?: number
  at?: number
}

/** 一段滤波噪声，截止频率从 from 扫到 to。 */
function noise({ d = 0.2, v = 0.06, from = 1800, to = 800, kind = 'bandpass', q = 1.1, attack = 0.004, at = 0 }: NoiseOptions) {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime + at
  const source = c.createBufferSource()
  source.buffer = noiseBuffer(c, d)
  const filter = c.createBiquadFilter()
  filter.type = kind
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, t)
  filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d)
  const gain = c.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
  source.connect(filter).connect(gain).connect(master)
  source.start(t)
}

/** 纸张的窸窣：不是连续的沙，而是一粒一粒错开的细小折痕，数量和力度都随机。 */
function crackle({ d = 0.2, v = 0.08, lo = 2200, at = 0 } = {}) {
  const n = Math.max(2, Math.round(d * 38))
  for (let i = 0; i < n; i++) {
    const t = Math.pow(Math.random(), 1.4) * d
    noise({
      d: rand(0.004, 0.011),
      v: v * rand(0.25, 1) * (1 - (t / d) * 0.5),
      from: lo * rand(0.8, 1.7),
      to: lo * 0.7,
      kind: 'bandpass',
      q: rand(1.5, 4),
      attack: 0.0008,
      at: at + t,
    })
  }
}

/** 笔触：一段一段起伏的带通噪声，像笔尖在纸上走，而不是平滑的扫频。 */
function scratch({ d = 0.3, v = 0.04, from = 2200, to = 3600, segs = 5, at = 0 } = {}) {
  const seg = d / segs
  for (let i = 0; i < segs; i++) {
    const f = from + ((to - from) * i) / Math.max(1, segs - 1)
    noise({
      d: seg * rand(0.8, 1.25),
      v: v * rand(0.45, 1),
      from: f * rand(0.9, 1.1),
      to: f * rand(0.8, 1.2),
      q: rand(1.5, 3),
      attack: seg * 0.3,
      at: at + i * seg,
    })
  }
}

/** 一道气流：先涨后落的平滑噪声扫频，没有颗粒，就是「呼」的一声。dir>0 由低扫到高。 */
function whoosh({ d = 0.5, v = 0.07, dir = 1, at = 0 } = {}) {
  const lo = 260
  const hi = 2400
  noise({ d, v, from: dir > 0 ? lo : hi, to: dir > 0 ? hi : lo, kind: 'bandpass', q: 0.55, attack: d * 0.4, at })
  noise({ d: d * 0.8, v: v * 0.4, from: dir > 0 ? 1200 : 5200, to: dir > 0 ? 5200 : 1200, kind: 'highpass', q: 0.4, attack: d * 0.35, at: at + d * 0.08 })
}

/** 木块一样的「嗒」：高 Q 的带通把噪声敲成有音高的短响，随即衰减。 */
function knock(f: number, { v = 0.12, d = 0.07, q = 9, at = 0 } = {}) {
  noise({ d, v, from: f, to: f * 0.92, q, attack: 0.001, at })
}

/** 闷响：一个迅速下滑的低频正弦加一点低通噪声，像手掌拍在桌面。 */
function thud(f: number, { v = 0.1, d = 0.16, at = 0 } = {}) {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime + at
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(f, t)
  osc.frequency.exponentialRampToValueAtTime(f * 0.45, t + d)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(v, t + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
  osc.connect(gain).connect(master)
  osc.start(t)
  osc.stop(t + d + 0.02)
  noise({ d: d * 0.6, v: v * 0.7, from: f * 5, to: f, kind: 'lowpass', q: 0.7, attack: 0.002, at })
}

/** C 大调五声音阶，两个半八度：随便怎么组合都不会出现不和谐的音。 */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568, 1760, 2093]
const note = (i: number) => SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.round(i)))]!

/** 拇指琴 / 木琴式的拨奏：基音加一个很快消失的金属泛音，明亮而干净。 */
function pluck(f: number, { v = 0.06, d = 0.45, at = 0 } = {}) {
  const c = ac()
  if (!c || !master) return
  const t = c.currentTime + at
  const partials: Array<[number, number, number]> = [
    [1, 1, 1],
    [2, 0.28, 0.5],
    [4.2, 0.1, 0.16],
  ]
  for (const [ratio, level, life] of partials) {
    const osc = c.createOscillator()
    const gain = c.createGain()
    const len = d * life
    osc.type = 'sine'
    osc.frequency.value = f * ratio
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * level), t + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
    osc.connect(gain).connect(master)
    osc.start(t)
    osc.stop(t + len + 0.02)
  }
}

/** 一串音（上行或下行）：每个音错开 `gap` 秒。 */
function run(indices: number[], { v = 0.05, d = 0.4, gap = 0.07, at = 0 } = {}) {
  indices.forEach((n, k) => pluck(note(n), { v, d, at: at + k * gap }))
}

/** 同一类声音的最短间隔，防止连发时糊成一团。 */
const lastAt = new Map<string, number>()
function gate(key: string, ms: number) {
  const now = performance.now()
  if (now - (lastAt.get(key) ?? -Infinity) < ms) return false
  lastAt.set(key, now)
  return true
}

/** 低音区（G3–G4）：笔记本喇叭也听得清的暖音，和高音区各占一半。 */
const LOW = [196, 220, 261.63, 293.66, 329.63, 392]
const low = (i: number) => LOW[Math.max(0, Math.min(LOW.length - 1, Math.round(i)))]!

/* ------------------------------------------------------------------------ sfx */

export const sfx = {
  /** 悬停：指尖掠过纸面，带一点极轻的亮音。 */
  hover() {
    if (!gate('hover', 120)) return
    crackle({ d: 0.04, v: 0.02, lo: 4000 })
    pluck(note(7 + Math.floor(Math.random() * 3)), { v: 0.014, d: 0.12 })
  },
  /** 按下：笔帽「嗒」一声，下面垫一个低音，上面挂一个亮音。 */
  click() {
    knock(rand(1500, 1800), { v: 0.08, d: 0.04, q: 6 })
    thud(rand(200, 240), { v: 0.07, d: 0.09 })
    pluck(note(8), { v: 0.035, d: 0.2, at: 0.03 })
  },
  /** 逐字出现 / 解码：键帽落下的闷响 + 清脆的敲击，偶尔带一个亮音。 */
  type(i = 0) {
    if (!gate('type', 30)) return
    knock(rand(1900, 3300), { v: rand(0.04, 0.07), d: 0.022, q: 3 })
    noise({ d: 0.035, v: rand(0.04, 0.06), from: 520 + (i % 3) * 70, to: 220, kind: 'lowpass', q: 0.6, attack: 0.001 })
    if (i % 2 === 0) pluck(note(4 + ((i * 2 + Math.floor(Math.random() * 3)) % 7)), { v: 0.022, d: 0.12 })
  },
  /** `n` 下键入声；间隔带抖动，像真的在打字。 */
  typeRun(n: number, gap = 60, start = 0) {
    let at = start
    for (let i = 0; i < n; i++) {
      window.setTimeout(() => sfx.type(i), at)
      at += gap * rand(0.7, 1.35)
    }
  },
  /** 翻一页：一道短促的 whoosh，轻轻落桌。dir>0 往下翻。 */
  page(dir = 1) {
    if (!gate('page', 260)) return
    whoosh({ d: 0.38, v: 0.07, dir })
    thud(dir > 0 ? 118 : 100, { v: 0.06, d: 0.12, at: 0.3 })
  },
  /** 荧光笔划过：笔头拖过纸面，底下一个低音托着，尾巴上扬两个亮音。 */
  highlight() {
    scratch({ d: 0.42, v: 0.03, from: 1800, to: 3200, segs: 6 })
    pluck(low(2), { v: 0.04, d: 0.5, at: 0.02 })
    run([6, 8], { v: 0.028, d: 0.3, gap: 0.1, at: 0.22 })
  },
  /** 抽出 / 拾起一张纸条：折痕 + 一个中音。 */
  slip() {
    crackle({ d: 0.16, v: 0.05, lo: 3000 })
    knock(rand(700, 900), { v: 0.05, d: 0.05, q: 7, at: 0.05 })
    pluck(note(5 + Math.floor(Math.random() * 3)), { v: 0.028, d: 0.22, at: 0.07 })
  },
  /** 落位：卡片落桌的低响 + 一个低音，再叠一个逐个抬高的亮音。 */
  place(i = 0) {
    thud(rand(150, 175), { v: 0.08, d: 0.1 })
    pluck(low(i % 5), { v: 0.06, d: 0.45 })
    pluck(note(5 + (i % 5)), { v: 0.05, d: 0.5, at: 0.02 })
  },
  /** 放行：纸滑过闸口，由低到高三个音，一跃而上。 */
  pass() {
    crackle({ d: 0.14, v: 0.035, lo: 3400 })
    pluck(low(3), { v: 0.06, d: 0.4, at: 0.04 })
    run([4, 6, 8], { v: 0.045, d: 0.5, gap: 0.07, at: 0.09 })
  },
  /** 被拦下：沉闷的两下，一组下行的低音，再划一道叉。 */
  reject() {
    thud(185, { v: 0.12, d: 0.12 })
    thud(160, { v: 0.09, d: 0.1, at: 0.11 })
    pluck(low(3), { v: 0.06, d: 0.3, at: 0.05 })
    pluck(low(1), { v: 0.06, d: 0.4, at: 0.15 })
    scratch({ d: 0.2, v: 0.035, from: 2600, to: 3400, segs: 3, at: 0.22 })
  },
  /** 落章：沉的一压，一个低音托底，一声清脆的「叮」点缀。 */
  stamp() {
    thud(122, { v: 0.2, d: 0.2 })
    crackle({ d: 0.1, v: 0.04, lo: 2000, at: 0.02 })
    pluck(low(1), { v: 0.07, d: 0.6, at: 0.02 })
    pluck(note(6), { v: 0.05, d: 0.7, at: 0.07 })
  },
  /** 节点冒出：低音和高音交替，一排节点连起来是一小段上行的旋律。 */
  node(i = 0) {
    if (i % 2 === 0) pluck(low(i / 2), { v: 0.06, d: 0.5 })
    else pluck(note(3 + i), { v: 0.05, d: 0.5 })
    knock(rand(1200, 1600), { v: 0.04, d: 0.03, q: 6 })
  },
  /** 一条边被画出来：笔触拉线，起笔一个低音，收笔一点亮光。 */
  draw() {
    pluck(low(2), { v: 0.03, d: 0.3 })
    scratch({ d: 0.34, v: 0.024, from: 2800, to: 4400, segs: 5 })
    pluck(note(9), { v: 0.02, d: 0.3, at: 0.3 })
  },
  /** 选中节点后出处线接上：低音一点，拉线，收在两个亮音上。 */
  link() {
    pluck(low(2), { v: 0.06, d: 0.35 })
    thud(210, { v: 0.05, d: 0.08 })
    scratch({ d: 0.38, v: 0.028, from: 2400, to: 3800, segs: 5, at: 0.06 })
    run([7, 9], { v: 0.045, d: 0.5, gap: 0.08, at: 0.42 })
  },
  /** 场景转场：一道长一点的 whoosh 掠过，落桌时一声低沉的「咚」。dir>0 往下。 */
  scene(dir = 1) {
    if (!gate('scene', 500)) return
    whoosh({ d: 0.75, v: 0.085, dir })
    thud(dir > 0 ? 112 : 98, { v: 0.1, d: 0.16, at: 0.62 })
    pluck(low(dir > 0 ? 2 : 4), { v: 0.045, d: 0.45, at: 0.62 })
  },
  /** 撕票：纤维一根根断开，越撕越快，收尾一声闷响加一个亮音。 */
  tear() {
    crackle({ d: 0.4, v: 0.1, lo: 1800 })
    for (let i = 0; i < 6; i++) {
      noise({ d: 0.05, v: rand(0.05, 0.09), from: rand(2500, 4500), to: 2000, q: 2, attack: 0.002, at: 0.02 + i * (0.07 - i * 0.005) })
    }
    thud(140, { v: 0.09, d: 0.13, at: 0.4 })
    pluck(low(3), { v: 0.05, d: 0.4, at: 0.4 })
    pluck(note(9), { v: 0.04, d: 0.5, at: 0.45 })
  },
  /** 长按充能：一级一级往上爬，低音和高音交替，越按越高。 */
  hold(p: number) {
    if (!gate('hold', 90)) return
    const step = Math.floor(p * 10)
    if (step % 2 === 0) pluck(low(p * 5), { v: 0.05 + p * 0.02, d: 0.25 })
    else pluck(note(p * 8), { v: 0.035 + p * 0.02, d: 0.2 })
  },
  holdCancel() {
    run([4, 2, 0], { v: 0.04, d: 0.3, gap: 0.06 })
    thud(150, { v: 0.05, d: 0.1, at: 0.18 })
  },
  /** 完成：印章落定的重响，先低后高一串上行，收在亮处。 */
  confirm() {
    thud(132, { v: 0.15, d: 0.18 })
    pluck(low(1), { v: 0.06, d: 0.6 })
    pluck(low(3), { v: 0.05, d: 0.5, at: 0.07 })
    run([4, 6, 8, 10], { v: 0.05, d: 0.7, gap: 0.075, at: 0.15 })
    crackle({ d: 0.16, v: 0.03, lo: 3000, at: 0.12 })
  },
  /** 打开声音时的确认：一低一高。 */
  on() {
    pluck(low(3), { v: 0.07, d: 0.4 })
    run([7, 9], { v: 0.055, d: 0.5, gap: 0.09, at: 0.06 })
  },
} as const

/* ---------------------------------------------------------------------- control */

export function soundMode(): Mode {
  return enabled ? 'on' : 'off'
}

/** 是否还需要询问用户：既没有开启，也没有明确拒绝过。 */
export function soundNeedsAsk() {
  return !enabled && !answered
}

function emit() {
  listeners.forEach(fn => fn())
}

export function onSoundChange(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

/** 必须在用户手势（点击 / 按键）里调用：这次点击就是解锁音频的那次手势。 */
export function setSoundEnabled(value: boolean) {
  enabled = value
  answered = true
  writeDeclined(!value)
  if (value) {
    ac()
    sfx.on()
  }
  emit()
}
