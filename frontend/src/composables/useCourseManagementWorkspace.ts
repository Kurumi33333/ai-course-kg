import { computed, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import {
  IconFileText,
  IconGitBranch,
  IconSparkles,
} from '@tabler/icons-vue'
import { courseApi, extractionApi, graphApi, reviewApi, type PageRequestOptions } from '../api'
import { errorText } from '../api/client'
import { exportDashboardReport } from '../lib/dashboardReport'
import { withMinDelay } from '../lib/utils'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { Course } from '../types'

export type CourseSort = 'knowledge' | 'name' | 'newest'

export type CourseSortOption = {
  value: CourseSort
  label: string
}

export type CourseMetric = {
  icon: Component
  label: string
  value: number
}

const sortOptions: CourseSortOption[] = [
  { value: 'knowledge', label: '知识点最多' },
  { value: 'newest', label: '最近添加' },
  { value: 'name', label: '名称' },
]

const generatedCoverByCode: Record<string, string> = {
  'UIQA-AI': '/images/course-ai-foundations-v2.png',
  'UIQA-DS': '/images/course-data-structures-v2.png',
  'UIQA-ML': '/images/course-machine-learning-v2.png',
  'UIQA-NET': '/images/course-computer-networks-v2.png',
  'UIQA-DB': '/images/course-database-principles-v2.png',
  'UIQA-OS': '/images/course-operating-systems-v2.png',
  'CS-405': '/images/course-ai-foundations-v2.png',
  'CS-204': '/images/course-data-structures-v2.png',
  'CS-401': '/images/course-machine-learning-v2.png',
  'CS-303': '/images/course-computer-networks-v2.png',
  'CS-301': '/images/course-database-principles-v2.png',
  'CS-302': '/images/course-operating-systems-v2.png',
}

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
  const denseGrid = ref(false)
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

  let loadVersion = 0
  let loadController: AbortController | null = null

  const featuredCourse = computed(() => (
    displayCourses.value.find((c) => c.id === selectedCourseId.value)
    || courseStore.currentCourse
    || displayCourses.value[0]
    || null
  ))
  const currentCourseId = computed(() => featuredCourse.value?.id ?? null)
  const featuredArtSrc = computed(() => {
    const course = featuredCourse.value
    if (!course) return ''
    return generatedCoverByCode[(course.code || '').toUpperCase()] || course.cover_url || ''
  })
  const featuredCourseIsEmpty = computed(() => {
    const course = featuredCourse.value
    return Boolean(course && course.resource_count === 0 && course.node_count === 0 && course.relation_count === 0)
  })
  const featuredMetrics = computed<CourseMetric[]>(() => {
    const course = featuredCourse.value
    return course ? [
      { icon: IconFileText, label: '课程资源', value: course.resource_count },
      { icon: IconSparkles, label: '知识点', value: course.node_count },
      { icon: IconGitBranch, label: '知识关系', value: course.relation_count },
    ] : []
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

  let reviewController: AbortController | null = null
  watch([currentCourseId, isAdmin], async ([courseId, admin], _previous, onCleanup) => {
    reviewController?.abort()
    reviewController = null
    featuredReviewPendingCount.value = 0
    if (!courseId || !admin) return

    const controller = new AbortController()
    reviewController = controller
    onCleanup(() => controller.abort())
    try {
      const summary = await reviewApi.summary(courseId, { signal: controller.signal })
      if (!controller.signal.aborted && currentCourseId.value === courseId) {
        featuredReviewPendingCount.value = summary.counts.pending
      }
    } catch {
      if (!controller.signal.aborted) featuredReviewPendingCount.value = 0
    } finally {
      if (reviewController === controller) reviewController = null
    }
  }, { immediate: true })

  async function load(requestedPage = page.value) {
    const version = ++loadVersion
    loadController?.abort()
    const controller = new AbortController()
    loadController = controller
    if (displayCourses.value.length === 0) loading.value = true
    loadError.value = ''
    const options: PageRequestOptions = {
      page: requestedPage,
      ...(pageSize.value > 0 ? { pageSize: pageSize.value } : {}),
      signal: controller.signal,
    }
    try {
      const fetchPromise = courseStore.loadCoursePage(requestedPage, options)
      const response = loading.value ? await withMinDelay(fetchPromise, 350) : await fetchPromise
      if (version !== loadVersion || controller.signal.aborted || !response) return
      displayCourses.value = response.items
      pageTotal.value = response.total
      page.value = response.page
      pageSize.value = response.page_size
    } catch (err) {
      if (version === loadVersion && !controller.signal.aborted) loadError.value = errorText(err)
    } finally {
      if (loadController === controller) {
        loadController = null
        if (version === loadVersion) loading.value = false
      }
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
      await courseApi.create({
        name: name.value.trim(),
        code: code.value.trim(),
        description: description.value.trim(),
      })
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
    loadVersion += 1
    loadController?.abort()
    loadController = null
    reviewController?.abort()
    reviewController = null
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
    featuredArtSrc,
    featuredCourse,
    featuredCourseIsEmpty,
    featuredMetrics,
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
