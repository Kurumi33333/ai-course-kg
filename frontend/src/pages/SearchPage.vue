<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { graphApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { useCourseStore } from '../stores/course.store'
import type { SearchResult } from '../types'

const router = useRouter()
const courseStore = useCourseStore()
const query = ref('')
const loading = ref(false)
const error = ref('')
const searched = ref(false)
const results = ref<SearchResult[]>([])
const currentCourse = computed(() => courseStore.courses[0] || null)

async function ensureCourses() {
  if (!courseStore.courses.length) await courseStore.loadCourses()
}

async function search() {
  const keyword = query.value.trim()
  searched.value = true
  results.value = []
  if (!keyword) return
  loading.value = true
  error.value = ''
  try {
    await ensureCourses()
    if (!currentCourse.value) return
    results.value = await graphApi.search(currentCourse.value.id, keyword)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

function openGraph() {
  const course = currentCourse.value
  router.push(course ? `/courses/${course.id}/graph` : '/courses')
}

onMounted(ensureCourses)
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
            <input v-model="query" class="h-14 flex-1 border-0 bg-transparent text-xl outline-none" placeholder="输入知识点关键词" @keyup.enter="search" />
          </div>
          <AppButton class="h-14" icon="search" :loading="loading" @click="search">搜索</AppButton>
        </div>

        <LoadingState v-if="loading" label="搜索中" />
        <section v-else class="section-card grid gap-4 p-0 xl:grid-cols-[1.05fr_0.95fr]">
          <div class="divide-y divide-[var(--kg-border)]">
            <EmptyState v-if="!currentCourse" class="m-6" title="暂无课程" description="创建课程并写入正式图谱后才能搜索。" />
            <EmptyState v-else-if="searched && !results.length" class="m-6" title="暂无搜索结果" description="当前课程中没有匹配的正式知识点。" />
            <EmptyState v-else-if="!searched" class="m-6" title="输入关键词开始搜索" description="搜索范围为当前课程已入库的正式知识点。" />
            <RouterLink v-for="item in results" :key="item.node_id" :to="`/nodes/${item.node_id}`" class="block p-6">
              <div class="flex items-start justify-between gap-4">
                <div>
                  <div class="flex items-center gap-3">
                    <h2 class="text-2xl font-extrabold">{{ item.name }}</h2>
                    <StatusBadge :value="item.type" tone="info" />
                  </div>
                  <p class="mt-4 text-sm text-[var(--kg-muted-foreground)]">{{ item.chapter || '未标注章节' }}</p>
                </div>
                <StatusBadge v-if="item.relation_type" :value="item.relation_type" tone="muted" />
              </div>
            </RouterLink>
            <p v-if="searched && currentCourse" class="p-4 text-sm text-[var(--kg-muted-foreground)]">共找到 {{ results.length }} 条结果</p>
          </div>

          <aside class="border-l border-[var(--kg-border)] p-6">
            <h2 class="mb-5 text-xl font-extrabold">当前课程</h2>
            <EmptyState v-if="!currentCourse" title="未选择课程" description="先创建课程，再进行搜索。" />
            <div v-else class="space-y-4">
              <div class="rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-5">
                <p class="text-sm text-[var(--kg-muted-foreground)]">课程</p>
                <p class="mt-2 text-2xl font-extrabold">{{ currentCourse.name }}</p>
              </div>
              <div class="grid grid-cols-3 gap-3 text-center">
                <div class="rounded-[var(--kg-radius-md)] bg-slate-50 p-4">
                  <p class="text-xl font-extrabold">{{ currentCourse.resource_count }}</p>
                  <p class="mt-1 text-xs text-[var(--kg-muted-foreground)]">资源</p>
                </div>
                <div class="rounded-[var(--kg-radius-md)] bg-slate-50 p-4">
                  <p class="text-xl font-extrabold">{{ currentCourse.node_count }}</p>
                  <p class="mt-1 text-xs text-[var(--kg-muted-foreground)]">知识点</p>
                </div>
                <div class="rounded-[var(--kg-radius-md)] bg-slate-50 p-4">
                  <p class="text-xl font-extrabold">{{ currentCourse.relation_count }}</p>
                  <p class="mt-1 text-xs text-[var(--kg-muted-foreground)]">关系</p>
                </div>
              </div>
              <div class="text-center"><AppButton variant="secondary" @click="openGraph">查看完整图谱</AppButton></div>
            </div>
          </aside>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
