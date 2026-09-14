<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconFileText,
  IconGitBranch,
  IconLayoutGrid,
  IconPlus,
  IconSearch,
  IconShieldCheck,
  IconSparkles,
  IconUpload,
} from '@tabler/icons-vue'
import { courseApi, extractionApi, graphApi } from '../api'
import type { PageRequestOptions } from '../api'
import { errorText } from '../api/client'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import AppSelectControl from '../components/primitives/AppSelectControl.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import CourseCard from '../components/course/CourseCard.vue'
import CourseCardSkeleton from '../components/course/CourseCardSkeleton.vue'
import CourseCover from '../components/course/CourseCover.vue'
import { Field, FieldError, FieldGroup, FieldLabel } from '../components/ui/field'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { withMinDelay } from '../lib/utils'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet'
import { Textarea } from '../components/ui/textarea'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { Course } from '../types'
import { vSmoothCorner } from '../directives/smoothCorner'
import { exportDashboardReport } from '../lib/dashboardReport'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'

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
const sort = ref<'knowledge' | 'name' | 'newest'>('knowledge')
const sortOptions = [
  { value: 'knowledge', label: '知识点最多' },
  { value: 'newest', label: '最近添加' },
  { value: 'name', label: '名称' },
] as const
const denseGrid = ref(false)
const page = ref(1)
const pageSize = ref(0)
const pageTotal = ref(0)
const pageCount = computed(() => pageSize.value > 0 ? Math.max(1, Math.ceil(pageTotal.value / pageSize.value)) : 1)
let loadVersion = 0
let loadController: AbortController | null = null

const displayCourses = ref<Course[]>([])

const generatedCoverByCode: Record<string, string> = {
  'UIQA-AI': '/images/course-ai-foundations-v2.png',
  'UIQA-DS': '/images/course-data-structures-v2.png',
  'UIQA-ML': '/images/course-machine-learning-v2.png',
  'UIQA-NET': '/images/course-computer-networks-v2.png',
  'UIQA-DB': '/images/course-database-principles-v2.png',
  'UIQA-OS': '/images/course-operating-systems-v2.png',
}

const featuredCourse = computed(() => courseStore.currentCourse || displayCourses.value[0] || null)
const featuredArtSrc = computed(() => {
  const course = featuredCourse.value
  if (!course) return '/images/course-operating-systems-v2.png'
  return generatedCoverByCode[(course.code || '').toUpperCase()] || course.cover_url || '/images/course-operating-systems-v2.png'
})
const featuredCourseIsEmpty = computed(() => {
  const course = featuredCourse.value
  return Boolean(course && course.resource_count === 0 && course.node_count === 0 && course.relation_count === 0)
})
const featuredMetrics = computed(() => {
  const course = featuredCourse.value
  return course ? [
    { icon: IconFileText, label: '课程资源', value: course.resource_count },
    { icon: IconSparkles, label: '知识点', value: course.node_count },
    { icon: IconGitBranch, label: '知识关系', value: course.relation_count },
  ] : []
})
const quickActions = computed(() => {
  const courseId = featuredCourse.value?.id
  const route = (suffix: string) => courseId ? `/courses/${courseId}${suffix}` : '/courses'
  const actions = [
    { kind: 'link', title: '上传课程资源', description: '支持 PDF / DOCX / TXT', to: route('/resources'), icon: IconUpload, tone: 'blue' },
    { kind: 'link', title: '自动抽取知识', description: '从文档中识别概念与关系', to: route('/extraction'), icon: IconSparkles, tone: 'green' },
  ]
  if (auth.isAdmin) {
    actions.push({ kind: 'link', title: '审核与优化', description: '确认知识点，完善图谱', to: route('/review'), icon: IconShieldCheck, tone: 'violet' })
  }
  actions.push({ kind: 'export', title: '导出报告', description: '生成课程知识图谱报告', to: '', icon: IconDownload, tone: 'amber' })
  return actions
})

