<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { ExtractionTask } from '../../types'
import AppButton from '../primitives/AppButton.vue'
import AppIcon from '../primitives/AppIcon.vue'
import StatusBadge from '../primitives/StatusBadge.vue'

defineProps<{ tasks: ExtractionTask[]; retryingId?: number | null }>()
const emit = defineEmits<{ retry: [task: ExtractionTask] }>()
const router = useRouter()

function statusLabel(status: string) {
  if (status === 'completed') return '已完成'
  if (status === 'running') return '处理中'
  if (status === 'failed') return '失败'
  return '等待中'
}

function statusTone(status: string): 'success' | 'info' | 'danger' | 'warning' {
  if (status === 'completed') return 'success'
  if (status === 'running') return 'info'
  if (status === 'failed') return 'danger'
  return 'warning'
}

function statusIcon(status: string) {
  if (status === 'completed') return 'check'
  if (status === 'failed') return 'close'
  return 'clock'
}

function statusDescription(task: ExtractionTask) {
  if (task.status === 'completed') return `已生成 ${task.candidate_node_count + task.candidate_relation_count} 个候选项，等待 Review 确认。`
  if (task.status === 'running') return '正在分析资源内容并提取知识点与关系。'
  if (task.status === 'failed') return task.error_message || '抽取未完成，请检查资源后重新发起。'
  return '任务已进入队列，等待开始处理。'
}

function modeLabel(mode: string) {
  if (mode === 'hybrid') return '混合抽取'
  if (mode === 'llm') return 'AI 抽取'
  if (mode === 'rule') return '规则抽取'
  return mode
}
</script>

<template>
  <div class="extraction-task-list">
    <article
      v-for="task in tasks"
      :key="task.id"
      class="extraction-task-row"
      :data-status="task.status"
      :title="statusDescription(task)"
    >
      <span class="extraction-task-status"><AppIcon
        :name="statusIcon(task.status)"
        :size="21"
      /></span>
      <span class="extraction-task-copy">
        <span class="extraction-task-title">
          <strong>抽取任务 #{{ task.id }}</strong>
          <StatusBadge
            :value="statusLabel(task.status)"
            :tone="statusTone(task.status)"
          />
        </span>
        <small>{{ statusDescription(task) }}</small>
        <span class="extraction-task-meta">
          <span>{{ modeLabel(task.mode) }}</span>
          <span><strong>{{ task.candidate_node_count }}</strong> 候选节点</span>
          <span><strong>{{ task.candidate_relation_count }}</strong> 候选关系</span>
        </span>
      </span>
      <AppButton
        v-if="task.status === 'completed'"
        icon="list"
        variant="secondary"
        @click="router.push(`/courses/${task.course_id}/review/${task.id}`)"
      >
        进入 Review
      </AppButton>
      <AppButton
        v-else-if="task.status === 'failed'"
        icon="refresh"
        variant="danger-outline"
        :loading="retryingId === task.id"
        @click="emit('retry', task)"
      >
        重试抽取
      </AppButton>
      <span
        v-else
        class="extraction-task-state"
      >{{ statusLabel(task.status) }}</span>
    </article>
  </div>
</template>
