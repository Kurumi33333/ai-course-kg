<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  IconBook,
  IconChevronLeft,
  IconChevronRight,
  IconFileText,
  IconGitBranch,
  IconLayoutGrid,
  IconPlus,
  IconSearch,
  IconSparkles,
} from '@tabler/icons-vue'
import { courseApi } from '../api'
import type { PageRequestOptions } from '../api'
import { errorText } from '../api/client'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import AppSelectControl from '../components/primitives/AppSelectControl.vue'
import CourseCard from '../components/course/CourseCard.vue'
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

const auth = useAuthStore()
const courseStore = useCourseStore()
const loading = ref(courseStore.courses.length === 0)
const saving = ref(false)
const createOpen = ref(false)
const loadError = ref('')
const createError = ref('')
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

const displayTotals = computed(() => displayCourses.value.reduce(
  (result, course) => ({
    resources: result.resources + course.resource_count,
    nodes: result.nodes + course.node_count,
    relations: result.relations + course.relation_count,
  }),
  { resources: 0, nodes: 0, relations: 0 },
))

const stats = computed(() => [
  { icon: IconBook, label: '课程总数', value: pageTotal.value, tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
  { icon: IconFileText, label: '本页课程资源', value: displayTotals.value.resources, tone: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20' },
  { icon: IconSparkles, label: '本页知识点', value: displayTotals.value.nodes, tone: 'text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/20' },
  { icon: IconGitBranch, label: '本页知识关系', value: displayTotals.value.relations, tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
])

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
      <main class="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader
          eyebrow="课程空间"
          title="课程管理"
          description="集中管理课程内容、知识建设进度与学习资源。"
        >
          <template
            v-if="auth.isAdmin"
            #actions
          >
            <Button
              size="sm"
              class="rounded-xl shadow-xs gap-1.5"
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

        <!-- Loading Skeleton (matches 4-stats strip + filter row + 6-card course grid) -->
        <div
          v-if="loading"
          class="w-full space-y-6"
          aria-label="加载课程列表"
          aria-live="polite"
          aria-busy="true"
        >
          <!-- Stats skeleton -->
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div
              v-for="i in 4"
              :key="i"
              class="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-2xs"
            >
              <div class="space-y-2 flex-1 min-w-0">
                <Skeleton class="h-3.5 w-16 rounded-md" />
                <Skeleton class="h-6 w-12 rounded-md" />
              </div>
              <Skeleton class="size-9 rounded-lg shrink-0" />
            </div>
          </div>

          <!-- Controls & Filter Toolbar skeleton -->
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
            <Skeleton class="h-9 w-full max-w-sm rounded-lg" />
            <div class="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
              <Skeleton class="h-9 w-32 rounded-lg" />
              <Skeleton class="h-9 w-24 rounded-lg" />
            </div>
          </div>

          <!-- Course Cards Grid skeleton (1:1 with CourseCard.vue) -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div
              v-for="i in 6"
              :key="i"
              class="flex flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xs"
            >
              <!-- 16:9 Aspect Cover Image Skeleton -->
              <div class="relative aspect-16/9 w-full overflow-hidden bg-muted/30">
                <Skeleton class="size-full rounded-none" />
                <div class="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                  <Skeleton class="h-5 w-20 rounded-full" />
                  <Skeleton class="h-4 w-16 rounded-full ml-auto" />
                </div>
              </div>

              <!-- Card Body Skeleton -->
              <div class="flex flex-1 flex-col justify-between p-5 space-y-4">
                <div class="space-y-2.5">
                  <Skeleton class="h-3 w-24 rounded-md" />
                  <Skeleton class="h-5 w-3/5 rounded-lg" />
                  <div class="space-y-1.5 pt-1">
                    <Skeleton class="h-3.5 w-full rounded-md" />
                    <Skeleton class="h-3.5 w-4/5 rounded-md" />
                  </div>
                </div>

                <!-- Card Footer Skeleton -->
                <div class="mt-5 border-t border-border/50 pt-4 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <Skeleton class="h-3.5 w-12 rounded-md" />
                    <Skeleton class="h-3.5 w-14 rounded-md" />
                    <Skeleton class="h-3.5 w-12 rounded-md" />
                  </div>
                  <Skeleton class="h-4 w-16 rounded-md" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          v-else
          class="w-full space-y-6"
        >
          <!-- Standalone Stats Strip (Direct, no nested outer wrapper) -->
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div
              v-for="item in stats"
              :key="item.label"
              v-smooth-corner
              class="flex items-center justify-between gap-3.5 rounded-xl border border-border/80 bg-card p-4 shadow-2xs transition-all hover:border-border hover:shadow-xs"
            >
              <div class="min-w-0 flex-1">
                <div class="text-xs font-medium text-muted-foreground truncate">
                  {{ item.label }}
                </div>
                <div class="text-2xl font-bold tracking-tight text-foreground font-mono mt-1">
                  {{ item.value }}
                </div>
              </div>
              <div :class="['flex size-10 shrink-0 items-center justify-center rounded-xl border', item.tone]">
                <component
                  :is="item.icon"
                  class="size-5"
                />
              </div>
            </div>
          </div>

          <!-- Controls & Filter Toolbar (Direct, un-nested) -->
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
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
                    class="h-9 pl-9 pr-3 rounded-lg border-border/80 bg-background text-xs shadow-2xs hover:border-border transition-colors placeholder:text-muted-foreground/60"
                    placeholder="搜索课程名称或代码..."
                  />
                </div>
              </Field>
            </div>

            <!-- Sort & View Controls -->
            <div class="flex items-center gap-2.5 shrink-0 self-end sm:self-auto">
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
                class="rounded-lg h-9 text-xs gap-1.5 shadow-2xs"
                :class="{ 'bg-muted': denseGrid }"
                @click="denseGrid = !denseGrid"
              >
                <IconLayoutGrid class="size-3.5" />
                <span>{{ denseGrid ? '紧凑网格' : '标准网格' }}</span>
              </Button>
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
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            :class="{ 'md:grid-cols-3 lg:grid-cols-4 gap-4': denseGrid }"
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
            class="flex items-center justify-between rounded-xl border border-border/80 bg-card px-4 py-3 shadow-xs text-xs"
            aria-label="课程分页"
          >
            <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ pageTotal }} 门课程</span>
            <div class="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                class="rounded-lg h-8 text-xs gap-1 shadow-2xs"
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
                class="rounded-lg h-8 text-xs gap-1 shadow-2xs"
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
          class="w-full sm:max-w-md border-l border-border bg-card p-6"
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
                    class="rounded-xl border-border text-xs"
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
                    class="rounded-xl border-border text-xs font-mono"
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
                    class="rounded-xl border-border text-xs min-h-24 resize-none leading-relaxed"
                    placeholder="简要说明课程目标、主要内容与涉及的学科领域..."
                  />
                </Field>
              </FieldGroup>
              <div class="flex items-center justify-end gap-2.5 pt-4 border-t border-border/60">
                <Button
                  type="button"
                  variant="outline"
                  class="rounded-xl text-xs"
                  :disabled="saving"
                  @click="closeCreateSheet"
                >
                  取消
                </Button>
                <Button
                  type="submit"
                  class="rounded-xl text-xs gap-1.5 shadow-xs"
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

