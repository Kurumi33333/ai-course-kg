<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  IconArrowRight,
  IconBook2,
  IconClock,
  IconDots,
  IconDownload,
  IconFolder,
  IconGitBranch,
  IconNetwork,
  IconShare,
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
  ? '开始上传资源'
  : props.nextAction.label)
</script>

<template>
  <section
    class="dashboard-course-overview"
    aria-labelledby="dashboard-course-overview-title"
  >
    <div class="dashboard-course-primary">
      <div class="dashboard-course-copy">
        <h2
          id="dashboard-course-overview-title"
          class="dashboard-course-title"
        >
          上传课程资源
        </h2>
        <p class="dashboard-course-description">
          支持 PDF / DOCX / TXT 格式，自动抽取实体与关系，<br class="dashboard-course-description-break">生成结构化的知识图谱。
        </p>
      </div>

      <div class="dashboard-course-actions">
        <Button
          as-child
          class="dashboard-home-primary-action"
        >
          <RouterLink :to="`/courses/${props.course.id}/resources`">
            <IconUpload data-icon="inline-start" />
            上传资源
          </RouterLink>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              variant="ghost"
              size="icon"
              class="dashboard-home-more-action"
              aria-label="更多课程操作"
            >
              <IconDots aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              v-if="props.nextAction.kind === 'task'"
              @select="emit('openTask')"
            >
              <IconSparkles />
              {{ actionButtonLabel }}
            </DropdownMenuItem>
            <DropdownMenuItem
              v-else
              as-child
            >
              <RouterLink :to="props.nextAction.href || `/courses/${props.course.id}`">
                <IconArrowRight />
                {{ actionButtonLabel }}
              </RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem
              :disabled="props.exportDisabled"
              @select="emit('exportReport')"
            >
              <IconDownload />
              导出报告
            </DropdownMenuItem>
            <DropdownMenuSeparator />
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
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <img
        class="dashboard-upload-illustration"
        src="/images/dashboard/upload-reference.png"
        alt=""
        aria-hidden="true"
      >
    </div>

    <aside
      class="dashboard-course-metrics-panel"
      aria-label="课程数据概览"
    >
      <div class="dashboard-course-metrics-heading">
        <span>数据概览</span>
        <RouterLink
          :to="`/courses/${props.course.id}`"
          class="dashboard-home-side-link"
        >
          查看详情 <IconArrowRight aria-hidden="true" />
        </RouterLink>
      </div>
      <dl class="dashboard-course-metrics">
        <div class="dashboard-course-metric is-blue">
          <IconFolder aria-hidden="true" />
          <dd>{{ props.course.resource_count }}</dd>
          <dt>课程资源</dt>
        </div>
        <div class="dashboard-course-metric is-green">
          <IconShare aria-hidden="true" />
          <dd>{{ props.course.node_count }}</dd>
          <dt>知识点</dt>
        </div>
        <div class="dashboard-course-metric is-violet">
          <IconGitBranch aria-hidden="true" />
          <dd>{{ props.course.relation_count }}</dd>
          <dt>知识关系</dt>
        </div>
      </dl>
      <div class="dashboard-course-metrics-updated">
        <IconClock aria-hidden="true" />
        <span>最近更新</span>
        <time>{{ lastUpdatedLabel }}</time>
      </div>
    </aside>
  </section>
</template>
