<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconBook2,
  IconClock,
  IconDownload,
  IconDots,
  IconFolder,
  IconGitBranch,
  IconNetwork,
  IconSparkles,
  IconUpload,
} from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { vSmoothCorner } from '../../directives/smoothCorner'
import type { Course, DashboardNextAction } from '../../types'

const props = defineProps<{
  course: Course
  pendingCandidateCount: number
  recentExtractionStatus: string
  nextAction: DashboardNextAction
  exportDisabled?: boolean
}>()

const emit = defineEmits<{
  openTask: []
  exportReport: []
}>()

const lastUpdatedLabel = computed(() => {
  const updatedAt = props.course.updated_at
  if (!updatedAt) return '暂无记录'

  const date = new Date(updatedAt)
  if (Number.isNaN(date.getTime())) return '暂无记录'

  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
})

const actionButtonLabel = computed(() => props.nextAction.label === '上传第一份资源'
  ? '上传资源'
  : props.nextAction.label)
const isEmptyCourse = computed(() => (
  props.course.resource_count === 0
  && props.course.node_count === 0
  && props.course.relation_count === 0
))
const actionIcon = computed(() => {
  if (props.nextAction.href?.includes('resources')) return IconUpload
  if (props.nextAction.href?.includes('review')) return IconSparkles
  if (props.nextAction.href?.includes('graph')) return IconNetwork
  return IconUpload
})
</script>

<template>
  <section
    v-smooth-corner
    class="dashboard-course-overview"
    aria-labelledby="dashboard-course-overview-title"
  >
    <div class="dashboard-course-primary">
      <div class="dashboard-course-identity">
        <div class="dashboard-course-icon">
          <IconBook2 aria-hidden="true" />
        </div>
        <div class="dashboard-course-copy">
          <div class="dashboard-course-title-row">
            <h2
              id="dashboard-course-overview-title"
              class="dashboard-course-title"
            >
              {{ props.course.name }}
            </h2>
            <span class="dashboard-course-code">{{ props.course.code || '课程空间' }}</span>
            <span
              v-if="isEmptyCourse"
              class="dashboard-course-status"
            >未初始化</span>
          </div>
          <p class="dashboard-course-description">
            {{ props.course.description || '理解进程、内存与文件系统。' }}
          </p>
        </div>
      </div>
    </div>

    <div class="dashboard-course-side">
      <div class="dashboard-course-actions">
        <Button
          v-if="props.nextAction.kind === 'task'"
          class="dashboard-home-primary-action"
          size="sm"
          @click="emit('openTask')"
        >
          <IconUpload data-icon="inline-start" />
          <span>{{ actionButtonLabel }}</span>
        </Button>
        <Button
          v-else
          as-child
          class="dashboard-home-primary-action"
          size="sm"
        >
          <RouterLink :to="props.nextAction.href || `/courses/${props.course.id}`">
            <component
              :is="actionIcon"
              data-icon="inline-start"
            />
            <span>{{ actionButtonLabel }}</span>
          </RouterLink>
        </Button>

        <Button
          variant="outline"
          size="sm"
          class="dashboard-home-secondary-action"
          :disabled="exportDisabled"
          @click="emit('exportReport')"
        >
          <IconDownload data-icon="inline-start" />
          <span>导出报告</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              variant="outline"
              size="icon"
              class="dashboard-home-more-action"
              aria-label="更多课程操作"
            >
              <IconDots aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem as-child>
              <RouterLink :to="`/courses/${props.course.id}`">
                <IconBook2 />
                课程详情
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem as-child>
              <RouterLink :to="`/courses/${props.course.id}/graph`">
                <IconNetwork />
                打开知识图谱
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem as-child>
              <RouterLink :to="`/courses/${props.course.id}/resources`">
                <IconFolder />
                管理课程资源
              </RouterLink>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <dl class="dashboard-course-metrics">
        <div class="dashboard-course-metric">
          <IconFolder
            class="dashboard-course-metric-icon"
            aria-hidden="true"
          />
          <div class="dashboard-course-metric-copy">
            <dd>{{ props.course.resource_count }}</dd>
            <dt>课程资源</dt>
          </div>
        </div>
        <div class="dashboard-course-metric">
          <IconSparkles
            class="dashboard-course-metric-icon"
            aria-hidden="true"
          />
          <div class="dashboard-course-metric-copy">
            <dd>{{ props.course.node_count }}</dd>
            <dt>知识点</dt>
          </div>
        </div>
        <div class="dashboard-course-metric">
          <IconGitBranch
            class="dashboard-course-metric-icon"
            aria-hidden="true"
          />
          <div class="dashboard-course-metric-copy">
            <dd>{{ props.course.relation_count }}</dd>
            <dt>知识关系</dt>
          </div>
        </div>
        <div class="dashboard-course-metric">
          <IconClock
            class="dashboard-course-metric-icon"
            aria-hidden="true"
          />
          <div class="dashboard-course-metric-copy">
            <dd class="dashboard-course-metric-date">
              {{ lastUpdatedLabel }}
            </dd>
            <dt>最近更新</dt>
          </div>
        </div>
      </dl>
    </div>
  </section>
</template>
