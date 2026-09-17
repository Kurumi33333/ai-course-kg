<script setup lang="ts">
import { IconCheck, IconSparkles } from '@tabler/icons-vue'
import { Button } from '../ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../ui/sheet'

defineProps<{
  open: boolean
  bulkLoading: boolean
  minimumConfidence: number
  pendingCount: number
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  confirm: []
}>()
</script>

<template>
  <Sheet
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <SheetContent
      side="right"
      class="w-full sm:max-w-md p-4"
    >
      <SheetHeader class="pb-4 border-b border-border/50">
        <SheetTitle>批量通过高置信候选</SheetTitle>
        <SheetDescription>{{ `置信度达到 ${Math.round(minimumConfidence * 100)}% 的候选将写入知识图谱` }}</SheetDescription>
      </SheetHeader>
      <div class="mt-6 space-y-5">
        <div class="flex items-center gap-3 p-4 rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/30">
          <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] bg-foreground text-background">
            <IconSparkles class="size-5" />
          </div>
          <div class="min-w-0 flex-1">
            <h4 class="text-xs font-bold text-foreground">
              确认批量写入
            </h4>
            <p class="text-xs text-muted-foreground mt-0.5">
              此操作会同时处理当前任务中的高置信知识点与关系。
            </p>
          </div>
        </div>

        <dl class="rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-card p-4 space-y-2 text-xs">
          <div class="flex justify-between">
            <dt class="text-muted-foreground">
              处理范围
            </dt>
            <dd class="font-medium text-foreground">
              知识点与关系
            </dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-muted-foreground">
              最低置信度
            </dt>
            <dd class="font-mono font-bold text-foreground">
              {{ Math.round(minimumConfidence * 100) }}%
            </dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-muted-foreground">
              当前待审核
            </dt>
            <dd class="font-mono font-bold text-foreground">
              {{ pendingCount }} 条候选
            </dd>
          </div>
        </dl>

        <div class="flex items-center justify-end gap-2 pt-2">
          <Button
            variant="secondary"
            size="sm"
            class="rounded-lg h-8 text-xs"
            @click="emit('update:open', false)"
          >
            取消
          </Button>
          <Button
            size="sm"
            class="rounded-lg h-8 text-xs gap-1 shadow-2xs"
            :disabled="bulkLoading"
            @click="emit('confirm')"
          >
            <IconCheck class="size-3.5" />
            <span>{{ bulkLoading ? '写入中...' : '确认通过高置信候选' }}</span>
          </Button>
        </div>
      </div>
    </SheetContent>
  </Sheet>
</template>
