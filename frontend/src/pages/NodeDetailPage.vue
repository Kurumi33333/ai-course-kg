<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { graphApi } from '../api'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppTab from '../components/primitives/AppTab.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useCourseStore } from '../stores/course.store'
import type { KnowledgeNode } from '../types'

type NodeDetail = KnowledgeNode & {
  prerequisites?: KnowledgeNode[]
  successors?: KnowledgeNode[]
  applications?: KnowledgeNode[]
  related?: KnowledgeNode[]
}

const route = useRoute()
const courseStore = useCourseStore()
const error = ref('')
const node = ref<NodeDetail | null>(null)
const activeTab = ref('概览')
const fallback = {
  id: Number(route.params.nodeId || 1),
  course_id: 1,
  name: '神经网络',
  type: '概念',
  chapter: '人工智能基础',
  description: '神经网络是一种受生物神经系统启发的计算模型，由大量简单单元相互连接组成，用于模拟复杂的非线性映射关系。',
  keywords: ['机器学习'],
  keywords_text: '机器学习',
  created_by_ai: false,
  prerequisites: [{ id: 11, course_id: 1, name: '线性代数', type: '基础知识', created_by_ai: false }],
  successors: [{ id: 21, course_id: 1, name: '深度学习', type: '本课程', created_by_ai: false }],
  applications: [],
  related: [],
} as NodeDetail
const resources = [
  ['神经网络基础讲义.pdf', '文档', 'PDF', '预览', 'file'],
  ['神经网络原理与实现（视频课）', '视频', 'MP4', '播放', 'play'],
  ['神经网络结构与训练.pptx', '课件', 'PPTX', '预览', 'file'],
  ['深度学习与神经网络入门指南', '链接', '', '访问', 'resource'],
]

