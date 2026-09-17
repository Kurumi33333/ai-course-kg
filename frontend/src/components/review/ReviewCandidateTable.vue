<script setup lang="ts">
import { IconArrowLeft, IconArrowRight, IconCheck, IconEye, IconX } from '@tabler/icons-vue'
import { Button } from '../ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'
import StatusBadge from '../primitives/StatusBadge.vue'
import ReviewCandidateList from './ReviewCandidateList.vue'
import {
  candidateEvidence,
  candidateName,
  candidateType,
  candidateValidationMessage,
  canReviewCandidate,
  confidencePercent,
  type ReviewCandidate,
  type ReviewStatus,
} from '../../domain/reviewModel'

defineProps<{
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
  <template v-if="rows.length">
    <div class="hidden md:block rounded-[var(--kg-apple-radius-surface)] border border-border/70 overflow-hidden">
      <Table class="review-table workspace-data-table">
        <TableHeader class="bg-muted/40">
          <TableRow class="hover:bg-transparent">
            <TableHead class="text-xs font-bold text-foreground">
              候选内容
            </TableHead>
            <TableHead class="text-xs font-bold text-foreground w-24">
              类型
            </TableHead>
            <TableHead class="text-xs font-bold text-foreground w-32">
              置信度
            </TableHead>
            <TableHead class="text-xs font-bold text-foreground w-36">
              抽取来源
            </TableHead>
            <TableHead class="text-xs font-bold text-foreground text-right w-44">
              操作
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <TableRow
            v-for="(candidate, index) in rows"
            :key="candidate.id"
            :aria-selected="selectedIndex === index"
            :data-keyboard-selected="selectedIndex === index ? 'true' : undefined"
            :tabindex="selectedIndex === index ? 0 : -1"
            :class="[
              'hover:bg-muted/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50',
              selectedIndex === index ? 'bg-muted/70' : '',
            ]"
            :data-status="status"
            @click="emit('detail', candidate)"
          >
            <TableCell class="py-3">
              <div class="space-y-1">
                <strong class="text-xs font-semibold text-foreground block">{{ candidateName(candidate) }}</strong>
                <p class="text-xs text-muted-foreground line-clamp-1">
                  {{ candidateEvidence(candidate) }}
                </p>
                <p
                  v-if="!canReviewCandidate(candidate)"
                  class="text-xs text-destructive font-medium"
                >
                  {{ candidateValidationMessage(candidate) }}
                </p>
              </div>
            </TableCell>

            <TableCell class="py-3">
              <StatusBadge
                :value="candidateType(candidate)"
                tone="info"
              />
            </TableCell>

            <TableCell class="py-3">
              <div class="flex items-center gap-2">
                <div
                  class="h-1.5 w-16 rounded-full bg-muted overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    class="h-full rounded-full transition-all"
                    :class="[
                      confidencePercent(candidate) >= 85
                        ? 'bg-emerald-500'
                        : confidencePercent(candidate) >= 70
                          ? 'bg-amber-500'
                          : 'bg-muted-foreground/60',
                    ]"
                    :style="{ width: `${confidencePercent(candidate)}%` }"
                  />
                </div>
                <span
                  class="font-mono text-xs font-bold"
                  :class="[
                    confidencePercent(candidate) >= 85
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : confidencePercent(candidate) >= 70
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-muted-foreground',
                  ]"
                >
                  {{ confidencePercent(candidate) }}%
                </span>
              </div>
            </TableCell>

            <TableCell class="py-3 text-xs text-muted-foreground truncate max-w-[140px]">
              {{ resourceMap.get(candidate.resource_id) || '课程资料' }}
            </TableCell>

            <TableCell class="py-3 text-right">
              <div class="flex items-center justify-end gap-1.5">
                <template v-if="status === 'pending'">
                  <Button
                    size="sm"
                    variant="outline"
                    class="h-7.5 text-xs text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 gap-1"
                    :aria-label="`通过 ${candidateName(candidate)}`"
                    :disabled="busy === candidate.id || !canReviewCandidate(candidate)"
                    @click.stop="emit('decide', true, candidate)"
                  >
                    <IconCheck class="size-3.5" />
                    <span>通过</span>
                    <kbd class="ml-0.5 px-1 py-0.5 rounded bg-emerald-500/15 text-2xs font-mono border border-emerald-500/30 hidden lg:inline-block">A</kbd>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    class="h-7.5 text-xs text-destructive border-destructive/30 hover:bg-destructive/10 gap-1"
                    :aria-label="`拒绝 ${candidateName(candidate)}`"
                    :disabled="busy === candidate.id"
                    @click.stop="emit('decide', false, candidate)"
                  >
                    <IconX class="size-3.5" />
                    <span>拒绝</span>
                    <kbd class="ml-0.5 px-1 py-0.5 rounded bg-destructive/15 text-2xs font-mono border border-destructive/30 hidden lg:inline-block">R</kbd>
                  </Button>
                </template>
                <Button
                  size="sm"
                  variant="secondary"
                  class="h-7.5 text-xs gap-1 shadow-2xs"
                  :disabled="busy === candidate.id"
                  @click.stop="emit('detail', candidate)"
                >
                  <IconEye class="size-3.5" />
                  <span>详情</span>
                </Button>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <ReviewCandidateList
      :rows="rows"
      :status="status"
      :busy="busy"
      :resource-map="resourceMap"
      :selected-index="selectedIndex"
      @decide="handleDecide"
      @detail="emit('detail', $event)"
    />
  </template>

  <footer class="flex items-center justify-between border-t border-border/50 pt-3 text-xs">
    <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 条</span>
    <div class="flex items-center gap-1.5">
      <Button
        size="sm"
        variant="outline"
        class="rounded-lg h-7.5 text-xs shadow-2xs gap-1"
        :disabled="page <= 1"
        @click="emit('page-change', page - 1)"
      >
        <IconArrowLeft class="size-3.5" />
        <span>上一页</span>
      </Button>
      <Button
        size="sm"
        variant="outline"
        class="rounded-lg h-7.5 text-xs shadow-2xs gap-1"
        :disabled="page >= pageCount"
        @click="emit('page-change', page + 1)"
      >
        <span>下一页</span>
        <IconArrowRight class="size-3.5" />
      </Button>
    </div>
  </footer>
</template>
