<script setup lang="ts">
import AppActionLink from '../primitives/AppActionLink.vue'
import AppIcon from '../primitives/AppIcon.vue'

defineProps<{ admin?: boolean }>()

const steps = [
  { index: '01', icon: 'course', title: '选择课程', description: '创建课程或进入已有课程空间' },
  { index: '02', icon: 'upload', title: '上传资料', description: '添加讲义、文档和课程媒体' },
  { index: '03', icon: 'extraction', title: '抽取并审核', description: '确认候选知识点与关系' },
  { index: '04', icon: 'graph', title: '浏览图谱', description: '从正式关系中探索课程知识' },
  { index: '05', icon: 'path', title: '开始学习', description: '按前置关系生成学习路径' },
] as const
</script>

<template>
  <section class="first-use-guide">
    <header>
      <div>
        <span class="dashboard-eyebrow"><AppIcon
          name="sparkles"
          :size="15"
        />首次使用</span>
        <h2>{{ admin ? '从创建第一门课程开始' : '从选择一门课程开始' }}</h2>
        <p>系统会沿同一条流程完成知识建设与学习，不需要在菜单中猜下一步。</p>
      </div>
      <AppActionLink
        to="/courses"
        :label="admin ? '开始创建课程' : '查看课程'"
        icon="next"
      >
        {{ admin ? '创建课程' : '查看课程' }}
      </AppActionLink>
    </header>
    <ol>
      <li
        v-for="step in steps"
        :key="step.index"
      >
        <span class="first-use-index">{{ step.index }}</span>
        <span class="first-use-icon"><AppIcon
          :name="step.icon"
          :size="19"
        /></span>
        <span><strong>{{ step.title }}</strong><small>{{ step.description }}</small></span>
      </li>
    </ol>
  </section>
</template>
