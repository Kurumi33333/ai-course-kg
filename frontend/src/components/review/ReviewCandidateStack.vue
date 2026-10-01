<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ReviewAgentBubble from './ReviewAgentBubble.vue'
import type { ReviewCandidate, ReviewStatus } from '../../domain/reviewModel'

const props = defineProps<{
  rows: ReviewCandidate[]
  status: ReviewStatus
  busy: number | null
  resourceMap: Map<number, string>
  selectedIndex?: number
}>()

const emit = defineEmits<{
  decide: [accepted: boolean, candidate: ReviewCandidate]
  detail: [candidate: ReviewCandidate]
  select: [index: number]
}>()

const activeIndex = computed(() => {
  const max = Math.max(0, props.rows.length - 1)
  const idx = props.selectedIndex ?? 0
  return Math.min(Math.max(0, idx), max)
})

const topCandidate = computed(() => props.rows[activeIndex.value] as ReviewCandidate | undefined)
const middleCandidate = computed(() => props.rows[activeIndex.value + 1] as ReviewCandidate | undefined)
const bottomCandidate = computed(() => props.rows[activeIndex.value + 2] as ReviewCandidate | undefined)

const dismissingId = ref<number | null>(null)
const dismissingDir = ref<'accept' | 'reject' | null>(null)

watch(() => props.rows.length, () => {
  dismissingId.value = null
  dismissingDir.value = null
})

function handleDecide(accepted: boolean, candidate: ReviewCandidate) {
  dismissingId.value = candidate.id
  dismissingDir.value = accepted ? 'accept' : 'reject'

  emit('decide', accepted, candidate)

  setTimeout(() => {
    if (dismissingId.value === candidate.id) {
      dismissingId.value = null
      dismissingDir.value = null
    }
  }, 340)
}
</script>

<template>
  <div class="review-bubble-stack-stage">
    <!-- Bottom Peek Bubble (Layer 2) -->
    <div
      v-if="bottomCandidate"
      class="review-bubble-stack-layer review-bubble-stack-bottom"
      aria-hidden="true"
    >
      <ReviewAgentBubble
        :candidate="bottomCandidate"
        :status="props.status"
        :busy="props.busy"
        :resource-name="props.resourceMap.get(bottomCandidate.resource_id)"
        :is-peek="true"
      />
    </div>

    <!-- Middle Peek Bubble (Layer 1) -->
    <div
      v-if="middleCandidate"
      class="review-bubble-stack-layer review-bubble-stack-middle"
      aria-hidden="true"
    >
      <ReviewAgentBubble
        :candidate="middleCandidate"
        :status="props.status"
        :busy="props.busy"
        :resource-name="props.resourceMap.get(middleCandidate.resource_id)"
        :is-peek="true"
      />
    </div>

    <!-- Active Foreground Bubble (Layer 0) -->
    <div
      v-if="topCandidate"
      class="review-bubble-stack-layer review-bubble-stack-top"
    >
      <ReviewAgentBubble
        :candidate="topCandidate"
        :status="props.status"
        :busy="props.busy"
        :resource-name="props.resourceMap.get(topCandidate.resource_id)"
        :is-selected="true"
        :dismiss-direction="dismissingId === topCandidate.id ? dismissingDir : null"
        @decide="handleDecide"
        @detail="emit('detail', $event)"
      />
    </div>
  </div>
</template>
