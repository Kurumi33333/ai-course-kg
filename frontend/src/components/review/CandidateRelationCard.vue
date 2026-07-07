<script setup lang="ts">
import type { CandidateRelation } from '../../types'
import AppButton from '../primitives/AppButton.vue'
import StatusBadge from '../primitives/StatusBadge.vue'

defineProps<{ candidate: CandidateRelation; busy?: boolean }>()
defineEmits<{ accept: [id: number]; reject: [id: number] }>()
</script>

<template>
  <article class="rounded-[var(--kg-radius-xl)] border border-[var(--kg-border)] bg-white p-5 shadow-[var(--kg-shadow-card)]">
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="text-base font-semibold">{{ candidate.source_name }} → {{ candidate.target_name }}</p>
        <div class="mt-2 flex items-center gap-2">
          <StatusBadge :value="candidate.relation_type" tone="info" />
          <StatusBadge :value="candidate.status" />
          <span class="text-xs text-slate-500">confidence {{ Number(candidate.confidence).toFixed(2) }}</span>
        </div>
        <p class="mt-2 text-xs text-orange-700">若 source/target 不存在，确认时自动创建最小节点。</p>
      </div>
      <div class="flex gap-2">
        <AppButton icon="check" size="sm" :loading="busy" @click="$emit('accept', candidate.id)">确认</AppButton>
        <AppButton icon="close" size="sm" variant="danger" :disabled="busy" @click="$emit('reject', candidate.id)">拒绝</AppButton>
      </div>
    </div>
    <blockquote class="mt-4 rounded-[var(--kg-radius-md)] border-l-4 border-[var(--kg-primary)] bg-slate-50 p-3 text-[13px] leading-5 text-slate-700">
      {{ candidate.evidence_text || '无 evidence' }}
    </blockquote>
  </article>
</template>
