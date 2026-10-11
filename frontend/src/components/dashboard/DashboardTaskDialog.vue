<script setup lang="ts">
import { toRef, watch } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import AppIcon from '../primitives/AppIcon.vue'
import { useDashboardTaskDialog } from '../../composables/useDashboardTaskDialog'
import type { ExtractionTask } from '../../types'

const props = defineProps<{
  courseId: number
  open: boolean
}>()
const emit = defineEmits<{
  'update:open': [value: boolean]
  started: [task: ExtractionTask]
}>()

const {
  resources,
  selectedResourceId,
  loading,
  submitting,
  error,
  submitError,
  availableResources,
  loadResources,
  startTask,
} = useDashboardTaskDialog(toRef(props, 'courseId'))

function close() {
  if (!submitting.value) emit('update:open', false)
}

async function handleStartTask() {
  const task = await startTask()
  if (!task) return
  emit('started', task)
  emit('update:open', false)
}

watch(() => props.open, (open) => {
  if (open) void loadResources()
})
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="dashboard-task-dialog-content">
      <DialogHeader>
        <DialogTitle>开始识别课程知识</DialogTitle>
        <DialogDescription>
          选择已解析的课程资料来识别知识点和关系；识别结果经人工审核后才会进入正式图谱。
        </DialogDescription>
      </DialogHeader>

      <Alert
        v-if="error"
        variant="destructive"
      >
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>

      <div
        v-if="loading"
        class="flex min-h-32 items-center justify-center"
        aria-live="polite"
      >
        <Spinner class="text-primary" />
        <span class="sr-only">正在加载可识别的课程资料</span>
      </div>

      <Empty
        v-else-if="!availableResources.length"
        class="dashboard-task-dialog-empty"
      >
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AppIcon name="resource" />
          </EmptyMedia>
          <EmptyTitle>{{ resources.length ? '暂无可识别的课程资料' : '暂无课程资料' }}</EmptyTitle>
          <EmptyDescription>
            {{ resources.length ? '请确认资料已解析完成，或等待当前识别任务处理。' : '请先上传课程资料，再从这里开始识别。' }}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>

      <form
        v-else
        class="dashboard-task-dialog-form"
        @submit.prevent="handleStartTask"
      >
        <FieldGroup>
          <Field :data-invalid="Boolean(submitError) || undefined">
            <FieldLabel for="dashboard-task-resource">
              识别资料
            </FieldLabel>
            <Select
              v-model="selectedResourceId"
              :disabled="submitting"
            >
              <SelectTrigger
                id="dashboard-task-resource"
                class="w-full"
                :aria-invalid="submitError ? 'true' : undefined"
              >
                <SelectValue placeholder="选择一份已解析的资料" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem
                    v-for="resource in availableResources"
                    :key="resource.id"
                    :value="String(resource.id)"
                  >
                    {{ resource.original_filename }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>
              支持已解析的 TXT、DOCX、PDF 资源。
            </FieldDescription>
            <FieldError :errors="[submitError]" />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="submitting"
            @click="close"
          >
            取消
          </Button>
          <Button
            type="submit"
            :disabled="submitting || !selectedResourceId"
          >
            <Spinner
              v-if="submitting"
              data-icon="inline-start"
            />
            <AppIcon
              v-else
              name="extraction"
              data-icon="inline-start"
            />
            {{ submitting ? '启动中…' : '开始识别' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
