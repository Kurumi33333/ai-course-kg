<script setup lang="ts">
import { ref } from 'vue'
import PageContainer from '../components/layout/PageContainer.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppFormField from '../components/primitives/AppFormField.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import EmptyState from '../components/primitives/EmptyState.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Checkbox } from '../components/ui/checkbox'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { LiquidButton } from '../components/ui/liquid-button'
import { vSmoothCorner } from '../directives/smoothCorner'
import MotionPage from '../components/motion/MotionPage.vue'
import { PRODUCT_BRAND } from '../lib/brand'

const activeTab = ref('tab-1')
const inputValue = ref('')
const errorValue = ref('人工智能导论')
const sheetOpen = ref(false)
const alertVisible = ref(true)

const buttonVariants = [
  { label: '主按钮', value: 'primary' },
  { label: '次按钮', value: 'secondary' },
  { label: '描边', value: 'primary-outline' },
  { label: '危险', value: 'danger-outline' },
] as const
const buttonStates = [
  { key: 'default', label: '默认' },
  { key: 'hover', label: '悬停' },
  { key: 'pressed', label: '按下' },
  { key: 'focus', label: '焦点' },
  { key: 'loading', label: '加载中' },
  { key: 'disabled', label: '禁用' },
  { key: 'error', label: '错误' },
  { key: 'selected', label: '选中' },
] as const
</script>

