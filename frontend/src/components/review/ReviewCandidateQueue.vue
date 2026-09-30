<script setup lang="ts">
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-vue'
import { Button } from '../ui/button'
import ReviewCandidateList from './ReviewCandidateList.vue'
import type { ReviewCandidate, ReviewStatus } from '../../domain/reviewModel'

const props = defineProps<{
  rows: ReviewCandidate[]
  status: ReviewStatus
  busy: number | null
  resourceMap: Map<number, string>
  selectedIndex: number
  page: number
  pageCount: number
  total: number
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
  'page-change': [page: number]
}>()

function handleDecide(accepted: boolean, candidate: ReviewCandidate) {
  emit('decide', accepted, candidate)
}
</script>

<template>
  <div
    v-if="props.rows.length"
    class="review-candidate-queue"
  >
    <ReviewCandidateList
      :rows="props.rows"
      :status="props.status"
      :busy="props.busy"
      :resource-map="props.resourceMap"
      :selected-index="props.selectedIndex"
      @decide="handleDecide"
      @detail="emit('detail', $event)"
    />

    <footer class="review-queue-pagination">
      <span class="text-muted-foreground font-medium">第 {{ props.page }} / {{ props.pageCount }} 页，共 {{ props.total }} 条</span>
      <div class="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="outline"
          :disabled="props.page <= 1"
          @click="emit('page-change', props.page - 1)"
        >
          <IconArrowLeft class="size-3.5" />
          <span>上一页</span>
        </Button>
        <Button
          size="sm"
          variant="outline"
          :disabled="props.page >= props.pageCount"
          @click="emit('page-change', props.page + 1)"
        >
          <span>下一页</span>
          <IconArrowRight class="size-3.5" />
        </Button>
      </div>
    </footer>
  </div>
</template>
