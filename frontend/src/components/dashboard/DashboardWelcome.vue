<script setup lang="ts">
import { useRouter } from 'vue-router'
import { IconArrowRight, IconUpload } from '@tabler/icons-vue'
import { Button } from '@/components/ui/button'
import { useDashboardMotion } from '../../composables/useDashboardMotion'

const props = withDefaults(defineProps<{
  username: string
  courseName: string
  courseId?: number
}>(), {
  courseId: undefined,
})

const emit = defineEmits<{
  uploadResource: []
  createTask: []
}>()

const router = useRouter()
const { bindScope, pressButton } = useDashboardMotion()

const hour = new Date().getHours()
const greeting = hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好'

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
    class="dashboard-welcome-hero relative w-full min-h-[175px] flex items-start justify-between select-none pt-0 pb-2"
  >
    <!-- Foreground Content (Left Area, Open Canvas Style) -->
    <div class="dashboard-welcome-content relative z-10 max-w-xl py-3">
      <p class="dashboard-welcome-greeting flex flex-wrap items-center gap-x-3 gap-y-2 text-[14.5px] font-normal tracking-tight">
        <span>{{ greeting }}，</span>
        <span class="font-bold ml-0.5">{{ username }}</span>
        <span
          class="dashboard-welcome-course"
          :title="courseName"
        >正在构建 · {{ courseName }}</span>
      </p>

      <!-- Main Title: 欢迎回到知识构建工作台 -->
      <h1 class="dashboard-welcome-title mt-2 text-[28px] sm:text-[30px] xl:text-[32px] font-black text-foreground tracking-tight leading-[1.18]">
        欢迎回到知识构建工作台
      </h1>

      <!-- Subtitle Description -->
      <p class="dashboard-welcome-desc mt-2.5 text-sm text-muted-foreground font-normal leading-relaxed">
        管理课程资源，构建知识图谱，探索课程的知识结构。
      </p>

      <!-- Action Buttons Row (Horizontal Pill Capsules) -->
      <div class="dashboard-welcome-actions mt-4 flex flex-wrap items-center gap-3.5">
        <!-- Primary Pill Button: Upload Resource -->
        <Button
          type="button"
          variant="default"
          class="dashboard-btn-primary"
          @pointerdown="pressButton($event, true)"
          @pointerup="pressButton($event, false)"
          @pointercancel="pressButton($event, false)"
          @pointerleave="pressButton($event, false)"
          @click="handleUpload"
        >
          <IconUpload class="size-4.5 stroke-[2.2]" />
          <span>上传课程资源</span>
        </Button>

        <!-- Secondary Pill Button: Create New Task -->
        <Button
          type="button"
          variant="outline"
          class="dashboard-btn-secondary"
          @pointerdown="pressButton($event, true)"
          @pointerup="pressButton($event, false)"
          @pointercancel="pressButton($event, false)"
          @pointerleave="pressButton($event, false)"
          @click="handleCreateTask"
        >
          <span>创建新任务</span>
          <IconArrowRight class="size-4 stroke-[2]" />
        </Button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.dashboard-btn-primary,
.dashboard-btn-secondary {
  position: relative;
  z-index: 20;
  min-height: 40px;
  gap: 10px;
  padding-inline: 24px;
  border-radius: var(--kg-radius-signature);
  font-size: 14px;
}

.dashboard-welcome-course {
  display: inline-block;
  max-width: min(28ch, 100%);
  overflow: hidden;
  padding: 5px 11px;
  border: 1px solid var(--dashboard-paper-edge);
  border-radius: var(--kg-apple-radius-pill);
  background: color-mix(in srgb, var(--dashboard-paper-overview) 76%, transparent);
  color: var(--dashboard-home-muted);
  font-size: var(--type-caption);
  font-weight: var(--swiss-weight-medium);
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
  -webkit-backdrop-filter: blur(var(--dashboard-glass-blur));
  backdrop-filter: blur(var(--dashboard-glass-blur));
}

@media (prefers-reduced-transparency: reduce) {
  .dashboard-welcome-course {
    background: var(--dashboard-paper-overview);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}

.dashboard-btn-primary {
  font-weight: 600;
  background: var(--dashboard-home-primary, var(--primary));
  color: var(--dashboard-home-primary-foreground, var(--primary-foreground));
}

.dashboard-btn-secondary {
  gap: 8px;
  font-weight: 500;
  border-color: var(--dashboard-home-border-soft, var(--border));
  background: var(--dashboard-home-surface, var(--background));
  color: var(--dashboard-home-foreground, var(--foreground));
}
</style>
