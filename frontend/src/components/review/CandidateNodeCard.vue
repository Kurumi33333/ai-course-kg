<script setup lang="ts">
import type { CandidateNode } from '../../types'
import AppButton from '../primitives/AppButton.vue'
import StatusBadge from '../primitives/StatusBadge.vue'

defineProps<{ candidate: CandidateNode; busy?: boolean }>()
defineEmits<{ accept: [id: number]; reject: [id: number] }>()
</script>

<template>
  <article class="rounded-[var(--kg-radius-xl)] border border-[var(--kg-border)] bg-white p-5 shadow-[var(--kg-shadow-card)]">
    <div class="flex items-start justify-between gap-4">
      <div>
        <p class="text-base font-semibold">{{ candidate.name }}</p>
        <div class="mt-2 flex items-center gap-2">
          <StatusBadge :value="candidate.type" tone="info" />
          <StatusBadge :value="candidate.status" />
          <span class="text-xs text-slate-500">confidence {{ Number(candidate.confidence).toFixed(2) }}</span>
        </div>
      </div>
      <div class="flex gap-2">
        <AppButton icon="check" size="sm" :loading="busy" @click="$emit('accept', candidate.id)">确认</AppButton>
        <AppButton icon="close" size="sm" variant="danger" :disabled="busy" @click="$emit('reject', candidate.id)">拒绝</AppButton>
      </div>
    </div>
    <p v-if="candidate.description" class="mt-3 text-sm text-slate-600">{{ candidate.description }}</p>
    <blockquote class="mt-4 rounded-[var(--kg-radius-md)] border-l-4 border-[var(--kg-primary)] bg-slate-50 p-3 text-[13px] leading-5 text-slate-700">
      {{ candidate.evidence_text || '无 evidence' }}
    </blockquote>
  </article>
</template>
