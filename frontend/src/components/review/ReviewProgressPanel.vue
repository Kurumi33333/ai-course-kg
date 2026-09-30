<script setup lang="ts">
import { Progress } from '../ui/progress'
import StatusBadge from '../primitives/StatusBadge.vue'

defineProps<{
  pending: number
  reviewed: number
  total: number
  progress: number
  accepted: number
  rejected: number
}>()
</script>

<template>
  <section
    class="review-decision-progress"
    aria-label="当前审核进度"
  >
    <div class="review-decision-progress-copy">
      <div class="review-decision-progress-heading">
        <strong>{{ pending }}</strong>
        <span>条待处理</span>
      </div>
      <div class="text-xs text-muted-foreground tabular-nums">
        已完成 {{ reviewed }} / {{ total }} 条
      </div>
    </div>

    <div class="review-decision-progress-track">
      <Progress
        :model-value="progress"
        class="review-decision-progress-meter"
        :aria-label="`审核进度 ${progress}%`"
      />
      <span class="text-xs font-medium text-foreground tabular-nums">
        {{ progress }}%
      </span>
    </div>

    <div class="review-decision-progress-counts">
      <StatusBadge
        :value="`已通过 ${accepted}`"
        tone="success"
      />
      <StatusBadge
        :value="`已拒绝 ${rejected}`"
        tone="muted"
      />
    </div>
  </section>
</template>
