<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { IconArrowRight, IconUpload } from '@tabler/icons-vue'
import GlassBubbleCanvas from './GlassBubbleCanvas.vue'
import { dashboardHomeDesign } from '../../design/tokens'

const props = withDefaults(defineProps<{
  username: string
  courseId?: number
}>(), {
  courseId: undefined,
})

const emit = defineEmits<{
  uploadResource: []
  createTask: []
}>()

const router = useRouter()

const greeting = computed(() => '下午好')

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
    class="dashboard-welcome-hero relative w-full min-h-[175px] flex items-start justify-between select-none pt-0 pb-2"
  >
    <!-- Single decorative 3D bubble scene; cards use their own material tier. -->
    <div
      class="peach-gold-ambient-glow pointer-events-none absolute -top-10 right-4 w-[380px] h-[300px] rounded-full -z-10"
      aria-hidden="true"
    />

    <div
      class="bubble-canvas-slot pointer-events-none absolute -top-8 right-2 w-[440px] h-[360px] z-0"
      aria-hidden="true"
    >
      <GlassBubbleCanvas
        class="h-full w-full"
        :visual-scale="dashboardHomeDesign.heroBubbleScale"
      />
    </div>

    <!-- Foreground Content (Left Area, Open Canvas Style) -->
    <div class="dashboard-welcome-content relative z-10 max-w-xl py-3">
      <!-- Greeting line: 下午好，theo -->
      <p class="dashboard-welcome-greeting flex items-center text-[14.5px] font-normal text-slate-700 tracking-tight">
        <span>{{ greeting }}，</span>
        <span class="font-bold text-slate-950 ml-0.5">{{ username }}</span>
      </p>

      <!-- Main Title: 欢迎回到知识构建工作台 -->
      <h1 class="dashboard-welcome-title mt-2 text-[28px] sm:text-[30px] xl:text-[32px] font-black text-slate-950 tracking-tight leading-[1.18]">
        欢迎回到知识构建工作台
      </h1>

      <!-- Subtitle Description -->
      <p class="dashboard-welcome-desc mt-2.5 text-sm text-slate-600 font-normal leading-relaxed">
        管理课程资源，构建知识图谱，探索课程的知识结构。
      </p>

      <!-- Action Buttons Row (Horizontal Pill Capsules) -->
      <div class="dashboard-welcome-actions mt-4 flex flex-wrap items-center gap-3.5">
        <!-- Primary Pill Button: Upload Resource -->
        <button
          type="button"
          class="dashboard-btn-primary inline-flex items-center justify-center gap-2.5 rounded-(--kg-radius-signature) bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-4px_rgba(30,41,59,0.35)] hover:bg-slate-800 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer select-none"
          @click="handleUpload"
        >
          <IconUpload class="size-4.5 stroke-[2.2]" />
          <span>上传课程资源</span>
        </button>

        <!-- Secondary Pill Button: Create New Task -->
        <button
          type="button"
          class="dashboard-btn-secondary inline-flex items-center justify-center gap-2 rounded-(--kg-radius-signature) border border-slate-200/90 bg-white/90 px-6 py-2.5 text-sm font-medium text-slate-700 shadow-xs hover:border-slate-300 hover:bg-white hover:text-slate-900 hover:shadow-sm hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer select-none"
          @click="handleCreateTask"
        >
          <span>创建新任务</span>
          <IconArrowRight class="size-4 stroke-[2]" />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.dashboard-welcome-hero {
  /* contain: layout removed — it creates an implicit clip boundary that
     truncates the bubble glow/orbit at the hero edges. */
}

/* Keep the decorative light separate from the interactive card material. */
.peach-gold-ambient-glow {
  background: radial-gradient(
    circle at 58% 42%,
    rgba(254, 215, 170, 0.45) 0%,
    rgba(253, 230, 138, 0.25) 30%,
    rgba(224, 231, 255, 0.2) 55%,
    rgba(255, 255, 255, 0) 75%
  );
  filter: blur(28px);
}

.dashboard-btn-primary,
.dashboard-btn-secondary {
  position: relative;
  z-index: 20;
}
</style>
