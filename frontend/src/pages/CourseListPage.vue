<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { courseApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/layout/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import { dashboardTrendHeights } from '../design/tokens'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'

const auth = useAuthStore()
const courseStore = useCourseStore()
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const name = ref('')
const code = ref('')
const description = ref('')
const totalNodes = computed(() => courseStore.courses.reduce((sum, course) => sum + course.node_count, 0))
const totalRelations = computed(() => courseStore.courses.reduce((sum, course) => sum + course.relation_count, 0))
const totalResources = computed(() => courseStore.courses.reduce((sum, course) => sum + course.resource_count, 0))
const stats = computed(() => [
  { icon: 'book', label: '我的课程', value: courseStore.courses.length || 2, tone: 'blue' },
  { icon: 'check', label: '知识点', value: totalNodes.value || 1568, tone: 'green' },
  { icon: 'relation', label: '知识关系', value: totalRelations.value || 2387, tone: 'blue' },
  { icon: 'file', label: '学习资源', value: totalResources.value || 12, tone: 'purple' },
])
const recentItems = [
  ['神经网络基础', '人工智能基础', '2024-05-31 10:25'],
  ['决策树算法', '人工智能基础', '2024-05-30 14:18'],
  ['链表的基本操作', '数据结构', '2024-05-29 09:47'],
  ['字符串匹配', '数据结构', '2024-05-28 16:22'],
]
const recommendations = [
  ['知识图谱探索', '可视化探索课程知识体系', '去探索', 'relation'],
  ['学习路径推荐', '个性化学习路径规划', '去查看', 'path'],
  ['薄弱知识强化', '针对薄弱点智能练习', '去提升', 'target'],
  ['学习资源推荐', '精选优质学习资源', '去查看', 'bookmark'],
]

async function load() {
  loading.value = true
  error.value = ''
  try {
    await courseStore.loadCourses()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function createCourse() {
  saving.value = true
  error.value = ''
  try {
    await courseApi.create({ name: name.value, code: code.value, description: description.value })
    name.value = ''
    code.value = ''
    description.value = ''
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <PageHeader :title="`欢迎回来，${auth.user?.username || '张同学'}`" description="基于 AI 与知识图谱的智能学习平台" />
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载首页数据" />
        <div v-else class="space-y-6">
          <section class="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            <article v-for="item in stats" :key="item.label" class="section-card flex items-center gap-5 p-6">
              <div class="grid h-14 w-14 place-items-center rounded-2xl" :class="item.tone === 'green' ? 'bg-emerald-50 text-emerald-500' : item.tone === 'purple' ? 'bg-violet-50 text-violet-500' : 'bg-blue-50 text-[var(--kg-primary)]'">
                <SolarIcon :name="item.icon" :size="26" />
              </div>
              <div>
                <p class="text-3xl font-extrabold text-[var(--kg-primary)]">{{ item.value }}</p>
                <p class="text-sm font-medium text-[var(--kg-muted-foreground)]">{{ item.label }}</p>
              </div>
            </article>
          </section>

        <SmoothCard v-if="auth.isAdmin" class="mb-6">
          <form class="grid gap-3 md:grid-cols-[1fr_180px_2fr_auto]" @submit.prevent="createCourse">
            <input v-model="name" class="field" placeholder="课程名称" required />
            <input v-model="code" class="field" placeholder="代码" />
            <input v-model="description" class="field" placeholder="描述" />
            <AppButton type="submit" icon="add" :loading="saving">创建</AppButton>
          </form>
        </SmoothCard>
          <section class="grid gap-6 xl:grid-cols-[1.1fr_0.9fr_1fr]">
            <SmoothCard>
              <div class="mb-5 flex items-center justify-between">
                <h2 class="text-xl font-extrabold">我的课程</h2>
                <RouterLink class="text-sm font-semibold text-[var(--kg-primary)]" to="/courses">查看全部</RouterLink>
              </div>
              <EmptyState v-if="!courseStore.courses.length" title="暂无课程" description="admin 创建课程后开始上传资源" />
              <div v-else class="space-y-4">
                <RouterLink v-for="course in courseStore.courses.slice(0, 2)" :key="course.id" :to="`/courses/${course.id}`" class="block rounded-[var(--kg-radius-lg)] bg-gradient-to-r from-blue-50 to-white p-4">
                  <div class="flex gap-4">
                    <div class="grid h-28 w-28 shrink-0 place-items-center rounded-[var(--kg-radius-md)] bg-gradient-to-br from-blue-400 to-blue-100 text-white">
                      <SolarIcon name="book" :size="34" />
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-3">
                        <h3 class="truncate text-lg font-extrabold">{{ course.name }}</h3>
                        <span class="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[var(--kg-primary)]">进行中</span>
                      </div>
                      <p class="mt-3 text-sm text-[var(--kg-muted-foreground)]">授课教师：系统管理员</p>
                      <p class="mt-5 text-sm text-[var(--kg-muted-foreground)]">学习进度</p>
                      <div class="mt-2 h-2 overflow-hidden rounded-full bg-blue-100"><div class="h-full w-[68%] rounded-full bg-[var(--kg-primary)]" /></div>
                    </div>
                  </div>
                </RouterLink>
              </div>
            </SmoothCard>

            <SmoothCard>
              <h2 class="mb-5 text-xl font-extrabold">最近学习</h2>
              <div class="space-y-5">
                <article v-for="item in recentItems" :key="item[0]" class="flex items-center gap-3">
                  <div class="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon name="file" /></div>
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-semibold">{{ item[0] }}</p>
                    <p class="text-sm text-[var(--kg-muted-foreground)]">{{ item[1] }}</p>
                  </div>
                  <span class="text-xs text-[var(--kg-muted-foreground)]">{{ item[2] }}</span>
                </article>
              </div>
              <div class="mt-6 border-t border-[var(--kg-border)] pt-4 text-center">
                <RouterLink class="text-sm font-semibold text-[var(--kg-primary)]" to="/search">查看全部学习记录</RouterLink>
              </div>
            </SmoothCard>

            <SmoothCard>
              <div class="mb-6 flex items-center justify-between">
                <h2 class="text-xl font-extrabold">学习趋势</h2>
                <span class="rounded-xl border border-[var(--kg-border)] px-3 py-2 text-sm text-[var(--kg-muted-foreground)]">本周学习时长</span>
              </div>
              <p class="text-4xl font-extrabold">12.5 <span class="text-base font-medium text-[var(--kg-muted-foreground)]">小时</span></p>
              <p class="mt-2 text-sm text-emerald-600">较上周 ↑ 18.6%</p>
              <div class="mt-8 grid h-48 grid-cols-6 items-end gap-4 border-b border-[var(--kg-border)] px-4">
                <div v-for="h in dashboardTrendHeights" :key="h" class="learning-trend-bar rounded-t-lg" :style="{ height: `${h}px` }" />
              </div>
              <div class="mt-3 grid grid-cols-6 px-4 text-center text-sm text-[var(--kg-muted-foreground)]"><span>一</span><span>二</span><span>三</span><span>四</span><span>六</span><span>日</span></div>
            </SmoothCard>
          </section>

          <SmoothCard>
            <h2 class="mb-5 text-xl font-extrabold">为你推荐</h2>
            <div class="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
              <RouterLink v-for="item in recommendations" :key="item[0]" :to="item[2] === '去探索' ? (courseStore.courses[0] ? `/courses/${courseStore.courses[0].id}/graph` : '/courses') : item[2] === '去查看' ? '/learning-path' : '/search'" class="rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-4">
                <div class="flex items-center gap-4">
                  <div class="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon :name="item[3]" /></div>
                  <div>
                    <p class="font-bold">{{ item[0] }}</p>
                    <p class="mt-1 text-sm text-[var(--kg-muted-foreground)]">{{ item[1] }}</p>
                    <p class="mt-2 text-sm font-semibold text-[var(--kg-primary)]">{{ item[2] }} 〉</p>
                  </div>
                </div>
              </RouterLink>
            </div>
          </SmoothCard>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
