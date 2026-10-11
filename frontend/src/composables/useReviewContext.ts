import { computed, onBeforeUnmount, ref, watch, type ComputedRef, type Ref } from 'vue'
import { courseApi, resourceApi, reviewApi } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope } from '../lib/async'
import type { Course, ExtractionTask, Resource } from '../types'
import type { ReviewCounts } from '../types/review'
import { useCourseStore } from '../stores/course.store'

export function useReviewContext(courseId: ComputedRef<number>, taskId: Ref<number | null>) {
  const courseStore = useCourseStore()
  const course = computed<Course | null>(() => (
    courseStore.currentCourse?.id === courseId.value
      ? courseStore.currentCourse
      : courseStore.courses.find((item) => item.id === courseId.value) ?? null
  ))
  const resources = ref<Resource[]>([])
  const tasks = ref<ExtractionTask[]>([])
  const summaryCounts = ref<ReviewCounts | null>(null)
  const loadError = ref('')
  const loadedCourseId = ref<number | null>(null)
  const currentSummaryCounts = computed(() => (
    loadedCourseId.value === courseId.value ? summaryCounts.value : null
  ))
  const contextLoading = ref(false)
  const requestScope = createLatestRequestScope()

  const contextError = computed(() => {
    if (loadError.value) return loadError.value
    if (loadedCourseId.value !== courseId.value || !taskId.value) return ''
    if (!tasks.value.some((task) => task.id === taskId.value)) return '该审核任务不属于当前课程。'
    return ''
  })

  async function load() {
    const request = requestScope.begin()
    if (!request) return
    const requestedCourseId = courseId.value
    loadError.value = ''
    contextLoading.value = true

    if (loadedCourseId.value !== null && loadedCourseId.value !== requestedCourseId) {
      resources.value = []
      tasks.value = []
      summaryCounts.value = null
      loadedCourseId.value = null
    }

    const isCurrentLoad = () => (
      request.isCurrent()
      && requestedCourseId === courseId.value
    )

    try {
      const [courseData, resourceData, summary] = await Promise.all([
        courseApi.detail(requestedCourseId, { signal: request.signal }),
        resourceApi.list(requestedCourseId, { signal: request.signal }),
        reviewApi.summary(requestedCourseId, { signal: request.signal }),
      ])
      if (!isCurrentLoad()) return
      courseStore.setCurrentCourse(courseData)
      resources.value = resourceData.items
      tasks.value = summary.tasks
      summaryCounts.value = summary.counts
      loadedCourseId.value = requestedCourseId
    } catch (cause) {
      if (isCurrentLoad()) loadError.value = errorText(cause)
    } finally {
      if (isCurrentLoad()) contextLoading.value = false
      request.release()
    }
  }

  watch(courseId, () => void load(), { immediate: true })
  onBeforeUnmount(requestScope.dispose)

  return { contextError, contextLoading, course, load, resources, summaryCounts: currentSummaryCounts, tasks }
}
