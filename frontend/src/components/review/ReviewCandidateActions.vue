<script setup lang="ts">
import { IconCheck, IconEye, IconX } from '@tabler/icons-vue'
import { Button } from '../ui/button'
import { candidateName, canReviewCandidate, type ReviewCandidate, type ReviewStatus } from '../../domain/reviewModel'

defineProps<{
  candidate: ReviewCandidate
  status: ReviewStatus
  busy: number | null
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
}>()
</script>

<template>
  <div class="review-candidate-actions">
    <template v-if="status === 'pending'">
      <Button
        size="sm"
        variant="default"
        :aria-label="`通过 ${candidateName(candidate)}`"
        :disabled="busy === candidate.id || !canReviewCandidate(candidate)"
        @click.stop="emit('decide', true, candidate)"
      >
        <IconCheck class="size-3.5" />
        <span>通过</span>
        <kbd class="review-action-shortcut">A</kbd>
      </Button>
      <Button
        size="sm"
        variant="outline"
        class="review-action-reject"
        :aria-label="`拒绝 ${candidateName(candidate)}`"
        :disabled="busy === candidate.id"
        @click.stop="emit('decide', false, candidate)"
      >
        <IconX class="size-3.5" />
        <span>拒绝</span>
        <kbd class="review-action-shortcut">R</kbd>
      </Button>
    </template>
    <Button
      size="sm"
      variant="ghost"
      class="review-action-detail"
      :aria-label="`查看 ${candidateName(candidate)} 详情`"
      :disabled="busy === candidate.id"
      @click.stop="emit('detail', candidate)"
    >
      <IconEye class="size-3.5" />
      <span>详情</span>
    </Button>
  </div>
</template>
