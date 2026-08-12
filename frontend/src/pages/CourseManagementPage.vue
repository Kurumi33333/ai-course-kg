<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { courseApi } from '../api'
import type { PageRequestOptions } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import PageHeader from '../components/app/PageHeader.vue'
import AppButton from '../components/primitives/AppButton.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import CourseCard from '../components/course/CourseCard.vue'
import InlineMetrics from '../components/app/InlineMetrics.vue'
import { Field, FieldError, FieldGroup, FieldLabel } from '../components/ui/field'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet'
import { Textarea } from '../components/ui/textarea'
import { vSmoothCorner } from '../directives/smoothCorner'
import { useAuthStore } from '../stores/auth.store'
import { useCourseStore } from '../stores/course.store'
import type { Course } from '../types'

const auth = useAuthStore()
const courseStore = useCourseStore()
const loading = ref(true)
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
  { icon: 'book', label: '课程总数', value: pageTotal.value },
  { icon: 'file', label: '本页课程资源', value: displayTotals.value.resources },
  { icon: 'check', label: '本页知识点', value: displayTotals.value.nodes },
  { icon: 'relation', label: '本页知识关系', value: displayTotals.value.relations },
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
  loading.value = true
  loadError.value = ''
  const options: PageRequestOptions = {
    page: requestedPage,
    ...(pageSize.value > 0 ? { pageSize: pageSize.value } : {}),
    signal: controller.signal,
  }
  try {
    const response = await courseStore.loadCoursePage(requestedPage, options)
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
  <AppLayout>
    <MotionPage>
      <PageContainer class="course-management-page">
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
              @click="openCreateSheet"
            >
              <AppIcon
                name="add"
                data-icon="inline-start"
              />
              创建课程
            </Button>
          </template>
        </PageHeader>

        <ErrorState
          v-if="loadError"
          class="mb-5"
          :message="loadError"
          show-retry
          @retry="load"
        />
        <LoadingState
          v-if="loading"
          label="加载课程"
        />
        <div
          v-if="!loading"
          class="course-management-stack"
          :class="{ 'is-dense': denseGrid }"
        >
          <section
            v-smooth-corner
            class="course-catalog-canvas"
          >
            <header class="course-catalog-header">
              <div class="course-catalog-heading">
                <div>
                  <h2>全部课程</h2>
                  <p>按课程进入独立资源、审核与正式图谱空间。</p>
                </div>
                <InlineMetrics
                  :items="stats"
                  label="课程概览"
                />
              </div>
              <div class="course-management-controls">
                <Field class="course-search-field">
                  <FieldLabel for="course-management-search">
                    搜索课程
                  </FieldLabel>
                  <Input
                    id="course-management-search"
                    v-model="search"
                    type="search"
                    placeholder="课程名称或代码"
                  />
                </Field>
                <div class="course-sort-control">
                  <span>排序</span>
                  <Select
                    :model-value="sort"
                    @update:model-value="changeSort"
                  >
                    <SelectTrigger
                      aria-label="课程排序"
                      class="course-sort-select"
                    >
                      <SelectValue placeholder="知识点最多" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="knowledge">
                          知识点最多
                        </SelectItem>
                        <SelectItem value="newest">
                          最近添加
                        </SelectItem>
                        <SelectItem value="name">
                          名称
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <AppButton
                  icon="list"
                  variant="secondary"
                  :pressed="denseGrid"
                  @click="denseGrid = !denseGrid"
                >
                  {{ denseGrid ? '紧凑网格' : '标准网格' }}
                </AppButton>
              </div>
            </header>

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
              class="course-library-grid"
            >
              <CourseCard
                v-for="course in visibleCourses"
                :key="course.id"
                :course="course"
                :featured="course.id === courseStore.currentCourse?.id"
              />
            </div>
            <nav
              v-if="pageCount > 1"
              class="course-management-pagination"
              aria-label="课程分页"
            >
              <span>第 {{ page }} / {{ pageCount }} 页，共 {{ pageTotal }} 门课程</span>
              <div>
                <AppButton
                  size="sm"
                  variant="secondary"
                  icon="back"
                  label="课程上一页"
                  :disabled="loading || page <= 1"
                  @click="changePage(page - 1)"
                >
                  上一页
                </AppButton>
                <AppButton
                  size="sm"
                  variant="secondary"
                  icon="next"
                  label="课程下一页"
                  :disabled="loading || page >= pageCount"
                  @click="changePage(page + 1)"
                >
                  下一页
                </AppButton>
              </div>
            </nav>
          </section>
        </div>
      </PageContainer>
    </MotionPage>

    <Sheet
      :open="createOpen"
      @update:open="createOpen = $event"
    >
      <SheetContent
        side="right"
        class="app-sheet-panel w-full sm:max-w-[var(--kg-sheet-width)]"
      >
        <SheetHeader class="app-sheet-header">
          <SheetTitle>创建课程</SheetTitle>
          <SheetDescription>添加课程基础信息，后续可继续上传资源并构建图谱。</SheetDescription>
        </SheetHeader>
        <div class="app-sheet-content">
          <form
            class="course-create-form"
            @submit.prevent="createCourse"
          >
            <ErrorState
              v-if="createError"
              :message="createError"
            />
            <FieldGroup>
              <Field>
                <FieldLabel for="course-name">
                  课程名称
                </FieldLabel>
                <Input
                  id="course-name"
                  v-model="name"
                  placeholder="例如：人工智能基础"
                  required
                  :aria-invalid="Boolean(nameError)"
                />
                <FieldError :errors="[nameError]" />
              </Field>
              <Field>
                <FieldLabel for="course-code">
                  课程代码
                </FieldLabel>
                <Input
                  id="course-code"
                  v-model="code"
                  placeholder="例如：AI-101"
                />
              </Field>
              <Field class="course-description-field">
                <FieldLabel for="course-description">
                  课程描述
                </FieldLabel>
                <Textarea
                  id="course-description"
                  v-model="description"
                  placeholder="简要说明课程目标与主要内容"
                />
              </Field>
            </FieldGroup>
            <div class="course-create-actions">
              <AppButton
                type="button"
                variant="secondary"
                :disabled="saving"
                @click="closeCreateSheet"
              >
                取消
              </AppButton>
              <AppButton
                type="submit"
                icon="add"
                :loading="saving"
              >
                创建课程
              </AppButton>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  </AppLayout>
</template>
