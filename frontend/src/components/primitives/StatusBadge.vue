<script setup lang="ts">
import { computed } from 'vue'
import { Badge } from '@/components/ui/badge'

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
const resolvedTone = computed(() => {
  if (props.tone) return props.tone
  if (['accepted', 'completed', 'admin', 'parsed'].includes(props.value.toLowerCase())) return 'success'
  if (['pending', 'parsing'].includes(props.value.toLowerCase())) return 'warning'
  if (['failed', 'rejected'].includes(props.value.toLowerCase())) return 'danger'
  if (['running', 'edited'].includes(props.value.toLowerCase())) return 'info'
  return 'muted'
})

const variant = computed(() => {
  if (resolvedTone.value === 'danger') return 'destructive'
  if (resolvedTone.value === 'muted') return 'secondary'
  return resolvedTone.value
})
</script>

<template>
  <Badge
    :variant="variant"
    data-slot="status-badge"
    :data-tone="resolvedTone"
  >
    {{ displayValue }}
  </Badge>
</template>
