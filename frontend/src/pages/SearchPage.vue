<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { graphApi } from '../api'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppTab from '../components/primitives/AppTab.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useCourseStore } from '../stores/course.store'
import type { SearchResult } from '../types'

const router = useRouter()
const courseStore = useCourseStore()
const query = ref('深度学习')
const activeTab = ref('全部')
const loading = ref(false)
const error = ref('')
const results = ref<SearchResult[]>([])
const demoResults: SearchResult[] = [
  { node_id: 1, name: '深度学习', type: '知识点', chapter: '人工智能基础', relation_type: '98%' },
  { node_id: 2, name: '深度神经网络', type: '知识点', chapter: '人工智能基础', relation_type: '95%' },
  { node_id: 3, name: '深度卷积神经网络', type: '知识点', chapter: '计算机视觉', relation_type: '94%' },
  { node_id: 4, name: '深度强化学习', type: '知识点', chapter: '强化学习', relation_type: '93%' },
]

async function search() {
  loading.value = true
  error.value = ''
  try {
    if (!courseStore.courses.length) await courseStore.loadCourses()
    const course = courseStore.courses[0]
    results.value = course ? await graphApi.search(course.id, query.value) : demoResults
    if (!results.value.length) results.value = demoResults
  } catch (err) {
    results.value = demoResults
    error.value = err instanceof Error ? err.message : ''
  } finally {
    loading.value = false
  }
}

function openGraph() {
  const course = courseStore.courses[0]
  router.push(course ? `/courses/${course.id}/graph` : '/courses')
}

onMounted(search)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <h1 class="mb-8 text-[28px] font-extrabold">智能搜索与检索结果</h1>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <div class="mb-8 flex max-w-[760px] overflow-hidden rounded-[var(--kg-radius-md)] border border-blue-200 bg-white shadow-[var(--kg-shadow-card)]">
          <div class="flex flex-1 items-center gap-3 px-5">
            <SolarIcon name="search" :size="24" />
            <input v-model="query" class="h-14 flex-1 border-0 bg-transparent text-xl outline-none" @keyup.enter="search" />
          </div>
          <AppButton class="h-14" icon="search" :loading="loading" @click="search">搜索</AppButton>
        </div>

        <div class="mb-5 flex gap-10 border-b border-[var(--kg-border)]">
          <AppTab v-for="tab in ['全部', '知识点（32）', '资源（18）', '关系（56）']" :key="tab" :active="activeTab === tab" @click="activeTab = tab">{{ tab }}</AppTab>
        </div>

        <section class="section-card grid gap-4 p-0 xl:grid-cols-[1.05fr_0.95fr]">
          <div class="divide-y divide-[var(--kg-border)]">
            <RouterLink v-for="item in results" :key="item.name" :to="`/nodes/${item.node_id}`" class="block p-6">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <div class="flex items-center gap-3">
                    <h2 class="text-2xl font-extrabold">{{ item.name }}</h2>
                    <StatusBadge value="知识点" tone="info" />
                  </div>
                  <p class="mt-4 max-w-[620px] leading-7 text-[var(--kg-muted-foreground)]">
                    {{ item.name }} 是机器学习的重要概念，关联课程中的核心模型、算法与应用场景。
                  </p>
                  <p class="mt-4 text-sm text-[var(--kg-muted-foreground)]">{{ item.chapter || '人工智能基础' }}　|　更新：2024-05-31</p>
                </div>
                <span class="rounded-[var(--kg-radius-md)] bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-600">相关度 {{ item.relation_type || '98%' }}</span>
              </div>
            </RouterLink>
            <p class="p-4 text-sm text-[var(--kg-muted-foreground)]">共找到 {{ results.length || 32 }} 条结果</p>
          </div>

          <aside class="border-l border-[var(--kg-border)] p-6">
            <h2 class="mb-10 text-xl font-extrabold">知识图谱视图</h2>
            <div class="relative mx-auto grid h-[520px] max-w-[520px] place-items-center">
              <div class="gradient-blue rounded-[var(--kg-radius-lg)] px-8 py-4 text-xl font-extrabold text-white shadow-[var(--kg-shadow-floating)]">深度学习</div>
              <div class="absolute left-8 top-24 rounded-[var(--kg-radius-md)] bg-violet-50 px-5 py-3 font-bold text-slate-700">神经网络优化</div>
              <div class="absolute right-10 top-24 rounded-[var(--kg-radius-md)] bg-violet-50 px-5 py-3 font-bold text-slate-700">表示学习</div>
              <div class="absolute left-6 top-56 rounded-[var(--kg-radius-md)] bg-emerald-50 px-5 py-3 font-bold text-slate-700">强化学习</div>
              <div class="absolute right-0 top-56 rounded-[var(--kg-radius-md)] bg-blue-50 px-5 py-3 font-bold text-slate-700">卷积神经网络</div>
              <div class="absolute bottom-24 left-10 rounded-[var(--kg-radius-md)] bg-emerald-50 px-5 py-3 font-bold text-slate-700">循环神经网络</div>
              <div class="absolute bottom-10 left-1/2 -translate-x-1/2 rounded-[var(--kg-radius-md)] bg-emerald-50 px-5 py-3 font-bold text-slate-700">生成对抗网络</div>
            </div>
            <div class="text-center"><AppButton variant="secondary" @click="openGraph">查看完整图谱</AppButton></div>
          </aside>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
