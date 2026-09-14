<script setup lang="ts">
import AppIcon from '../primitives/AppIcon.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'

defineProps<{
  eyebrow?: string
  title: string
  description: string
}>()
</script>

<template>
  <main class="auth-shell flex min-h-screen items-center justify-center p-4 sm:p-6 md:p-8 bg-background">
    <div
      class="auth-ambient-light fixed inset-0 pointer-events-none opacity-40 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-muted/50 via-background to-background"
      aria-hidden="true"
    />
    <section class="auth-stage relative z-10 grid w-full max-w-4xl grid-cols-1 md:grid-cols-2 rounded-[var(--kg-apple-radius-large)] border border-border bg-card shadow-lg overflow-hidden">
      <aside
        class="auth-story flex flex-col justify-between p-8 md:p-10 border-b md:border-b-0 md:border-r border-border bg-muted/40"
        aria-label="产品介绍"
      >
        <div class="auth-brand flex items-center gap-3">
          <div class="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold shadow-xs">
            <AppIcon
              name="relation"
              :size="20"
            />
          </div>
          <strong class="text-base font-semibold tracking-tight text-foreground">课程知识图谱系统</strong>
        </div>
        <div class="auth-story-copy my-8 md:my-auto space-y-3">
          <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground leading-tight">
            <span>课程知识，</span><br class="hidden sm:inline"><span>清晰推进</span>
          </h1>
          <p class="text-sm text-muted-foreground leading-relaxed">
            课程资料经过候选抽取与人工审核后进入正式图谱，学习者始终只看到经过确认的知识。
          </p>
        </div>
        <ul class="auth-feature-list space-y-4">
          <li class="flex items-start gap-3">
            <div class="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground shadow-2xs">
              <AppIcon
                name="course"
                :size="14"
              />
            </div>
            <div>
              <strong class="block text-xs font-semibold text-foreground">课程隔离</strong>
              <small class="text-xs text-muted-foreground">每门课程独立管理资源和知识</small>
            </div>
          </li>
          <li class="flex items-start gap-3">
            <div class="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground shadow-2xs">
              <AppIcon
                name="check"
                :size="14"
              />
            </div>
            <div>
              <strong class="block text-xs font-semibold text-foreground">人工审核</strong>
              <small class="text-xs text-muted-foreground">候选内容确认后才进入正式图谱</small>
            </div>
          </li>
          <li class="flex items-start gap-3">
            <div class="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background text-foreground shadow-2xs">
              <AppIcon
                name="path"
                :size="14"
              />
            </div>
            <div>
              <strong class="block text-xs font-semibold text-foreground">正式路径</strong>
              <small class="text-xs text-muted-foreground">按确认过的关系生成学习顺序</small>
            </div>
          </li>
        </ul>
      </aside>

      <section
        v-smooth-corner
        class="auth-card flex flex-col justify-center p-8 md:p-10 bg-card text-card-foreground"
      >
        <header class="auth-card-header mb-6 space-y-1.5">
          <h2 class="text-xl md:text-2xl font-bold tracking-tight text-foreground">
            {{ title }}
          </h2>
          <p class="text-sm text-muted-foreground">
            {{ description }}
          </p>
        </header>
        <slot />
        <footer class="auth-card-footer mt-6">
          <slot name="footer" />
        </footer>
      </section>
    </section>
  </main>
</template>
