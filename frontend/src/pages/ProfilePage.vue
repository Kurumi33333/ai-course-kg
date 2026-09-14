<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  IconDeviceDesktop,
  IconLogout,
  IconMoon,
  IconShield,
  IconSun,
  IconUser,
} from '@tabler/icons-vue'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppActionLink from '../components/primitives/AppActionLink.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Button } from '../components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { vSmoothCorner } from '../directives/smoothCorner'
import { useAuthStore } from '../stores/auth.store'
import { useTheme } from '../composables/useTheme'

const auth = useAuthStore()
const router = useRouter()
const { isDark, mode, setMode } = useTheme()

const roleLabel = computed(() => auth.user?.role === 'admin' ? '管理员' : '学习者')
const statusLabel = computed(() => auth.user?.is_active ? '账号正常' : '账号停用')
const joinedDate = computed(() => {
  if (!auth.user?.created_at) return '暂无记录'
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(auth.user.created_at))
})
const permissionDescription = computed(() =>
  auth.isAdmin
    ? '可管理课程、正式知识图谱、抽取审核与系统用户。'
    : '可查看课程、搜索知识点并使用学习路径。'
)
const avatarInitial = computed(() => {
  const name = auth.user?.username || 'U'
  return name.charAt(0).toUpperCase()
})

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <MotionPage>
    <main class="workspace-page">
      <!-- Page Header -->
      <PageHeader
        eyebrow="账户与权限"
        title="个人中心"
        description="查看当前登录账号、系统权限和会话状态。"
      >
        <template #actions>
          <StatusBadge
            :value="statusLabel"
            :tone="auth.user?.is_active ? 'success' : 'danger'"
          />
        </template>
      </PageHeader>

      <!-- 2-Column Workspace Grid -->
      <div class="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <!-- Left Column: User Profile Hero Card (4 or 5 cols) -->
        <aside
          v-smooth-corner
          class="workspace-section lg:col-span-4 xl:col-span-4 flex flex-col items-center text-center space-y-4"
        >
          <!-- Large Squircle Avatar Box -->
          <div class="flex size-20 items-center justify-center rounded-[var(--kg-apple-radius-large)] bg-muted text-foreground text-2xl font-bold font-mono shadow-md border border-white/20">
            {{ avatarInitial }}
          </div>

          <!-- Identity Info -->
          <div class="space-y-1 w-full min-w-0">
            <div class="inline-flex items-center rounded-full border border-border/70 bg-muted/60 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground mb-1">
              {{ roleLabel }}
            </div>
            <h2 class="text-xl font-bold tracking-tight text-foreground truncate">
              {{ auth.user?.username || '未登录用户' }}
            </h2>
            <p class="text-xs text-muted-foreground truncate">
              {{ auth.user?.email || '未绑定邮箱' }}
            </p>
          </div>

          <!-- Status Indicator Ribbon -->
          <div class="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 py-2 px-3 rounded-[var(--kg-apple-radius-surface)] bg-emerald-500/10 border border-emerald-500/20 w-full">
            <IconCheck class="size-3.5" />
            <span>{{ statusLabel }}</span>
          </div>

          <!-- Permission Scope Note -->
          <p class="text-xs text-muted-foreground leading-relaxed pt-2 border-t border-border/50 w-full text-left">
            {{ permissionDescription }}
          </p>
        </aside>

        <!-- Right Column: Account Details, Roles, and Session (7 or 8 cols) -->
        <div class="lg:col-span-8 xl:col-span-8 space-y-5">
          <!-- Section 1: Account Information -->
          <section
            v-smooth-corner
            class="workspace-section space-y-4"
          >
            <div class="flex items-center justify-between border-b border-border/50 pb-3">
              <div class="space-y-0.5">
                <h2 class="text-base font-bold tracking-tight text-foreground">
                  账号信息
                </h2>
                <p class="text-xs text-muted-foreground">
                  系统基础用户信息与绑定信息
                </p>
              </div>
              <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/40 text-muted-foreground">
                <IconUser class="size-4.5" />
              </div>
            </div>

            <dl class="divide-y divide-border/50 text-xs">
              <div class="flex items-center justify-between py-3">
                <dt class="text-muted-foreground font-medium">
                  用户名
                </dt>
                <dd class="font-semibold text-foreground">
                  {{ auth.user?.username || '—' }}
                </dd>
              </div>
              <div class="flex items-center justify-between py-3">
                <dt class="text-muted-foreground font-medium">
                  邮箱地址
                </dt>
                <dd class="font-semibold text-foreground font-mono">
                  {{ auth.user?.email || '—' }}
                </dd>
              </div>
              <div class="flex items-center justify-between py-3">
                <dt class="text-muted-foreground font-medium">
                  系统角色
                </dt>
                <dd class="font-semibold text-foreground">
                  {{ roleLabel }}
                </dd>
              </div>
              <div class="flex items-center justify-between py-3">
                <dt class="text-muted-foreground font-medium">
                  加入时间
                </dt>
                <dd class="font-semibold text-foreground">
                  {{ joinedDate }}
                </dd>
              </div>
            </dl>
          </section>

          <!-- Section 2: Appearance & Theme Mode -->
          <section
            v-smooth-corner
            class="workspace-section space-y-4"
          >
            <div class="flex items-center justify-between border-b border-border/50 pb-3">
              <div class="space-y-0.5">
                <h2 class="text-base font-bold tracking-tight text-foreground">
                  界面外观
                </h2>
                <p class="text-xs text-muted-foreground">
                  自定义界面深浅色主题模式与系统同步偏好
                </p>
              </div>
              <div class="flex size-8 items-center justify-center rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/40 text-muted-foreground">
                <IconSun
                  v-if="!isDark"
                  class="size-4.5"
                />
                <IconMoon
                  v-else
                  class="size-4.5"
                />
              </div>
            </div>

            <!-- Segmented Theme Options Grid -->
            <Tabs
              :model-value="mode"
              @update:model-value="(value) => { if (value === 'light' || value === 'dark' || value === 'auto') setMode(value) }"
            >
              <TabsList aria-label="界面主题">
                <TabsTrigger value="light">
                  <IconSun />浅色模式
                </TabsTrigger>
                <TabsTrigger value="dark">
                  <IconMoon />深色模式
                </TabsTrigger>
                <TabsTrigger value="auto">
                  <IconDeviceDesktop />跟随系统
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </section>

          <!-- Section 3: Permission & Access Scope -->
          <section
            v-smooth-corner
            class="workspace-section space-y-3.5"
          >
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="flex size-9 items-center justify-center rounded-[var(--kg-apple-radius-control)] border border-border/60 bg-muted/40 text-foreground">
                  <IconShield class="size-4.5" />
                </div>
                <div>
                  <h2 class="text-sm font-bold text-foreground">
                    {{ roleLabel }}访问范围
                  </h2>
                  <p class="text-xs text-muted-foreground">
                    {{ permissionDescription }}
                  </p>
                </div>
              </div>

              <AppActionLink
                v-if="auth.isAdmin"
                to="/users"
                label="进入用户管理"
                icon="next"
                size="sm"
                variant="outline"
              >
                <span>管理系统用户</span>
              </AppActionLink>
            </div>
          </section>

          <!-- Section 4: Session & Logout -->
          <footer
            v-smooth-corner
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[var(--kg-apple-radius-surface)] border border-border/80 bg-card p-4 shadow-xs"
          >
            <div class="space-y-0.5">
              <h2 class="text-sm font-bold text-foreground">
                退出当前设备
              </h2>
              <p class="text-xs text-muted-foreground">
                退出后将清除本机登录凭证，需要重新登录才能访问系统。
              </p>
            </div>

            <Button
              variant="outline"
              size="default"
              @click="logout"
            >
              <IconLogout class="size-4" />
              <span>退出登录</span>
            </Button>
          </footer>
        </div>
      </div>
    </main>
  </MotionPage>
</template>
