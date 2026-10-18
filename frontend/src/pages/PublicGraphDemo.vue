<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { routePaths } from '@/lib/routes'

type NodeType = '概念' | '协议' | '机制'
type DemoNode = {
  id: number
  name: string
  type: NodeType
  x: number
  y: number
  description: string
}
type DemoEdge = { from: number; to: number; label: string }

const nodes: DemoNode[] = [
  { id: 1, name: '计算机网络', type: '概念', x: 460, y: 250, description: '以分层模型组织网络通信所需的协议、数据传输方式与服务。' },
  { id: 2, name: 'TCP/IP 模型', type: '概念', x: 270, y: 160, description: '按层组织网络通信功能，是理解协议协作的入口。' },
  { id: 3, name: '传输层', type: '概念', x: 470, y: 90, description: '提供端到端的通信能力，主要包括 TCP 与 UDP。' },
  { id: 4, name: '网络层', type: '概念', x: 690, y: 160, description: '负责寻址与跨网络转发数据报。' },
  { id: 5, name: 'TCP', type: '协议', x: 250, y: 310, description: '面向连接、可靠、有序的字节流传输协议。' },
  { id: 6, name: 'UDP', type: '协议', x: 210, y: 430, description: '无连接的数据报协议，协议开销较小。' },
  { id: 7, name: 'IP', type: '协议', x: 720, y: 320, description: '负责数据报的逻辑寻址和转发。' },
  { id: 8, name: '可靠传输', type: '机制', x: 470, y: 435, description: '通过确认、重传和序号等机制实现。' },
  { id: 9, name: '拥塞控制', type: '机制', x: 80, y: 225, description: '调节发送速率，避免网络发生持续拥塞。' },
  { id: 10, name: '路由选择', type: '机制', x: 865, y: 215, description: '根据拓扑和路由信息选择下一跳。' },
]
const edges: DemoEdge[] = [
  { from: 1, to: 2, label: '采用' },
  { from: 2, to: 3, label: '包含' },
  { from: 2, to: 4, label: '包含' },
  { from: 3, to: 5, label: '包含' },
  { from: 3, to: 6, label: '包含' },
  { from: 4, to: 7, label: '包含' },
  { from: 5, to: 8, label: '实现' },
  { from: 5, to: 9, label: '支持' },
  { from: 4, to: 10, label: '依赖' },
  { from: 7, to: 10, label: '关联' },
]
const query = ref('')
const filter = ref<'全部' | NodeType>('全部')
const selectedId = ref(5)
const selected = computed(() => nodes.find(node => node.id === selectedId.value) ?? nodes[0]!)
const matches = (node: DemoNode) => (filter.value === '全部' || filter.value === node.type) &&
  (!query.value.trim() || node.name.toLowerCase().includes(query.value.trim().toLowerCase()))
const visibleNodes = computed(() => nodes.filter(matches))
const visibleIds = computed(() => new Set(visibleNodes.value.map(node => node.id)))
const visibleEdges = computed(() => edges.filter(edge => visibleIds.value.has(edge.from) && visibleIds.value.has(edge.to)))
const nodeById = (id: number) => nodes.find(node => node.id === id)!
const colors: Record<NodeType, string> = { '概念': '#234b63', '协议': '#6a887e', '机制': '#a67c61' }
</script>

