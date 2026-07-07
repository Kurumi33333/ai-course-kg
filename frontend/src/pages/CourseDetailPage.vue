<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { extractionApi, resourceApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/layout/PageHeader.vue'
import ExtractionTaskList from '../components/course/ExtractionTaskList.vue'
import ResourceList from '../components/course/ResourceList.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { ExtractionTask, Resource } from '../types'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const courseStore = useCourseStore()
const courseId = Number(route.params.courseId)
const resources = ref<Resource[]>([])
const tasks = ref<ExtractionTask[]>([])
const loading = ref(true)
const uploading = ref(false)
const extractingId = ref<number | null>(null)
const error = ref('')
let timer: number | undefined

async function load() {
  loading.value = true
  error.value = ''
  try {
    await courseStore.loadCourse(courseId)
    resources.value = (await resourceApi.list(courseId)).items
    tasks.value = (await extractionApi.list(courseId)).items
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

async function upload(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  uploading.value = true
  error.value = ''
  try {
    await resourceApi.upload(courseId, file)
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    uploading.value = false
  }
}

async function extract(resource: Resource) {
  extractingId.value = resource.id
  error.value = ''
  try {
    const task = await extractionApi.start(resource.id)
    tasks.value = [task, ...tasks.value]
    pollTask(task.id)
  } catch (err) {
    error.value = errorText(err)
  } finally {
    extractingId.value = null
  }
}

function pollTask(taskId: number) {
  timer = window.setInterval(async () => {
    const task = await extractionApi.task(taskId)
    tasks.value = tasks.value.map((item) => (item.id === task.id ? task : item))
    if (task.status === 'completed' || task.status === 'failed') {
      window.clearInterval(timer)
      if (task.status === 'completed') router.push(`/courses/${courseId}/review/${task.id}`)
    }
  }, 1800)
}

onMounted(load)
onUnmounted(() => timer && window.clearInterval(timer))
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <PageHeader :title="courseStore.currentCourse?.name || '课程详情'" :description="courseStore.currentCourse?.description || '资源、抽取和图谱入口'">
          <RouterLink :to="`/courses/${courseId}/graph`"><AppButton icon="graph">图谱</AppButton></RouterLink>
        </PageHeader>
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <LoadingState v-if="loading" label="加载课程详情" />
        <div v-else class="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <SmoothCard>
            <div class="mb-4 flex items-center justify-between">
              <h2 class="text-xl font-semibold">资源</h2>
              <label v-if="auth.isAdmin" class="inline-flex">
                <input class="hidden" type="file" accept=".txt,.docx,.pdf" @change="upload" />
                <AppButton icon="upload" :loading="uploading">上传</AppButton>
              </label>
            </div>
            <EmptyState v-if="!resources.length" title="暂无资源" />
            <ResourceList v-else :resources="resources" :extracting-id="extractingId" @extract="extract" />
          </SmoothCard>
          <SmoothCard>
            <h2 class="mb-4 text-xl font-semibold">抽取任务</h2>
            <EmptyState v-if="!tasks.length" title="暂无抽取任务" />
            <ExtractionTaskList v-else :tasks="tasks" />
          </SmoothCard>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
