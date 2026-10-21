<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  CircleHelp,
  Download,
  Ellipsis,
  SquarePen,
  Trash2,
  FileStack,
  ShieldCheck,
  Sparkles,
  Upload,
} from '@/components/icons/lucide-motion-adapter'
import type { Course } from '../../types'
import AppMaterialCard from '../primitives/AppMaterialCard.vue'
import { Button } from '../ui/button'
import { Badge } from '@/components/ui/badge'
import CourseCover from './CourseCover.vue'
import CourseMoreActionsMenu, { type CourseMoreActionsMenuItem } from './CourseMoreActionsMenu.vue'
import TiltedCard from '../motion/TiltedCard.vue'
import PixelSwap from '../motion/PixelSwap.vue'
import FoldText from '../motion/FoldText.vue'
import { courseRoutes } from '@/lib/routes'

const props = defineProps<{
  course: Course
  isEmpty: boolean
  isAdmin: boolean
  pendingReviewCount: number
  exporting: boolean
}>()

const firstCoverCourse = ref(props.course)
const secondCoverCourse = ref(props.course)
const coverSwapActive = ref(false)
const coverSwapInProgress = ref(false)

watch(() => props.course.id, async () => {
  await nextTick()
  const targetSlot = coverSwapInProgress.value
    ? Number(coverSwapActive.value)
    : Number(!coverSwapActive.value)

  if (targetSlot === 0) firstCoverCourse.value = props.course
  else secondCoverCourse.value = props.course

  if (!coverSwapInProgress.value) {
    coverSwapInProgress.value = true
    coverSwapActive.value = !coverSwapActive.value
  }
})

function finishCoverSwap() {
  coverSwapInProgress.value = false
}

const emit = defineEmits<{
  export: []
  edit: [course: Course]
  delete: [course: Course]
}>()

function selectMenuItem(id: string) {
  if (id === 'export') emit('export')
  if (id === 'edit') emit('edit', props.course)
  if (id === 'delete') emit('delete', props.course)
}

const menuItems = computed<CourseMoreActionsMenuItem[]>(() => [
  { id: 'details', label: '课程详情', icon: CircleHelp, to: courseRoutes.detail(props.course.id) },
  { id: 'resources', label: '管理课程资源', icon: FileStack, to: courseRoutes.resources(props.course.id) },
  ...(props.course.resource_count > 0
    ? [{ id: 'extraction', label: '自动抽取知识', icon: Sparkles, to: courseRoutes.extraction(props.course.id) }]
    : []),
  ...(props.isAdmin && props.pendingReviewCount === 0
    ? [{ id: 'review', label: '审核与优化', icon: ShieldCheck, to: courseRoutes.review(props.course.id) }]
    : []),
  { id: 'divider', label: '', separator: true },
  { id: 'export', label: props.exporting ? '正在生成报告…' : '导出报告', icon: Download, disabled: props.exporting },
  ...(props.isAdmin
    ? [
        { id: 'divider-manage', label: '', separator: true },
        { id: 'edit', label: '编辑课程', icon: SquarePen },
        { id: 'delete', label: '删除课程', icon: Trash2, destructive: true },
      ]
    : []),
])

const primaryAction = computed(() => {
  const course = props.course
  if (props.isAdmin && props.pendingReviewCount > 0) {
    return {
      to: courseRoutes.review(course.id),
      label: `审核 ${props.pendingReviewCount} 项待处理`,
      icon: ShieldCheck,
    }
  }
  if (course.resource_count === 0) {
    return { to: courseRoutes.resources(course.id), label: '上传课程资源', icon: Upload }
  }
  if (course.node_count === 0) {
    return { to: courseRoutes.extraction(course.id), label: '开始抽取知识', icon: Sparkles }
  }
  return { to: courseRoutes.detail(course.id), label: '进入图谱工作台', icon: ArrowRight }
})

const secondaryAction = computed(() => primaryAction.value.to === courseRoutes.detail(props.course.id)
  ? { to: courseRoutes.graph(props.course.id), label: '查看图谱' }
  : { to: courseRoutes.detail(props.course.id), label: '进入图谱工作台' })

const courseMetrics = computed(() => [
  { label: '资源', value: props.course.resource_count },
  { label: '知识点', value: props.course.node_count },
  { label: '关系', value: props.course.relation_count },
])
</script>

<template>
  <section
    class="course-management-featured"
    aria-labelledby="course-management-featured-title"
  >
    <AppMaterialCard
      class="course-management-paper"
      content-class="course-management-paper-content"
    >
      <div class="course-management-featured-summary">
        <div class="course-management-featured-topline">
          <span class="course-management-featured-eyebrow">当前课程</span>
          <CourseMoreActionsMenu
            :items="menuItems"
            label="更多课程操作"
            @select="selectMenuItem"
          >
            <template #trigger>
              <Ellipsis />
            </template>
          </CourseMoreActionsMenu>
        </div>
        <div class="course-management-featured-identity">
          <TiltedCard
            class="course-management-featured-cover"
            surface-class="course-management-featured-cover__surface"
            :rotate-amplitude="2.5"
            :scale-on-hover="1.015"
          >
            <PixelSwap
              class="course-management-featured-cover__swap"
              trigger="manual"
              pattern="diagonal"
              :pixel-size="12"
              :gap="1"
              :randomness="0.12"
              :duration="520"
              :pixel-duration="340"
              :pixel-scale="0.45"
              aspect-ratio="4 / 5"
              :active="coverSwapActive"
              @complete="finishCoverSwap"
            >
              <template #first>
                <CourseCover
                  :course="firstCoverCourse"
                  loading="eager"
                />
              </template>
              <template #second>
                <CourseCover
                  :course="secondCoverCourse"
                  loading="eager"
                />
              </template>
            </PixelSwap>
          </TiltedCard>
          <div class="course-management-featured-copy">
            <h2 id="course-management-featured-title">
              <FoldText :text="course.name" />
            </h2>
            <span class="course-management-featured-code">{{ course.code || '课程空间' }}</span>
            <Badge
              v-if="isEmpty"
              variant="warning"
              shape="pill"
              class="course-management-featured-status"
            >
              未初始化
            </Badge>
          </div>
        </div>
        <p
          v-if="course.description"
          class="course-management-featured-description"
        >
          {{ course.description }}
        </p>
      </div>
      <dl class="course-management-featured-metrics">
        <div
          v-for="metric in courseMetrics"
          :key="metric.label"
          class="course-management-featured-metric"
        >
          <dt>{{ metric.label }}</dt>
          <dd>{{ metric.value }}</dd>
        </div>
      </dl>
      <div class="course-management-featured-next-step">
        <span class="course-management-featured-next-step-label">下一步</span>
        <div class="course-management-featured-actions">
          <Button
            as-child
            size="sm"
            variant="default"
            class="course-management-primary-action shadow-xs"
          >
            <RouterLink
              :to="primaryAction.to"
              class="flex items-center justify-center gap-2"
            >
              <component
                :is="primaryAction.icon"
                class="size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{{ primaryAction.label }}</span>
            </RouterLink>
          </Button>
          <Button
            as-child
            size="sm"
            variant="ghost"
            class="course-management-secondary-action"
          >
            <RouterLink
              :to="secondaryAction.to"
              class="w-full justify-start"
            >
              {{ secondaryAction.label }}
            </RouterLink>
          </Button>
        </div>
      </div>
    </AppMaterialCard>
  </section>
</template>