<template>
  <div class="demo-root">
    <header class="demo-header">
      <RouterLink
        class="demo-brand"
        :to="routePaths.landing"
      >
        知序 <span>KNOWLEDGE STUDIO</span>
      </RouterLink>
      <nav aria-label="页面导航">
        <a href="#graph">交互图谱</a>
        <a href="#about">项目说明</a>
        <a
          href="https://status.theoryu.me"
          rel="noreferrer"
        >更多作品 ↗</a>
      </nav>
    </header>
    <main>
      <section class="demo-intro">
        <div>
          <p class="eyebrow">
            COURSE KNOWLEDGE GRAPH / DEMONSTRATION
          </p>
          <h1>让课程知识<br><em>看得见关联。</em></h1>
          <p class="demo-subtitle">
            原项目使用规则与大语言模型提取候选知识，经过验证与审核后构建图谱。这是独立的前端展示版本，你可以点击知识节点、搜索与筛选。
          </p>
          <a
            class="primary-link"
            href="#graph"
          >开始探索 <span>↗</span></a>
        </div>
        <div
          class="demo-aside"
          aria-label="本演示的边界"
        >
          <span class="small-index">01 / FRONTEND DEMO</span>
          <strong>真实交互，示例数据。</strong>
          <p>为了公开展示，本页不连接数据库、不需要账户，也不会向 AI 接口发送请求。图谱仅用于演示界面和交互设计。</p>
        </div>
      </section>

      <section
        id="graph"
        class="demo-graph-section"
      >
        <div class="demo-section-heading">
          <div>
            <p class="eyebrow">
              EXPLORE THE STRUCTURE
            </p>
            <h2>知识网络</h2>
          </div>
          <span class="demo-counter">{{ visibleNodes.length }} 个节点 / {{ visibleEdges.length }} 条关系</span>
        </div>

        <div class="graph-tools">
          <label class="search-field">
            <span class="sr-only">搜索知识点</span>
            <input
              v-model="query"
              type="search"
              placeholder="搜索知识点…"
              autocomplete="off"
            >
          </label>
          <div
            class="filter-set"
            aria-label="按知识类型筛选"
          >
            <button
              v-for="type in ['全部', '概念', '协议', '机制'] as const"
              :key="type"
              type="button"
              :aria-pressed="filter === type"
              @click="filter = type"
            >
              {{ type }}
            </button>
          </div>
        </div>

        <div class="graph-layout">
          <div
            class="graph-canvas"
            role="region"
            aria-label="可交互的计算机网络示例知识图谱"
          >
            <svg
              viewBox="0 0 960 530"
              role="img"
              aria-label="计算机网络知识节点的关系图"
            >
              <defs>
                <pattern
                  id="graph-dots"
                  width="26"
                  height="26"
                  patternUnits="userSpaceOnUse"
                >
                  <circle
                    cx="2"
                    cy="2"
                    r="1.1"
                    fill="#ccd4d0"
                  />
                </pattern>
              </defs>
              <rect
                width="960"
                height="530"
                fill="url(#graph-dots)"
              />
              <g
                v-for="edge in visibleEdges"
                :key="edge.from + '-' + edge.to"
              >
                <line
                  :x1="nodeById(edge.from).x"
                  :y1="nodeById(edge.from).y"
                  :x2="nodeById(edge.to).x"
                  :y2="nodeById(edge.to).y"
                  stroke="#abbdb7"
                  stroke-width="1.5"
                />
              </g>
              <g
                v-for="node in visibleNodes"
                :key="node.id"
                class="demo-node"
                tabindex="0"
                role="button"
                :aria-label="'查看知识点：' + node.name"
                :aria-pressed="selectedId === node.id"
                @click="selectedId = node.id"
                @keydown.enter.prevent="selectedId = node.id"
                @keydown.space.prevent="selectedId = node.id"
              >
                <circle
                  :cx="node.x"
                  :cy="node.y"
                  :r="selectedId === node.id ? 59 : 53"
                  :fill="selectedId === node.id ? colors[node.type] : '#fff'"
                  :stroke="colors[node.type]"
                  :stroke-width="selectedId === node.id ? 2.5 : 1.5"
                />
                <text
                  :x="node.x"
                  :y="node.y + 5"
                  text-anchor="middle"
                  :fill="selectedId === node.id ? 'white' : '#263b3b'"
                  font-size="16"
                  font-weight="600"
                >{{ node.name }}</text>
              </g>
            </svg>
            <div class="canvas-footnote">
              DEMO DATA · 计算机网络课程（示例）
            </div>
          </div>
          <aside class="detail-panel">
            <span class="eyebrow">SELECTED KNOWLEDGE</span>
            <span
              class="node-type"
              :style="{ color: colors[selected.type] }"
            >{{ selected.type }}</span>
            <h3>{{ selected.name }}</h3>
            <p>{{ selected.description }}</p>
            <div class="detail-footer">
              <span>相关关系</span>
              <strong>{{ edges.filter(edge => edge.from === selectedId || edge.to === selectedId).length }}</strong>
            </div>
            <p class="demo-note">
              当前内容为演示样本，不来自实际课程上传或 AI 实时抽取。
            </p>
          </aside>
        </div>
      </section>

      <section
        id="about"
        class="demo-about"
      >
        <p class="eyebrow">
          HOW THE FULL PROJECT WORKS
        </p>
        <h2>从文档到有出处的知识。</h2>
        <div class="about-steps">
          <div><span>01</span><strong>解析</strong><p>上传课程资源，提取和分段文档内容。</p></div>
          <div><span>02</span><strong>抽取</strong><p>结合规则与 LLM 生成节点和关系候选。</p></div>
          <div><span>03</span><strong>验证</strong><p>结构校验、置信度处理、重复项合并。</p></div>
          <div><span>04</span><strong>审核</strong><p>人工确认后进入正式图谱，支持检索。</p></div>
        </div>
      </section>
    </main>
    <footer class="demo-footer">
      <span>知序 · AI Course Knowledge Graph</span>
      <a href="https://status.theoryu.me">返回 Theoryu Status ↗</a>
    </footer>
  </div>
