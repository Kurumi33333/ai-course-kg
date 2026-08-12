<script setup lang="ts">
import AppActionLink from '../primitives/AppActionLink.vue'
import AppIcon from '../primitives/AppIcon.vue'
import { vSmoothCorner } from '../../directives/smoothCorner'

defineProps<{ admin?: boolean }>()

const steps = [
  { icon: 'course', title: '准备课程', description: '创建课程并上传真实学习资料' },
  { icon: 'extraction', title: '构建知识', description: '抽取、审核并组织知识关系' },
  { icon: 'path', title: '开始学习', description: '浏览图谱并生成学习路径' },
] as const
</script>

<template>
  <section
    v-smooth-corner
    class="first-use-guide"
  >
    <header>
      <div>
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
        :key="step.title"
      >
        <span class="first-use-icon"><AppIcon :name="step.icon" /></span>
        <span><strong>{{ step.title }}</strong><small>{{ step.description }}</small></span>
      </li>
    </ol>
  </section>
</template>
