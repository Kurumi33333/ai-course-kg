<script setup lang="ts">
import { ArrowRight, FileStack, ShieldCheck, Workflow, Sparkles } from '@/components/icons/lucide-motion-adapter'
import { Button } from '@/components/ui/button'

defineProps<{
  canCreate: boolean
}>()

defineEmits<{
  start: []
}>()

const steps = [
  { icon: FileStack, title: '创建课程并上传资料', detail: '支持 txt、docx、pdf，按课程隔离管理。' },
  { icon: Sparkles, title: 'AI 抽取知识点', detail: '规则预扫描 + 大模型判断，产出待审核候选。' },
  { icon: ShieldCheck, title: '人工审核', detail: '候选必须经你确认，才会进入正式图谱。' },
  { icon: Workflow, title: '查看知识图谱', detail: '浏览节点、关系与课程建设进度。' },
]
</script>

<template>
  <section
    class="dashboard-empty-state"
    aria-labelledby="dashboard-empty-title"
  >
    <div class="dashboard-empty-intro">
      <span class="dashboard-empty-eyebrow">开始建设</span>
      <h2 id="dashboard-empty-title">
        {{ canCreate ? '从第一门课程开始' : '还没有可查看的课程' }}
      </h2>
      <p>
        {{ canCreate
          ? '创建课程并上传资料后，这里会显示真实的课程建设进度、待办任务和图谱预览。'
          : '课程由管理员创建。课程建好后，这里会显示建设进度和知识图谱预览。' }}
      </p>
      <Button
        v-if="canCreate"
        class="dashboard-empty-action"
        @click="$emit('start')"
      >
        <span>创建第一门课程</span>
        <ArrowRight
          class="size-4"
          aria-hidden="true"
        />
      </Button>
    </div>
    <ol class="dashboard-empty-steps">
      <li
        v-for="(step, index) in steps"
        :key="step.title"
        class="dashboard-empty-step"
      >
        <span class="dashboard-empty-step-index">{{ index + 1 }}</span>
        <component
          :is="step.icon"
          class="dashboard-empty-step-icon"
          aria-hidden="true"
        />
        <div>
          <strong>{{ step.title }}</strong>
          <span>{{ step.detail }}</span>
        </div>
      </li>
    </ol>
  </section>
</template>
