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
  { icon: 'book', label: '课程', value: courseStore.courses.length, tone: 'blue' },
  { icon: 'check', label: '知识点', value: totalNodes.value, tone: 'green' },
  { icon: 'relation', label: '知识关系', value: totalRelations.value, tone: 'blue' },
  { icon: 'file', label: '学习资源', value: totalResources.value, tone: 'purple' },
])
const firstCourse = computed(() => courseStore.courses[0] || null)
const nextActions = computed(() => [
  { title: '查看课程', description: '进入课程详情、上传资源并发起抽取', to: firstCourse.value ? `/courses/${firstCourse.value.id}` : '/courses', icon: 'book' },
  { title: '探索图谱', description: '查看 Review 后的正式知识图谱', to: firstCourse.value ? `/courses/${firstCourse.value.id}/graph` : '/courses', icon: 'relation' },
  { title: '搜索知识点', description: '按关键词检索正式知识点', to: '/search', icon: 'search' },
  { title: '学习路径', description: '基于前置关系生成学习链路', to: '/learning-path', icon: 'path' },
])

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
        <PageHeader :title="`欢迎回来，${auth.user?.username || '同学'}`" description="基于 AI 与知识图谱的智能学习平台" />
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
          <section class="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <SmoothCard>
              <div class="mb-5 flex items-center justify-between">
                <h2 class="text-xl font-extrabold">我的课程</h2>
                <RouterLink class="text-sm font-semibold text-[var(--kg-primary)]" to="/courses">查看全部</RouterLink>
              </div>
              <EmptyState v-if="!courseStore.courses.length" title="暂无课程" description="admin 创建课程后开始上传资源" />
              <div v-else class="space-y-4">
                <RouterLink v-for="course in courseStore.courses" :key="course.id" :to="`/courses/${course.id}`" class="block rounded-[var(--kg-radius-lg)] bg-gradient-to-r from-blue-50 to-white p-4">
                  <div class="flex gap-4">
                    <div class="grid h-28 w-28 shrink-0 place-items-center rounded-[var(--kg-radius-md)] bg-gradient-to-br from-blue-400 to-blue-100 text-white">
                      <SolarIcon name="book" :size="34" />
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-3">
                        <h3 class="truncate text-lg font-extrabold">{{ course.name }}</h3>
                        <span class="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[var(--kg-primary)]">{{ course.code || '课程' }}</span>
                      </div>
                      <p class="mt-3 line-clamp-2 text-sm text-[var(--kg-muted-foreground)]">{{ course.description || '暂无描述' }}</p>
                      <p class="mt-5 text-sm text-[var(--kg-muted-foreground)]">{{ course.resource_count }} 资源 · {{ course.node_count }} 知识点 · {{ course.relation_count }} 关系</p>
                    </div>
                  </div>
                </RouterLink>
              </div>
            </SmoothCard>

            <SmoothCard>
              <h2 class="mb-5 text-xl font-extrabold">下一步</h2>
              <div class="grid gap-4 md:grid-cols-2">
                <RouterLink v-for="item in nextActions" :key="item.title" :to="item.to" class="rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-4">
                  <div class="flex items-center gap-4">
                    <div class="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon :name="item.icon" /></div>
                    <div>
                      <p class="font-bold">{{ item.title }}</p>
                      <p class="mt-1 text-sm text-[var(--kg-muted-foreground)]">{{ item.description }}</p>
                    </div>
                  </div>
                </RouterLink>
              </div>
            </SmoothCard>
          </section>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