const visibleCourses = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  const courses = displayCourses.value.filter((course) => (
    !keyword || `${course.name} ${course.code || ''} ${course.description || ''}`.toLowerCase().includes(keyword)
  ))
  return [...courses].sort((left, right) => {
    if (sort.value === 'name') return left.name.localeCompare(right.name, 'zh-CN')
    if (sort.value === 'newest') return right.id - left.id
    return right.node_count - left.node_count || right.resource_count - left.resource_count || left.id - right.id
  })
})

async function load(requestedPage = page.value) {
  const version = ++loadVersion
  loadController?.abort()
  const controller = new AbortController()
  loadController = controller
  if (displayCourses.value.length === 0) {
    loading.value = true
  }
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
  } catch (err) { createError.value = errorText(err) } finally { saving.value = false }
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
})
</script>

<template>
  <MotionPage>
    <main class="workspace-page course-management-reference-page">
      <PageHeader
        eyebrow="课程空间"
        title="你好，继续构建你的知识图谱 ✨"
        description="管理课程内容，探索知识的结构，让学习更有深度。"
      >
        <template
          v-if="auth.isAdmin"
          #actions
        >
          <Button
            size="sm"
              
            @click="openCreateSheet"
          >
            <IconPlus class="size-4" />
            <span>创建课程</span>
          </Button>
        </template>
      </PageHeader>

      <ErrorState
        v-if="loadError"
        :message="loadError"
        show-retry
        @retry="load"
      />

      <!-- Loading Skeleton State -->
      <div
        v-if="loading"
        class="course-management-loading w-full select-none"
        aria-label="加载课程列表"
        aria-live="polite"
        aria-busy="true"
      >
        <div class="course-management-hero-skeleton">
          <Skeleton class="size-14 rounded-[var(--kg-apple-radius-control)]" />
          <div class="flex-1 space-y-3">
            <Skeleton class="h-3 w-20 rounded-md" />
            <Skeleton class="h-7 w-48 rounded-md" />
            <Skeleton class="h-4 w-72 max-w-full rounded-md" />
          </div>
          <Skeleton class="hidden h-28 w-56 rounded-[var(--kg-apple-radius-panel)] lg:block" />
        </div>
        <div class="course-management-quick-skeleton">
          <Skeleton
            v-for="i in 4"
            :key="i"
            class="h-16 rounded-[var(--kg-apple-radius-panel)]"
          />
        </div>
        <div class="course-management-library-skeleton">
          <div class="flex items-center justify-between">
            <Skeleton class="h-5 w-24 rounded-md" />
            <Skeleton class="h-8 w-56 rounded-[var(--kg-apple-radius-control)]" />
          </div>
          <div :class="['grid gap-3', denseGrid ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3']">
          <CourseCardSkeleton
            v-for="i in 6"
            :key="i"
          />
          </div>
        </div>
      </div>

      <div
        v-else
        class="course-management-content w-full"
      >
        <section
          v-if="featuredCourse"
          v-smooth-corner
          class="course-management-featured"
          aria-labelledby="course-management-featured-title"
        >
          <div class="course-management-featured-main">
            <div class="course-management-featured-identity">
              <CourseCover
                :course="featuredCourse"
                class="course-management-featured-cover"
              />
              <div class="course-management-featured-copy">
                <span class="course-management-featured-eyebrow">当前课程</span>
                <div class="course-management-featured-title-row">
                  <h2 id="course-management-featured-title">{{ featuredCourse.name }}</h2>
                  <span class="course-management-course-code">{{ featuredCourse.code || '课程空间' }}</span>
                  <span
                    v-if="featuredCourseIsEmpty"
                    class="course-management-course-status"
                  >未初始化</span>
                </div>
                <p>{{ featuredCourse.description || '管理课程资源，探索知识的结构，让学习更有深度。' }}</p>
              </div>
            </div>

            <div class="course-management-featured-actions">
              <Button
                as-child
                size="sm"
              >
                <RouterLink :to="`/courses/${featuredCourse.id}`">
                  <span>继续课程</span>
                  <IconArrowRight class="size-4" />
                </RouterLink>
              </Button>
              <Button
                as-child
                size="sm"
                variant="outline"
              >
                <RouterLink :to="`/courses/${featuredCourse.id}/graph`">
                  查看图谱
                </RouterLink>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="更多课程操作"
                  >
                    <IconChevronRight class="size-4 rotate-90" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem as-child>
                    <RouterLink :to="`/courses/${featuredCourse.id}`">课程详情</RouterLink>
                  </DropdownMenuItem>
                  <DropdownMenuItem as-child>
                    <RouterLink :to="`/courses/${featuredCourse.id}/resources`">管理课程资源</RouterLink>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem @select="exportReport">导出报告</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div class="course-management-featured-art" aria-hidden="true">
            <img
              :src="featuredArtSrc"
              alt=""
            >
            <div class="course-management-featured-art-copy">
              <span>{{ (featuredCourse.name || 'COURSE').toUpperCase() }}</span>
              <small>KNOWLEDGE STUDIO</small>
            </div>
          </div>

          <dl class="course-management-featured-metrics">
            <div
              v-for="metric in featuredMetrics"
              :key="metric.label"
            >
              <component
                :is="metric.icon"
                aria-hidden="true"
              />
              <dd>{{ metric.value }}</dd>
              <dt>{{ metric.label }}</dt>
            </div>
          </dl>
        </section>

        <nav
          v-if="featuredCourse"
          class="course-management-quick-actions"
          aria-label="课程快捷操作"
        >
          <template
            v-for="action in quickActions"
            :key="action.title"
          >
            <AppCardLink
              v-if="action.kind === 'link'"
              :to="action.to"
              :label="action.title"
              class="course-management-quick-action"
            >
              <span :class="['course-management-quick-icon', `is-${action.tone}`]">
                <component :is="action.icon" aria-hidden="true" />
              </span>
              <span class="course-management-quick-copy">
                <strong>{{ action.title }}</strong>
                <small>{{ action.description }}</small>
              </span>
              <IconChevronRight class="course-management-quick-arrow" aria-hidden="true" />
            </AppCardLink>
            <Button
              v-else
              variant="ghost"
              class="course-management-quick-action"
              :disabled="exporting"
              @click="exportReport"
            >
              <span :class="['course-management-quick-icon', `is-${action.tone}`]">
                <component :is="action.icon" aria-hidden="true" />
              </span>
              <span class="course-management-quick-copy">
                <strong>{{ action.title }}</strong>
                <small>{{ exporting ? '正在生成报告…' : action.description }}</small>
              </span>
              <IconChevronRight class="course-management-quick-arrow" aria-hidden="true" />
            </Button>
          </template>
        </nav>

        <div class="course-management-library-head">
          <div class="course-management-library-title">
            <h2>全部课程</h2>
            <span>{{ pageTotal }}</span>
          </div>
          <div class="course-management-library-controls">
          <!-- Search Bar -->
          <div class="relative flex-1 max-w-sm">
            <Field class="space-y-0">
              <FieldLabel
                for="course-management-search"
                class="sr-only"
              >
                搜索课程
              </FieldLabel>
              <div class="relative flex items-center">
                <IconSearch class="absolute left-3 size-4 text-muted-foreground/70 pointer-events-none" />
                <Input
                  id="course-management-search"
                  v-model="search"
                  type="search"
                class="course-management-search-input h-8 pl-9 pr-3"
                placeholder="搜索课程名称或代码..."
                />
              </div>
            </Field>
          </div>

          <!-- Sort & View Controls -->
          <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
            <div class="flex items-center gap-2 text-xs text-muted-foreground">
              <span class="text-xs font-medium">排序</span>
              <AppSelectControl
                :model-value="sort"
                aria-label="课程排序"
                :options="sortOptions"
                placeholder="知识点最多"
                class="w-32"
                @update:model-value="changeSort"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              :class="{ 'bg-muted': denseGrid }"
              @click="denseGrid = !denseGrid"
            >
              <IconLayoutGrid class="size-3.5" />
              <span>{{ denseGrid ? '紧凑网格' : '标准网格' }}</span>
            </Button>
          </div>
        </div>
        </div>

        <!-- Courses Grid -->
        <EmptyState
          v-if="!displayCourses.length"
          icon="course"
          title="暂无课程"
          description="创建第一门课程后，课程资源和知识建设进度会显示在这里。"
        />
        <EmptyState
          v-else-if="!visibleCourses.length"
          icon="search"
          title="没有匹配课程"
          description="调整搜索关键词后重试。"
        />
        <div
          v-else
          class="course-management-course-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3"
          :class="{ 'md:grid-cols-3 lg:grid-cols-4': denseGrid }"
        >
          <CourseCard
            v-for="course in visibleCourses"
            :key="course.id"
            :course="course"
            :featured="course.id === courseStore.currentCourse?.id"
          />
        </div>

        <!-- Pagination Footer -->
        <nav
          v-if="pageCount > 1"
          class="course-management-pagination flex items-center justify-between text-xs"
          aria-label="课程分页"
        >
          <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ pageTotal }} 门课程</span>
          <div class="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
                
              aria-label="课程上一页"
              :disabled="loading || page <= 1"
              @click="changePage(page - 1)"
            >
              <IconChevronLeft class="size-3.5" />
              <span>上一页</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
                
              aria-label="课程下一页"
              :disabled="loading || page >= pageCount"
              @click="changePage(page + 1)"
            >
              <span>下一页</span>
              <IconChevronRight class="size-3.5" />
            </Button>
          </div>
        </nav>
      </div>
    </main>

    <!-- Create Course Sheet -->
    <Sheet
      :open="createOpen"
      @update:open="createOpen = $event"
    >
      <SheetContent
        side="right"
        class="w-full sm:max-w-md border-l border-border bg-card p-4"
      >
        <SheetHeader class="space-y-1 text-left">
          <SheetTitle class="text-lg font-bold text-foreground">
            创建课程空间
          </SheetTitle>
          <SheetDescription class="text-xs text-muted-foreground">
            添加课程基础信息，后续可继续上传资源并自动构建领域知识图谱。
          </SheetDescription>
        </SheetHeader>
        <div class="mt-6">
          <form
            class="space-y-4"
            @submit.prevent="createCourse"
          >
            <ErrorState
              v-if="createError"
              :message="createError"
            />
            <FieldGroup class="space-y-4">
              <Field class="space-y-1.5">
                <FieldLabel
                  for="course-name"
                  class="text-xs font-semibold text-foreground"
                >
                  课程名称
                </FieldLabel>
                <Input
                  id="course-name"
                  v-model="name"
                  class="rounded-[var(--kg-apple-radius-control)] border-border text-xs"
                  placeholder="例如：人工智能基础"
                  required
                  :aria-invalid="Boolean(nameError)"
                />
                <FieldError :errors="[nameError]" />
              </Field>
              <Field class="space-y-1.5">
                <FieldLabel
                  for="course-code"
                  class="text-xs font-semibold text-foreground"
                >
                  课程代码
                </FieldLabel>
                <Input
                  id="course-code"
                  v-model="code"
                  class="rounded-[var(--kg-apple-radius-control)] border-border text-xs font-mono"
                  placeholder="例如：AI-101"
                />
              </Field>
              <Field class="space-y-1.5">
                <FieldLabel
                  for="course-description"
                  class="text-xs font-semibold text-foreground"
                >
                  课程描述
                </FieldLabel>
                <Textarea
                  id="course-description"
                  v-model="description"
                  class="rounded-[var(--kg-apple-radius-control)] border-border text-xs min-h-24 resize-none leading-relaxed"
                  placeholder="简要说明课程目标、主要内容与涉及的学科领域..."
                />
              </Field>
            </FieldGroup>
            <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-border/60">
              <Button
                type="button"
                variant="outline"
                  
                :disabled="saving"
                @click="closeCreateSheet"
              >
                取消
              </Button>
              <Button
                type="submit"
                  
                :disabled="saving"
              >
                <IconPlus class="size-3.5" />
                <span>{{ saving ? '创建中...' : '创建课程' }}</span>
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  </MotionPage>
</template>

