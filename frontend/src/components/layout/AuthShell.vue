<script setup lang="ts">
import AppIcon from '../primitives/AppIcon.vue'
import AppBrandMark from '../primitives/AppBrandMark.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'
import { PRODUCT_BRAND } from '../../lib/brand'

defineProps<{
  eyebrow?: string
  title: string
  description: string
}>()
</script>

<template>
  <main class="auth-shell">
    <section
      v-smooth-corner
      class="auth-stage"
    >
      <aside
        class="auth-story"
        aria-label="产品介绍"
      >
        <div class="auth-brand">
          <div class="auth-brand-mark">
            <AppBrandMark class="size-8" />
          </div>
          <strong>{{ PRODUCT_BRAND.name }}</strong>
        </div>
        <div class="auth-story-copy">
          <h1>
            <span>课程知识，</span><br><span>清晰推进</span>
          </h1>
          <p>
            课程资料经过候选抽取与人工审核后进入正式图谱，学习者始终只看到经过确认的知识。
          </p>
        </div>
        <ul class="auth-feature-list">
          <li>
            <div class="auth-feature-icon">
              <AppIcon
                name="course"
                :size="14"
              />
            </div>
            <div>
              <strong>课程隔离</strong>
              <small>每门课程独立管理资源和知识</small>
            </div>
          </li>
          <li>
            <div class="auth-feature-icon">
              <AppIcon
                name="check"
                :size="14"
              />
            </div>
            <div>
              <strong>人工审核</strong>
              <small>候选内容确认后才进入正式图谱</small>
            </div>
          </li>
          <li>
            <div class="auth-feature-icon">
              <AppIcon
                name="path"
                :size="14"
              />
            </div>
            <div>
              <strong>正式路径</strong>
              <small>按确认过的关系生成学习顺序</small>
            </div>
          </li>
        </ul>
      </aside>

      <section
        class="auth-card"
      >
        <header class="auth-card-header">
          <h2>
            {{ title }}
          </h2>
          <p>
            {{ description }}
          </p>
        </header>
        <slot />
        <footer class="auth-card-footer">
          <slot name="footer" />
        </footer>
      </section>
    </section>
  </main>
</template>

<style src="../../styles/auth.css"></style>
