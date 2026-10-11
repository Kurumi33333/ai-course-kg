import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { courseApi, extractionApi, graphApi, reviewApi, type PageRequestOptions } from '../api'
import { errorText } from '../lib/apiError'
import { createLatestRequestScope, withMinDelay } from '../lib/async'
import { exportDashboardReport } from '../lib/dashboardReport'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { Course, CourseSort, CourseSortOption } from '../types'

const sortOptions: CourseSortOption[] = [
  { value: 'knowledge', label: '知识点最多' },
  { value: 'newest', label: '最近添加' },
  { value: 'name', label: '名称' },
]

export function useCourseManagementWorkspace() {
  const auth = useAuthStore()
  const courseStore = useCourseStore()
  const loading = ref(courseStore.courses.length === 0)
  const saving = ref(false)
  const createOpen = ref(false)
  const loadError = ref('')
  const createError = ref('')
  const exporting = ref(false)
  const name = ref('')
  const code = ref('')
  const description = ref('')
  const nameError = ref('')
  const search = ref('')
  const sort = ref<CourseSort>('knowledge')
  const denseGrid = ref(true)
  const page = ref(1)
  const pageSize = ref(0)
  const pageTotal = ref(0)
  const pageCount = computed(() => pageSize.value > 0 ? Math.max(1, Math.ceil(pageTotal.value / pageSize.value)) : 1)
  const displayCourses = ref<Course[]>([])
  const selectedCourseId = ref<number | null>(null)
  const featuredReviewPendingCount = ref(0)

  function selectCourse(id: number) {
    selectedCourseId.value = id
  }

  const loadRequestScope = createLatestRequestScope()

  const featuredCourse = computed(() => (
    displayCourses.value.find((c) => c.id === selectedCourseId.value)
    || courseStore.currentCourse
    || displayCourses.value[0]
    || null
  ))
  const currentCourseId = computed(() => featuredCourse.value?.id ?? null)
  const featuredCourseIsEmpty = computed(() => {
    const course = featuredCourse.value
    return Boolean(course && course.resource_count === 0 && course.node_count === 0 && course.relation_count === 0)
  })
  const visibleCourses = computed(() => {
    const keyword = search.value.trim().toLowerCase()
    const courses = displayCourses.value.filter((course) => (
      !keyword || `${course.name} ${course.code || ''} ${course.description || ''}`.toLowerCase().includes(keyword)
    ))
    return [...courses].sort((left, right) => {
      if (left.id === currentCourseId.value) return -1
      if (right.id === currentCourseId.value) return 1
      if (sort.value === 'name') return left.name.localeCompare(right.name, 'zh-CN')
      if (sort.value === 'newest') return right.id - left.id
      return right.node_count - left.node_count || right.resource_count - left.resource_count || left.id - right.id
    })
  })
  const isAdmin = computed(() => auth.isAdmin)

  const reviewRequestScope = createLatestRequestScope()
  watch([currentCourseId, isAdmin], async ([courseId, admin]) => {
    featuredReviewPendingCount.value = 0
    if (!courseId || !admin) {
      reviewRequestScope.cancel()
      return
    }

    const request = reviewRequestScope.begin()
    if (!request) return
    try {
      const summary = await reviewApi.summary(courseId, { signal: request.signal })
      if (request.isCurrent() && currentCourseId.value === courseId) {
        featuredReviewPendingCount.value = summary.counts.pending
      }
    } catch {
      if (request.isCurrent()) featuredReviewPendingCount.value = 0
    } finally {
      request.release()
    }
  }, { immediate: true })

  async function load(requestedPage = page.value) {
    const request = loadRequestScope.begin()
    if (!request) return
    if (displayCourses.value.length === 0) loading.value = true
    loadError.value = ''
    const options: PageRequestOptions = {
      page: requestedPage,
      ...(pageSize.value > 0 ? { pageSize: pageSize.value } : {}),
      signal: request.signal,
    }
    try {
      const fetchPromise = courseStore.loadCoursePage(requestedPage, options)
      const response = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
      if (!request.isCurrent() || !response) return
      displayCourses.value = response.items
      pageTotal.value = response.total
      page.value = response.page
      pageSize.value = response.page_size
    } catch (err) {
      if (request.isCurrent()) loadError.value = errorText(err)
    } finally {
      if (request.isCurrent()) loading.value = false
      request.release()
    }
  }

  function changePage(nextPage: number) {
    if (nextPage < 1 || nextPage > pageCount.value || nextPage === page.value) return
    void load(nextPage)
  }

  function changeSort(value: unknown) {
    if (value === 'knowledge' || value === 'newest' || value === 'name') sort.value = value
  }

  async function exportReport() {
    const course = featuredCourse.value
    if (!course || exporting.value) return
    exporting.value = true
    try {
      const [graph, taskPage] = await Promise.all([
        graphApi.graph(course.id),
        extractionApi.list(course.id, { pageSize: 50 }),
      ])
      exportDashboardReport({
        course,
        totals: {
          nodes: course.node_count,
          relations: course.relation_count,
          resources: course.resource_count,
        },
        nodes: graph.nodes,
        tasks: taskPage.items,
      })
    } catch (err) {
      loadError.value = errorText(err)
    } finally {
      exporting.value = false
    }
  }

  async function createCourse() {
    nameError.value = name.value.trim() ? '' : '课程名称不能为空。'
    if (nameError.value) return
    saving.value = true
    createError.value = ''
    try {
      const createdCourse = await courseApi.create({
        name: name.value.trim(),
        code: code.value.trim(),
        description: description.value.trim(),
      })
      courseStore.addCourse(createdCourse)
      name.value = ''
      code.value = ''
      description.value = ''
      await load()
      createOpen.value = false
    } catch (err) {
      createError.value = errorText(err)
    } finally {
      saving.value = false
    }
  }

  function openCreateSheet() {
    createError.value = ''
    nameError.value = ''
    createOpen.value = true
  }

  function closeCreateSheet() {
    if (!saving.value) createOpen.value = false
  }

  onMounted(load)
  onBeforeUnmount(() => {
    loadRequestScope.dispose()
    reviewRequestScope.dispose()
  })

  return {
    closeCreateSheet,
    code,
    createCourse,
    createError,
    createOpen,
    currentCourseId,
    denseGrid,
    description,
    displayCourses,
    exporting,
    exportReport,
    featuredCourse,
    featuredCourseIsEmpty,
    featuredReviewPendingCount,
    isAdmin,
    load,
    loadError,
    loading,
    name,
    nameError,
    openCreateSheet,
    page,
    pageCount,
    pageSize,
    pageTotal,
    saving,
    search,
    selectCourse,
    selectedCourseId,
    sort,
    sortOptions,
    visibleCourses,
    changePage,
    changeSort,
  }
}
