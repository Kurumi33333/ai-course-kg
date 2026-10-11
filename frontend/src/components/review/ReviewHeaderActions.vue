<script setup lang="ts">
import { computed } from 'vue'
import { motion } from 'motion-v'
import {
  IconChevronLeft,
  IconChevronRight,
  IconSparkles,
} from '@/components/icons/lucide-motion-adapter'
import { motionTokens } from '../../design/motion'
import { Button } from '../ui/button'

const props = defineProps<{
  pendingCount: number
  reviewedCount: number
  reviewTotal: number
  reviewProgress: number
  reducedMotion: boolean
  loading: boolean
  rowCount: number
  activeIndex: number
  page: number
  pageCount: number
  currentPosition: number
  total: number
  isAggregate: boolean
  bulkDisabled: boolean
}>()

const emit = defineEmits<{
  'move-candidate': [delta: -1 | 1]
  'open-bulk-confirm': []
}>()

const reviewProgressTransition = computed(() => props.reducedMotion
  ? { duration: 0 }
  : { duration: motionTokens.duration.standard, ease: motionTokens.easing.out })
</script>

<template>
  <div class="review-header-actions">
    <div
      class="review-header-progress"
      role="meter"
      :aria-valuemin="0"
      :aria-valuemax="props.reviewTotal"
      :aria-valuenow="props.reviewedCount"
      :aria-label="`已完成 ${props.reviewedCount} / ${props.reviewTotal} 条审核`"
    >
      <span class="review-header-pending"><strong>{{ props.pendingCount }}</strong> 待审核</span>
      <span class="review-header-complete">已完成 {{ props.reviewedCount }}</span>
      <span
        class="review-header-progress-track"
        aria-hidden="true"
      >
        <motion.span
          :initial="false"
          :animate="{ scaleX: props.reviewProgress / 100 }"
          :transition="reviewProgressTransition"
        />
      </span>
    </div>

    <nav
      v-if="!props.loading && props.rowCount"
      class="review-item-navigation"
      aria-label="候选切换"
    >
      <Button
        variant="outline"
        size="sm"
        :disabled="props.activeIndex === 0 && props.page <= 1"
        aria-label="上一条候选"
        @click="emit('move-candidate', -1)"
      >
        <IconChevronLeft
          class="size-4"
          aria-hidden="true"
        />
        <span>上一条</span>
      </Button>
      <span
        class="review-item-position"
        aria-live="polite"
      >{{ props.currentPosition }} / {{ props.total }}</span>
      <Button
        variant="outline"
        size="sm"
        :disabled="props.activeIndex >= props.rowCount - 1 && props.page >= props.pageCount"
        aria-label="下一条候选"
        @click="emit('move-candidate', 1)"
      >
        <span>下一条</span>
        <IconChevronRight
          class="size-4"
          aria-hidden="true"
        />
      </Button>
    </nav>

    <span
      v-else-if="props.isAggregate"
      class="review-header-hint"
    >
      选择具体任务后可批量通过
    </span>

    <Button
      variant="outline"
      size="sm"
      class="review-header-bulk-button"
      :disabled="props.bulkDisabled"
      @click="emit('open-bulk-confirm')"
    >
      <IconSparkles class="size-3.5 text-foreground" />
      <span>通过高置信候选</span>
    </Button>
  </div>
</template>
