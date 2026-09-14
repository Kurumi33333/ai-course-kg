<script setup lang="ts">
import { IconCheck, IconEye, IconX } from '@tabler/icons-vue'
import { Button } from '../ui/button'
import StatusBadge from '../primitives/StatusBadge.vue'
import {
  candidateEvidence,
  candidateName,
  candidateType,
  canReviewCandidate,
  candidateValidationMessage,
  confidencePercent,
  type ReviewCandidate,
  type ReviewStatus,
} from '../../domain/reviewModel'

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
}>()
</script>

<template>
  <ul
    class="space-y-3 p-1 block md:hidden"
    aria-label="候选审核列表"
  >
    <li
      v-for="(candidate, index) in props.rows"
      :key="candidate.id"
      :aria-selected="props.selectedIndex === index"
      :data-keyboard-selected="props.selectedIndex === index ? 'true' : undefined"
      :class="[
        'rounded-[var(--kg-apple-radius-surface)] border border-border/70 bg-card p-4 shadow-2xs space-y-3',
        props.selectedIndex === index ? 'bg-muted/70 ring-2 ring-ring/30' : '',
      ]"
    >
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0 flex-1 space-y-1">
          <strong class="text-sm font-semibold text-foreground block truncate">{{ candidateName(candidate) }}</strong>
          <small class="text-xs text-muted-foreground block truncate">{{ props.resourceMap.get(candidate.resource_id) || '课程资料' }}</small>
        </div>
        <StatusBadge
          :value="candidateType(candidate)"
          tone="info"
        />
      </div>

      <div class="flex items-center gap-3 text-xs text-muted-foreground">
        <span class="shrink-0 font-medium">置信度</span>
        <div
          class="h-1.5 flex-1 rounded-full bg-muted overflow-hidden"
          aria-hidden="true"
        >
          <div
            class="h-full bg-foreground rounded-full transition-all"
            :style="{ width: `${confidencePercent(candidate)}%` }"
          />
        </div>
        <strong class="font-mono text-foreground font-bold shrink-0">{{ confidencePercent(candidate) }}%</strong>
      </div>

      <details class="text-xs text-muted-foreground group">
        <summary class="cursor-pointer font-medium text-foreground hover:underline select-none">
          查看原文证据
        </summary>
        <p class="mt-1.5 p-2 rounded-lg bg-muted/40 text-muted-foreground text-[11px] leading-relaxed border border-border/50">
          {{ candidateEvidence(candidate) }}
        </p>
      </details>

      <p
        v-if="!canReviewCandidate(candidate)"
        class="text-xs text-destructive font-medium"
      >
        {{ candidateValidationMessage(candidate) }}
      </p>

      <div class="flex items-center justify-end gap-2 pt-1 border-t border-border/40">
        <template v-if="props.status === 'pending'">
          <Button
            size="sm"
            variant="outline"
            class="h-7.5 text-xs text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 gap-1"
            :disabled="props.busy === candidate.id || !canReviewCandidate(candidate)"
            @click="emit('decide', true, candidate)"
          >
            <IconCheck class="size-3.5" />
            <span>通过</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            class="h-7.5 text-xs text-destructive border-destructive/30 hover:bg-destructive/10 gap-1"
            :disabled="props.busy === candidate.id"
            @click="emit('decide', false, candidate)"
          >
            <IconX class="size-3.5" />
            <span>拒绝</span>
          </Button>
        </template>
        <Button
          size="sm"
          variant="secondary"
          class="h-7.5 text-xs gap-1"
          :disabled="props.busy === candidate.id"
          @click="emit('detail', candidate)"
        >
          <IconEye class="size-3.5" />
          <span>详情</span>
        </Button>
      </div>
    </li>
  </ul>
</template>