<template>
  <MotionPage>
    <PageContainer class="component-states-page">
      <header class="component-states-hero">
        <div>
          <span class="dashboard-eyebrow"><AppIcon
            name="settings"
            :size="15"
          /> 设计系统</span>
          <h1>组件与交互状态</h1>
          <p>开发 / 设计 QA 页面：用于 {{ PRODUCT_BRAND.name }} 的组件与反馈规范。</p>
        </div>
        <span class="component-states-hint"><AppIcon
          name="help"
          :size="15"
        /> 使用 Tab 切换焦点，Enter / Space 激活</span>
      </header>

      <div class="component-states-grid">
        <section
          v-smooth-corner
          class="component-state-panel"
        >
          <h2>1. 按钮 Buttons</h2>
          <div class="component-state-button-matrix">
            <span class="component-state-matrix-label">状态</span>
            <span
              v-for="variant in buttonVariants"
              :key="variant.value"
            >{{ variant.label }}</span>
            <template
              v-for="state in buttonStates"
              :key="state.key"
            >
              <span class="component-state-matrix-label">{{ state.label }}</span>
              <AppButton
                v-for="variant in buttonVariants"
                :key="`${state.key}-${variant.value}`"
                :variant="variant.value"
                :pressed="state.key === 'pressed' || state.key === 'selected' ? true : undefined"
                :loading="state.key === 'loading' && variant.value === 'primary'"
                :disabled="state.key === 'disabled'"
                :class="`component-button-state-${state.key}`"
              >
                {{ state.key === 'loading' && variant.value === 'primary' ? '加载中' : state.label }}
              </AppButton>
            </template>
          </div>
          <small class="component-state-note">默认、悬停、按下、焦点、加载、禁用、错误和选中状态共用同一套 AppButton 语义。</small>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel"
        >
          <h2>1.1 液态玻璃按钮 Liquid Glass Buttons</h2>
          <p class="component-state-note mb-3">
            iOS 26 质感液态玻璃胶囊按钮：基于 @wxperia/liquid-glass-vue，保留 shadcn-vue 语义与尺寸体系，支持边缘折射、物理液态响应、无障碍与主题自适应。
          </p>
          <div class="flex flex-wrap items-center gap-4 p-5 rounded-2xl bg-muted/30 border border-border/50">
            <!-- 默认胶囊 -->
            <LiquidButton>
              液态胶囊按钮
            </LiquidButton>

            <!-- 官方 Logout 灵感按钮 -->
            <LiquidButton>
              <AppIcon
                name="logout"
                :size="16"
              />
              <span>退出登录</span>
            </LiquidButton>

            <!-- 探索/AI 重点按钮 -->
            <LiquidButton size="lg">
              <AppIcon
                name="sparkles"
                :size="18"
              />
              <span>AI 深度探索</span>
            </LiquidButton>

            <!-- 图标正圆按钮 -->
            <LiquidButton
              size="icon"
              :corner-radius="999"
            >
              <AppIcon
                name="refresh"
                :size="16"
              />
            </LiquidButton>

            <!-- 小尺寸按钮 -->
            <LiquidButton size="sm">
              小尺寸 SM
            </LiquidButton>

            <!-- 禁用状态 -->
            <LiquidButton disabled>
              禁用状态
            </LiquidButton>
          </div>
          <small class="component-state-note mt-3">鼠标移入与拖动时触发边缘折射与物理形变拉伸，点击触发 Apple 物理回弹触感。</small>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel"
        >
          <h2>2. 标签页 Tabs</h2>
          <div class="component-state-tab-matrix">
            <span class="component-state-matrix-label">默认</span>
            <Tabs
              v-model="activeTab"
              class="component-state-tabs"
            >
              <TabsList
                aria-label="标签页默认状态"
              >
                <TabsTrigger
                  value="tab-1"
                >
                  标签一
                </TabsTrigger>
                <TabsTrigger
                  value="tab-2"
                >
                  标签二
                </TabsTrigger>
                <TabsTrigger
                  value="tab-3"
                >
                  标签三
                </TabsTrigger>
                <TabsTrigger
                  value="tab-4"
                >
                  标签四
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <span class="component-state-matrix-label">按下 / 焦点</span>
            <Tabs
              model-value="tab-1"
              class="component-state-tabs"
            >
              <TabsList
                aria-label="标签页按下和焦点状态"
              >
                <TabsTrigger
                  value="tab-1"
                >
                  标签一
                </TabsTrigger>
                <TabsTrigger
                  value="tab-2"
                >
                  标签二
                </TabsTrigger>
                <TabsTrigger
                  value="tab-3"
                >
                  标签三
                </TabsTrigger>
                <TabsTrigger
                  value="tab-4"
                >
                  标签四
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <span class="component-state-matrix-label">禁用</span>
            <Tabs
              model-value=""
              class="component-state-tabs component-state-tabs-disabled"
            >
              <TabsList
                aria-label="标签页禁用状态"
              >
                <TabsTrigger
                  value="tab-1"
                  
                  disabled
                >
                  标签一
                </TabsTrigger>
                <TabsTrigger
                  value="tab-2"
                  
                  disabled
                >
                  标签二
                </TabsTrigger>
                <TabsTrigger
                  value="tab-3"
                  
                  disabled
                >
                  标签三
                </TabsTrigger>
                <TabsTrigger
                  value="tab-4"
                  
                  disabled
                >
                  标签四
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <small class="component-state-note">当前状态：{{ activeTab }}；Tab 可切换，Enter / Space 激活。</small>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel"
        >
          <h2>3. 状态标签 Badges</h2>
          <div class="component-state-badges">
            <StatusBadge
              value="成功"
              tone="success"
            />
            <StatusBadge
              value="警告"
              tone="warning"
            />
            <StatusBadge
              value="危险"
              tone="danger"
            />
            <StatusBadge
              value="信息"
              tone="info"
            />
            <StatusBadge
              value="中性"
              tone="muted"
            />
          </div>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel"
        >
          <h2>4. 输入框 Inputs</h2>
          <div class="component-state-form-grid">
            <AppFormField
              id="component-default-input"
              v-model="inputValue"
              label="默认状态"
              placeholder="请输入课程名称"
              help-text="默认占位提示"
            />
            <AppFormField
              id="component-focus-input"
              v-model="errorValue"
              label="错误状态"
              error="课程名称已存在"
            />
            <AppFormField
              id="component-disabled-input"
              model-value="不可编辑"
              label="禁用状态"
              disabled
            />
            <AppFormField
              id="component-required-input"
              label="必填状态"
              required
              placeholder="请输入必填内容"
            />
          </div>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel"
        >
          <h2>5. 提示信息 Alerts</h2>
          <div class="component-state-alerts">
            <div class="component-alert success">
              <AppIcon
                name="check"
                :size="17"
              />操作成功提示，描述正向结果。
            </div>
            <ErrorState message="操作失败提示，描述错误原因。" />
            <div class="component-alert warning">
              <AppIcon
                name="alert"
                :size="17"
              />警告提示，描述需要注意的事项。
            </div>
            <div class="component-alert info">
              <AppIcon
                name="info"
                :size="17"
              />信息提示，提供补充说明或指引。
            </div>
          </div>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel component-state-empty-panel"
        >
          <h2>6. 空状态 Empty States</h2>
          <div class="component-state-empty-grid">
            <EmptyState
              icon="search"
              title="空搜索"
              description="未找到相关结果"
            >
              <AppButton size="sm">
                重新搜索
              </AppButton>
            </EmptyState>
            <EmptyState
              icon="relation"
              title="无图谱"
              description="当前课程暂无知识图谱"
            >
              <AppButton size="sm">
                创建图谱
              </AppButton>
            </EmptyState>
            <EmptyState
              icon="course"
              title="无课程"
              description="暂无可用课程"
            >
              <AppButton size="sm">
                创建课程
              </AppButton>
            </EmptyState>
          </div>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel component-state-sheet-panel"
        >
          <h2>7. 弹窗 / 抽屉 Sheet / Dialog</h2>
          <div class="component-state-dialog-preview">
            <AppFormField
              id="component-sheet-name"
              label="知识点名称"
              placeholder="请输入知识点名称"
              required
            />
            <AppFormField
              id="component-sheet-course"
              label="所属课程"
              control="select"
              :options="['请选择课程', '当前课程']"
            />
            <AppButton
              icon="save"
              @click="sheetOpen = true"
            >
              打开 Sheet
            </AppButton>
          </div>
        </section>

        <section
          v-smooth-corner
          class="component-state-panel component-state-list-panel"
        >
          <h2>8. 列表状态 List States</h2>
          <div class="component-state-list">
            <label
              v-for="item in ['机器学习', '神经网络', '深度学习', '卷积神经网络（CNN）']"
              :key="item"
              class="component-state-list-row"
            >
              <Checkbox
                :id="`component-state-${item}`"
                :model-value="item === '深度学习'"
                :aria-label="`选择${item}`"
              />
              <span>{{ item }}</span>
              <StatusBadge
                value="概念"
                tone="muted"
              />
              <span>95%</span>
              <AppIcon
                name="more"
                :size="17"
              />
            </label>
          </div>
        </section>
      </div>
    </PageContainer>
    <Sheet
      :open="sheetOpen"
      @update:open="sheetOpen = $event"
    >
      <SheetContent
        side="right"
        class="app-sheet-panel w-full sm:max-w-[var(--kg-sheet-width)]"
      >
        <SheetHeader class="app-sheet-header">
          <SheetTitle>创建知识点</SheetTitle>
          <SheetDescription>填写必要字段后保存。按 Esc 或点击遮罩关闭。</SheetDescription>
        </SheetHeader>
        <div class="app-sheet-content">
          <p class="component-state-sheet-guide">
            这是共享 Sheet 的窄屏编辑示例。标题、关闭按钮和保存动作始终保持在可见操作路径内。
          </p>
          <div class="component-state-dialog-form">
            <AppFormField
              id="component-dialog-name"
              label="知识点名称"
              required
            />
            <AppButton @click="sheetOpen = false">
              保存并关闭
            </AppButton>
          </div>
        </div>
      </SheetContent>
    </Sheet>
    <div
      v-if="alertVisible"
      class="sr-only"
      aria-live="polite"
    >
      提示已显示
    </div>
  </MotionPage>
</template>
