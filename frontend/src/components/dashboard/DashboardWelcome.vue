<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { IconArrowRight, IconUpload } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import type { DashboardNextAction } from '../../types'
import { useDashboardMotion } from '../../composables/useDashboardMotion'

const props = withDefaults(defineProps<{
  courseName: string
  courseId?: number
  nextAction: DashboardNextAction
}>(), {
  courseId: undefined,
})

const emit = defineEmits<{
  uploadResource: []
  createTask: []
}>()

const router = useRouter()
const { bindScope, pressButton } = useDashboardMotion()

const showUploadAction = computed(() => !(
  props.nextAction.kind === 'link'
  && props.nextAction.href?.includes('/resources')
))

function handleUpload() {
  emit('uploadResource')
  if (props.courseId) {
    void router.push(`/courses/${props.courseId}/resources`)
  } else {
    void router.push('/courses')
  }
}

function handleCreateTask() {
  emit('createTask')
}
</script>

<template>
  <header
    :ref="bindScope"
    class="dashboard-welcome-hero relative w-full flex items-start justify-between"
  >
    <div class="dashboard-welcome-content relative z-10">
      <h1 class="dashboard-welcome-title">
        下一步，从这里继续
      </h1>

      <p
        class="dashboard-welcome-course"
        :title="courseName"
      >
        <span>当前课程</span>
        <strong>{{ courseName }}</strong>
      </p>

      <p class="dashboard-welcome-desc">
        {{ nextAction.description }}
      </p>

      <div class="dashboard-welcome-actions">
        <RouterLink
          v-if="nextAction.kind === 'link'"
          class="dashboard-btn-primary"
          :to="nextAction.href || '/courses'"
          @pointerdown="pressButton($event, true)"
          @pointerup="pressButton($event, false)"
          @pointercancel="pressButton($event, false)"
          @pointerleave="pressButton($event, false)"
        >
          <span>{{ nextAction.label }}</span>
          <IconArrowRight
            class="size-4 stroke-[2]"
            aria-hidden="true"
          />
        </RouterLink>

        <Button
          v-else
          type="button"
          variant="default"
          class="dashboard-btn-primary"
          @pointerdown="pressButton($event, true)"
          @pointerup="pressButton($event, false)"
          @pointercancel="pressButton($event, false)"
          @pointerleave="pressButton($event, false)"
          @click="handleCreateTask"
        >
          <span>{{ nextAction.label }}</span>
          <IconArrowRight
            class="size-4 stroke-[2]"
            aria-hidden="true"
          />
        </Button>

        <Button
          v-if="showUploadAction"
          type="button"
          variant="outline"
          class="dashboard-btn-secondary"
          @pointerdown="pressButton($event, true)"
          @pointerup="pressButton($event, false)"
          @pointercancel="pressButton($event, false)"
          @pointerleave="pressButton($event, false)"
          @click="handleUpload"
        >
          <IconUpload
            class="size-4 stroke-[1.9]"
            aria-hidden="true"
          />
          <span>上传课程资源</span>
        </Button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.dashboard-welcome-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--swiss-space-2);
}

.dashboard-btn-primary,
.dashboard-btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--kg-control-height);
  gap: var(--swiss-space-2);
  border-radius: var(--workspace-control-radius);
  padding-inline: var(--swiss-space-4);
  font-size: var(--type-body);
  font-weight: var(--swiss-weight-semibold);
  line-height: var(--swiss-leading-snug);
  text-decoration: none;
  transition: background-color var(--swiss-duration-fast) var(--swiss-easing-default),
    border-color var(--swiss-duration-fast) var(--swiss-easing-default),
    color var(--swiss-duration-fast) var(--swiss-easing-default),
    transform var(--swiss-duration-fast) var(--swiss-easing-default);
}

.dashboard-btn-primary {
  border: var(--workspace-border-width) solid var(--dashboard-home-primary);
  background: var(--dashboard-home-primary);
  color: var(--dashboard-home-primary-foreground);
}


.dashboard-btn-secondary {
  border: var(--workspace-border-width) solid var(--dashboard-home-border-soft);
  background: var(--dashboard-home-surface);
  color: var(--dashboard-home-foreground);
}


.dashboard-btn-primary:focus-visible,
.dashboard-btn-secondary:focus-visible {
  outline: none;
  box-shadow: var(--kg-dashboard-focus-ring);
}
</style>
