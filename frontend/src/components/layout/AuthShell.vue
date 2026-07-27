<script setup lang="ts">
import AppIcon from '../primitives/AppIcon.vue'

defineProps<{
  eyebrow: string
  title: string
  description: string
}>()
</script>

<template>
  <main class="auth-shell">
    <section class="auth-stage">
      <aside
        class="auth-story"
        aria-label="产品介绍"
      >
        <div class="auth-brand">
          <span><AppIcon
            name="relation"
            :size="28"
          /></span>
          <strong>课程知识图谱系统</strong>
        </div>
        <div class="auth-story-copy">
          <span class="auth-story-eyebrow">KNOWLEDGE WORKSPACE</span>
          <h1>让课程知识<br>成为可探索的地图</h1>
          <p>从课程资源、知识关系到学习路径，在同一个工作台持续推进。</p>
        </div>
        <ul class="auth-feature-list">
          <li><span><AppIcon name="relation" /></span><div><strong>结构化知识</strong><small>把分散知识点组织成清晰关系</small></div></li>
          <li><span><AppIcon name="resource" /></span><div><strong>回到课程上下文</strong><small>关联讲义、视频与学习证据</small></div></li>
          <li><span><AppIcon name="path" /></span><div><strong>持续学习</strong><small>沿学习路径继续上次进度</small></div></li>
        </ul>
      </aside>

      <section class="auth-card">
        <header class="auth-card-header">
          <span>{{ eyebrow }}</span>
          <h2>{{ title }}</h2>
          <p>{{ description }}</p>
        </header>
        <slot />
        <footer class="auth-card-footer">
          <slot name="footer" />
        </footer>
      </section>
    </section>
  </main>
</template>