async function load() {
  try {
    if (!courseStore.courses.length) await courseStore.loadCourses()
    if (!courseStore.courses.length) {
      node.value = fallback
      return
    }
    const courseGraph = await graphApi.graph(courseStore.courses[0].id)
    const exists = courseGraph.nodes.some((item) => item.node_id === Number(route.params.nodeId))
    node.value = exists ? await graphApi.node(Number(route.params.nodeId)) : fallback
  } catch (err) {
    node.value = fallback
    error.value = err instanceof Error ? err.message : ''
  }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <div class="mb-8 text-sm text-[var(--kg-muted-foreground)]">知识图谱 〉 知识点详情</div>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <template v-if="node">
          <header class="mb-8 flex flex-wrap items-center justify-between gap-6">
            <div class="flex items-center gap-5">
              <div class="grid h-20 w-20 place-items-center rounded-full bg-emerald-50 text-emerald-500"><SolarIcon name="relation" :size="38" /></div>
              <div>
                <div class="flex items-center gap-3">
                  <h1 class="text-[28px] font-extrabold">{{ node.name }}</h1>
                  <StatusBadge :value="node.chapter || '人工智能基础'" tone="info" />
                </div>
                <p class="mt-3 max-w-[900px] text-sm leading-6 text-[var(--kg-muted-foreground)]">{{ node.description }}</p>
              </div>
            </div>
            <div class="flex gap-4">
              <AppButton icon="add">加入学习路径</AppButton>
              <AppButton icon="bookmark" variant="secondary" size="icon" />
            </div>
          </header>

          <div class="mb-6 flex gap-10 border-b border-[var(--kg-border)]">
            <AppTab v-for="tab in ['概览', '关系', '资源', '笔记']" :key="tab" :active="activeTab === tab" @click="activeTab = tab">{{ tab }}</AppTab>
          </div>

          <section class="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
            <div class="space-y-6">
              <SmoothCard>
                <h2 class="mb-5 text-lg font-extrabold">基本信息</h2>
                <dl class="grid grid-cols-[120px_1fr] gap-y-4 text-sm">
                  <dt class="text-[var(--kg-muted-foreground)]">类型</dt><dd>{{ node.type }}</dd>
                  <dt class="text-[var(--kg-muted-foreground)]">难度</dt><dd>中等</dd>
                  <dt class="text-[var(--kg-muted-foreground)]">热度</dt><dd>95</dd>
                  <dt class="text-[var(--kg-muted-foreground)]">所属课程</dt><dd class="text-[var(--kg-primary)]">{{ node.chapter || '人工智能基础' }}</dd>
                  <dt class="text-[var(--kg-muted-foreground)]">知识点ID</dt><dd>KN-2024-000123</dd>
                </dl>
              </SmoothCard>
              <SmoothCard>
                <h2 class="mb-4 text-lg font-extrabold">知识点描述</h2>
                <p class="text-sm leading-7 text-slate-600">{{ node.description }}</p>
              </SmoothCard>
              <SmoothCard>
                <h2 class="mb-4 text-lg font-extrabold">学习建议</h2>
                <div class="grid gap-3 md:grid-cols-3">
                  <div class="rounded-[var(--kg-radius-md)] border border-[var(--kg-border)] p-3 text-sm">建议先学习前置知识</div>
                  <div class="rounded-[var(--kg-radius-md)] border border-[var(--kg-border)] p-3 text-sm">配合资源学习</div>
                  <div class="rounded-[var(--kg-radius-md)] border border-[var(--kg-border)] p-3 text-sm">完成练习巩固</div>
                </div>
              </SmoothCard>
            </div>

            <div class="space-y-6">
              <SmoothCard>
                <div class="mb-5 flex items-center justify-between">
                  <h2 class="text-lg font-extrabold">知识点关系</h2>
                  <div class="flex gap-4 text-xs text-[var(--kg-muted-foreground)]"><span>● 前置知识</span><span>● 后续知识</span></div>
                </div>
                <div class="space-y-6">
                  <div>
                    <p class="mb-3 font-bold text-[var(--kg-primary)]">前置知识（6）</p>
                    <div class="grid gap-3 md:grid-cols-3">
                      <div v-for="name in ['线性代数', '概率论', '微积分', '向量运算', '矩阵运算', '激活函数']" :key="name" class="rounded-[var(--kg-radius-md)] border border-blue-100 bg-blue-50 p-4 font-bold text-[var(--kg-primary)]">{{ name }}<p class="mt-1 text-xs font-medium text-slate-500">基础知识</p></div>
                    </div>
                  </div>
                  <div>
                    <p class="mb-3 font-bold text-emerald-600">后续知识（6）</p>
                    <div class="grid gap-3 md:grid-cols-3">
                      <div v-for="name in ['深度学习', '卷积神经网络', '循环神经网络', '生成对抗网络', '迁移学习', '注意力机制']" :key="name" class="rounded-[var(--kg-radius-md)] border border-emerald-100 bg-emerald-50 p-4 font-bold text-emerald-700">{{ name }}<p class="mt-1 text-xs font-medium text-slate-500">本课程</p></div>
                    </div>
                  </div>
                </div>
              </SmoothCard>

              <SmoothCard>
                <div class="mb-5 flex items-center justify-between"><h2 class="text-lg font-extrabold">相关资源（4）</h2><span class="text-sm font-semibold text-[var(--kg-primary)]">查看更多 〉</span></div>
                <div class="space-y-3">
                  <article v-for="item in resources" :key="item[0]" class="flex items-center justify-between rounded-[var(--kg-radius-md)] border border-[var(--kg-border)] p-4">
                    <div class="flex items-center gap-3">
                      <div class="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon :name="item[4]" /></div>
                      <div><p class="font-bold">{{ item[0] }}</p><p class="mt-1 text-xs text-[var(--kg-muted-foreground)]">李老师　2024-05-10　{{ item[2] }}</p></div>
                    </div>
                    <AppButton size="sm" variant="secondary">{{ item[3] }}</AppButton>
                  </article>
                </div>
              </SmoothCard>
            </div>
          </section>
        </template>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
