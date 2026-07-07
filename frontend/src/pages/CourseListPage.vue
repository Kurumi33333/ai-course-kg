<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { courseApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/layout/PageHeader.vue'
import CourseCard from '../components/course/CourseCard.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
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
        <PageHeader title="课程" description="多课程知识图谱管理" />
        <ErrorState v-if="error" class="mb-4" :message="error" />
        <SmoothCard v-if="auth.isAdmin" class="mb-6">
          <form class="grid gap-3 md:grid-cols-[1fr_180px_2fr_auto]" @submit.prevent="createCourse">
            <input v-model="name" class="field" placeholder="课程名称" required />
            <input v-model="code" class="field" placeholder="代码" />
            <input v-model="description" class="field" placeholder="描述" />
            <AppButton type="submit" icon="add" :loading="saving">创建</AppButton>
          </form>
        </SmoothCard>
        <LoadingState v-if="loading" label="加载课程" />
        <EmptyState v-else-if="!courseStore.courses.length" title="暂无课程" description="admin 创建课程后开始上传资源" />
        <div v-else class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <CourseCard v-for="course in courseStore.courses" :key="course.id" :course="course" />
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
