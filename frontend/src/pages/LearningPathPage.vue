<script setup lang="ts">
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import SmoothCard from '../components/primitives/SmoothCard.vue'
import SolarIcon from '../components/primitives/SolarIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'

const stats = [
  ['8', '知识点节点', 'course'],
  ['约 6.5 小时', '预计总学习时长', 'stats'],
  ['24', '关联知识点', 'book'],
  ['92%', '学习者推荐度', 'bookmark'],
] as const
const steps = [
  ['感知机', '基础概念', '约 30 分钟', '了解感知机的基本原理，掌握线性分类模型的思想。'],
  ['激活函数', '基础概念', '约 45 分钟', '学习常见激活函数及其特性，理解非线性变换的作用。'],
  ['反向传播', '核心算法', '约 60 分钟', '理解梯度下降与链式法则，掌握反向传播算法原理。'],
  ['神经网络', '核心概念', '约 60 分钟', '构建多层神经网络模型，理解前向传播过程与参数学习。'],
  ['深度神经网络', '核心概念', '约 75 分钟', '深入理解深度网络的表示能力与训练挑战。'],
  ['卷积神经网络', '应用方向', '约 90 分钟', '学习卷积运算与特征提取，理解 CNN 在图像任务中的应用。'],
  ['训练技巧', '实践技能', '约 60 分钟', '掌握正则化、优化器、学习率调度等提升性能的方法。'],
  ['实践项目', '综合应用', '约 120 分钟', '通过项目巩固所学知识，完成模型训练与评估。'],
] as const
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer>
        <div class="mb-8 text-sm text-[var(--kg-muted-foreground)]">学习路径 〉 路径推荐</div>
        <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <AppButton icon="back" variant="secondary" size="sm">返回</AppButton>
            <div class="mt-6 flex items-center gap-3">
              <h1 class="text-[28px] font-extrabold">深度学习 入门学习路径</h1>
              <StatusBadge value="推荐" tone="info" />
            </div>
            <p class="mt-3 text-[15px] text-[var(--kg-muted-foreground)]">适合深度学习零基础学习者的系统化学习路径，从基础概念到实践应用，循序渐进掌握核心知识与技能。</p>
          </div>
          <div class="flex gap-4">
            <AppButton icon="play">开始学习</AppButton>
            <AppButton icon="bookmark" variant="secondary">保存路径</AppButton>
          </div>
        </div>

        <section class="section-card mb-8 grid gap-4 p-6 md:grid-cols-4">
          <article v-for="item in stats" :key="item[1]" class="flex items-center gap-4 border-r border-[var(--kg-border)] last:border-r-0">
            <div class="grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-[var(--kg-primary)]"><SolarIcon :name="item[2]" /></div>
            <div>
              <p class="text-2xl font-extrabold">{{ item[0] }}</p>
              <p class="text-sm text-[var(--kg-muted-foreground)]">{{ item[1] }}</p>
            </div>
          </article>
        </section>

        <section class="section-card overflow-x-auto p-8">
          <div class="min-w-[980px]">
            <div class="mb-8 grid grid-cols-8 items-center gap-4">
              <div v-for="(step, index) in steps" :key="step[0]" class="relative flex justify-center">
                <div class="grid h-12 w-12 place-items-center rounded-full text-lg font-extrabold" :class="index < 3 ? 'bg-blue-100 text-[var(--kg-primary)]' : 'bg-emerald-100 text-emerald-600'">{{ index + 1 }}</div>
                <div v-if="index < steps.length - 1" class="absolute left-1/2 top-6 h-0.5 w-full bg-gradient-to-r from-blue-200 to-emerald-200" />
              </div>
            </div>
            <div class="grid grid-cols-8 gap-4">
              <article v-for="step in steps" :key="step[0]" class="rounded-[var(--kg-radius-lg)] border border-[var(--kg-border)] bg-white p-5 shadow-[var(--kg-shadow-card)]">
                <h2 class="text-lg font-extrabold">{{ step[0] }}</h2>
                <StatusBadge class="mt-3" :value="step[1]" :tone="step[1] === '应用方向' || step[1] === '实践技能' || step[1] === '综合应用' ? 'success' : 'info'" />
                <p class="mt-4 text-sm text-[var(--kg-muted-foreground)]">{{ step[2] }}</p>
                <p class="mt-4 text-sm leading-6 text-slate-600">{{ step[3] }}</p>
                <p class="mt-5 text-sm text-[var(--kg-muted-foreground)]">{{ step[0].length + 2 }} 个知识点</p>
              </article>
            </div>
          </div>
        </section>

        <SmoothCard class="mt-8 flex items-center justify-between">
          <div>
            <h2 class="font-extrabold">学习建议</h2>
            <p class="mt-2 text-sm text-[var(--kg-muted-foreground)]">建议按照顺序学习各知识点，完成每个节点的学习和练习后再进行下一步。</p>
          </div>
          <AppButton icon="download" variant="secondary">导出路径</AppButton>
        </SmoothCard>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