</template>

<style scoped>
.demo-root { font-family: "Noto Serif SC", "Source Han Serif SC", "Songti SC", serif; color: #203533; background: #f6f8f5; min-height: 100vh; }
.demo-root * { box-sizing: border-box; }
.demo-header { max-width: 1400px; margin: 0 auto; padding: 24px clamp(24px,5vw,72px); display:flex; align-items:center; justify-content:space-between; gap:16px; }
.demo-brand { color:#203533; font-size:24px; text-decoration:none; font-weight:700; }
.demo-brand span { display:block; font:10px/1.7 system-ui,sans-serif; letter-spacing:.24em; color:#6c807b; }
.demo-header nav { display:flex; flex-wrap:wrap; gap:24px; font:13px system-ui,sans-serif; }
.demo-header a, .demo-footer a { color:inherit; text-decoration:none; }
.demo-header a:hover, .demo-footer a:hover { text-decoration:underline; }
.demo-intro { max-width:1400px; min-height:440px; padding:70px clamp(24px,5vw,72px) 92px; margin:auto; display:grid; grid-template-columns: minmax(0,1fr) 255px; gap:48px; align-items:end; }
.eyebrow, .small-index { display:block; color:#78918a; letter-spacing:.14em; font:11px/1.5 system-ui,sans-serif; font-weight:600; }
.demo-intro h1 { font-size:clamp(40px,5.3vw,75px); letter-spacing:-.04em; line-height:1.26; margin:25px 0; font-weight:500; }
.demo-intro h1 em { color:#4d796e; font-style:normal; }
.demo-subtitle { max-width:610px; font:15px/2 system-ui,sans-serif; color:#627b72; }
.primary-link { display:inline-flex; align-items:center; gap:32px; margin-top:35px; padding:15px 25px; background:#284d46; color:white; text-decoration:none; font:13px system-ui,sans-serif; }
.demo-aside { border-left:1px solid #bfcfc6; padding:12px 0 0 22px; }
.demo-aside strong { display:block; margin:18px 0 10px; font-size:19px; }
.demo-aside p { color:#74837e; font:13px/1.9 system-ui,sans-serif; }
.demo-graph-section { background:#eaf0eb; padding:85px clamp(24px,5vw,72px) 110px; }
.demo-section-heading, .graph-tools, .graph-layout { max-width:1250px; margin-left:auto; margin-right:auto; }
.demo-section-heading { display:flex; align-items:end; justify-content:space-between; gap:16px; }
.demo-section-heading h2, .demo-about h2 { font-size:clamp(30px,4vw,50px); font-weight:500; margin:16px 0 0; letter-spacing:-.025em; }
.demo-counter { font:13px system-ui,sans-serif; color:#607a72; }
.graph-tools { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:14px; padding:24px 0 16px; }
.search-field input { background:#fff; color:#203533; padding:12px 16px; width:min(320px,80vw); border:1px solid #ced9d2; border-radius:5px; font:14px system-ui,sans-serif; }
.filter-set { display:flex; flex-wrap:wrap; gap:8px; }
.filter-set button { border:1px solid #c6d5ca; background:transparent; color:#60786f; cursor:pointer; padding:9px 15px; border-radius:4px; font:13px system-ui,sans-serif; }
.filter-set button[aria-pressed="true"] { background:#284d46; border-color:#284d46; color:white; }
.graph-layout { display:grid; grid-template-columns:minmax(0,1fr) 275px; gap:14px; align-items:stretch; }
.graph-canvas { position:relative; min-width:0; overflow-x:auto; background:#f7faf7; }
.graph-canvas svg { display:block; width:100%; min-width:650px; height:auto; }
.demo-node { cursor:pointer; outline:none; }
.demo-node circle { transition:fill .2s ease,stroke .2s ease; }
.demo-node:focus-visible circle { stroke:#e19661; stroke-width:4px; }
.canvas-footnote { position:absolute; bottom:12px; left:16px; color:#91a29a; font:10px system-ui,sans-serif; letter-spacing:.1em; }
.detail-panel { background:#fff; padding:30px 24px; display:flex; flex-direction:column; min-height:340px; }
.node-type { display:block; margin-top:45px; font:12px system-ui,sans-serif; }
.detail-panel h3 { margin:10px 0 16px; font-size:30px; font-weight:500; }
.detail-panel p { color:#698077; font:13px/2 system-ui,sans-serif; }
.detail-footer { display:flex; justify-content:space-between; margin-top:auto; padding-top:35px; border-bottom:1px solid #e6eee9; padding-bottom:12px; font:13px system-ui,sans-serif; }
.detail-panel .demo-note { color:#99aaa1; font-size:11px; margin-top:17px; }
.demo-about { max-width:1400px; padding:95px clamp(24px,5vw,72px) 110px; margin:auto; }
.about-steps { display:grid; grid-template-columns:repeat(4,1fr); gap:24px; margin-top:55px; }
.about-steps div { border-top:1px solid #b7cac1; padding-top:24px; }
.about-steps span { color:#87a398; font:12px system-ui,sans-serif; }
.about-steps strong { display:block; margin:17px 0; font-size:23px; }
.about-steps p { color:#758a80; font:13px/1.9 system-ui,sans-serif; }
.demo-footer { padding:25px clamp(24px,5vw,72px); border-top:1px solid #dae5dc; display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; color:#65786f; font:12px system-ui,sans-serif; }
@media(max-width:880px) { .demo-intro { grid-template-columns:1fr; } .demo-aside { max-width:580px; } .graph-layout { grid-template-columns:1fr; } .detail-panel { min-height:240px; } .about-steps { grid-template-columns:repeat(2,1fr); } }
@media(max-width:540px) { .demo-header { align-items:start; flex-direction:column; } .demo-header nav { gap:15px; } .demo-intro { padding-top:55px; padding-bottom:60px; } .demo-graph-section { padding-top:60px; } .demo-section-heading { align-items:start; flex-direction:column; } .about-steps { grid-template-columns:1fr; } }
@media(prefers-reduced-motion:reduce) { .demo-node circle { transition:none; } }
</style>
