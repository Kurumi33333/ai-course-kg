<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { IconArrowUpRight } from '@tabler/icons-vue'
import DashboardGlassCard from './DashboardGlassCard.vue'

defineProps<{
  courseId?: number
}>()
</script>

<template>
  <DashboardGlassCard
    class="dashboard-quote-card shrink-0 p-4 select-none relative overflow-hidden group"
  >
    <!-- 琥珀暖金 + 浅紫双色柔和氛围微光，呼应主气泡 -->
    <div
      class="pointer-events-none absolute -right-6 -top-6 size-28 rounded-full bg-linear-to-br from-amber-400/18 via-orange-300/10 to-purple-500/10 blur-xl group-hover:scale-110 transition-transform duration-500"
      aria-hidden="true"
    />

    <div class="relative z-10 flex flex-col justify-between h-full min-h-[120px]">
      <!-- Top: Quote Mark & Label -->
      <div>
        <div class="flex items-center justify-between">
          <span
            class="text-2xl font-serif text-amber-500/80 dark:text-amber-400/60 select-none font-bold leading-none"
            aria-hidden="true"
          >
            “
          </span>
          <span class="text-[10px] font-semibold tracking-wider text-slate-400 dark:text-slate-400 uppercase">
            图谱寄语
          </span>
        </div>

        <p class="mt-1.5 text-[13px] font-medium text-slate-700 dark:text-slate-200 leading-relaxed tracking-wide">
          知识不是信息的堆积，<br>
          而是理解世界的方式。
        </p>
      </div>

      <!-- Bottom: Motto & Explore Action -->
      <div class="mt-3 pt-2.5 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between">
        <span class="text-[10.5px] text-slate-400 dark:text-slate-400 tracking-wider">
          构建 · 连接 · 启发
        </span>

        <RouterLink
          :to="courseId ? `/courses/${courseId}/graph` : '/courses'"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 text-[11px] font-semibold shadow-xs hover:shadow-sm hover:-translate-y-0.2 active:translate-y-0 transition-all cursor-pointer"
        >
          <span>进入图谱</span>
          <IconArrowUpRight class="size-3 stroke-[2.2]" />
        </RouterLink>
      </div>
    </div>
  </DashboardGlassCard>
</template>
