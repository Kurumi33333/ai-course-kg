<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ value: string; tone?: 'success' | 'warning' | 'danger' | 'info' | 'muted' }>()

const statusLabels: Record<string, string> = {
  accepted: '已通过',
  admin: '管理员',
  completed: '已完成',
  docx: 'Word 文档',
  edited: '已编辑',
  failed: '失败',
  link: '网页链接',
  mp4: '视频',
  parsed: '已解析',
  parsing: '解析中',
  pdf: 'PDF 文档',
  pending: '待处理',
  pptx: '演示文稿',
  rejected: '已拒绝',
  running: '处理中',
  txt: '文本文档',
  user: '学习者',
}

const displayValue = computed(() => statusLabels[props.value.toLowerCase()] || props.value)

function resolvedTone() {
  if (props.tone) return props.tone
  if (['accepted', 'completed', 'admin'].includes(props.value)) return 'success'
  if (['pending'].includes(props.value)) return 'warning'
  if (['failed', 'rejected'].includes(props.value)) return 'danger'
  if (['running', 'edited'].includes(props.value)) return 'info'
  return 'muted'
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium"
    :class="[
      resolvedTone() === 'success' && 'bg-green-50 text-green-700',
      resolvedTone() === 'warning' && 'bg-orange-50 text-orange-700',
      resolvedTone() === 'danger' && 'bg-red-50 text-red-700',
      resolvedTone() === 'info' && 'bg-blue-50 text-blue-700',
      resolvedTone() === 'muted' && 'bg-slate-100 text-slate-600',
    ]"
  >
    {{ displayValue }}
  </span>
</template>
