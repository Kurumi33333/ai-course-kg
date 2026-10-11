<script setup lang="ts">
import { IconFileDescription, IconX } from '@/components/icons/lucide-motion-adapter'
import { Button } from '../ui/button'
import type { CandidateNodeEditDraft } from '../../domain/reviewModel'
import type { CandidateNode, CandidateRelation, CandidateRelationEdit } from '../../types'
import ReviewNodeEditForm from './ReviewNodeEditForm.vue'
import ReviewRelationEditForm from './ReviewRelationEditForm.vue'

const props = withDefaults(defineProps<{
  detailOpen: boolean
  editingNode: CandidateNode | null
  editingRelation: CandidateRelation | null
  nodeEdit: CandidateNodeEditDraft
  nodeEditError: string
  nodeFieldErrors: Record<string, string>
  relationEdit: CandidateRelationEdit
  relationEditError: string
  relationFieldErrors: Record<string, string>
  busy: number | null
  nodeTypes: readonly string[]
  relationTypes: readonly string[]
  showHeader?: boolean
}>(), {
  showHeader: true,
})

const emit = defineEmits<{
  close: []
  saveNode: []
  saveRelation: []
  'update:nodeEdit': [value: Partial<CandidateNodeEditDraft>]
  'update:relationEdit': [value: Partial<CandidateRelationEdit>]
}>()

</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Empty placeholder state (No double header, no nested card) -->
    <div
      v-if="!props.detailOpen"
      class="flex flex-col items-center justify-center py-20 px-4 text-center my-auto space-y-3"
    >
      <div class="flex size-12 items-center justify-center rounded-(--kg-apple-radius-control) border border-border/60 bg-muted/40 text-muted-foreground shadow-2xs">
        <IconFileDescription class="size-6" />
      </div>
      <div class="space-y-1">
        <h3 class="text-sm font-bold text-foreground">
          选择候选记录
        </h3>
        <p class="text-xs text-muted-foreground max-w-[240px] leading-relaxed">
          点击左侧列表中的「详情」，在此处核对原文证据并编辑修正字段。
        </p>
      </div>
    </div>

    <!-- Active Form View (When editing a node or relation) -->
    <div
      v-else
      class="space-y-4"
    >
      <!-- Header -->
      <header
        v-if="props.showHeader"
        class="flex items-center justify-between border-b border-border/50 pb-3"
      >
        <div class="space-y-0.5 min-w-0 flex-1">
          <h2 class="text-base font-bold tracking-tight text-foreground truncate">
            {{ props.editingNode ? '编辑候选知识点' : '编辑候选关系' }}
          </h2>
          <p class="text-xs text-muted-foreground truncate">
            核对证据并修正字段，保存后写入知识图谱。
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          aria-label="关闭候选详情"
          @click="emit('close')"
        >
          <IconX class="size-4" />
        </Button>
      </header>

      <ReviewNodeEditForm
        v-if="props.editingNode"
        :candidate-id="props.editingNode.id"
        :node-edit="props.nodeEdit"
        :node-edit-error="props.nodeEditError"
        :node-field-errors="props.nodeFieldErrors"
        :busy="props.busy"
        :node-types="props.nodeTypes"
        @close="emit('close')"
        @save="emit('saveNode')"
        @update:node-edit="emit('update:nodeEdit', $event)"
      />
      <ReviewRelationEditForm
        v-if="props.editingRelation"
        :candidate-id="props.editingRelation.id"
        :relation-edit="props.relationEdit"
        :relation-edit-error="props.relationEditError"
        :relation-field-errors="props.relationFieldErrors"
        :busy="props.busy"
        :relation-types="props.relationTypes"
        @close="emit('close')"
        @save="emit('saveRelation')"
        @update:relation-edit="emit('update:relationEdit', $event)"
      />
    </div>
  </div>
</template>

