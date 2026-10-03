<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  IconDeviceDesktop,
  IconLogout,
  IconMoon,
  IconSun,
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
const { mode, setMode } = useTheme()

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
    <main class="workspace-page profile-page">
      <PageHeader
        title="个人中心"
        description="管理当前账号的界面偏好、访问范围与会话。"
      />

      <div class="profile-settings-layout">
        <section
          v-smooth-corner
          class="workspace-section profile-account-card"
          aria-label="当前账号"
        >
          <div class="profile-summary-identity">
            <div
              class="profile-summary-avatar rounded-full"
              aria-hidden="true"
            >
              {{ avatarInitial }}
            </div>

            <div class="profile-identity-copy">
              <h2>{{ auth.user?.username || '未登录用户' }}</h2>
              <p>{{ auth.user?.email || '未绑定邮箱' }}</p>
            </div>
          </div>

          <dl class="profile-account-facts">
            <div class="profile-account-fact">
              <dt>角色</dt>
              <dd>
                <StatusBadge
                  :value="roleLabel"
                  tone="muted"
                />
              </dd>
            </div>
            <div class="profile-account-fact">
              <dt>账号状态</dt>
              <dd>
                <StatusBadge
                  :value="statusLabel"
                  :tone="auth.user?.is_active ? 'success' : 'danger'"
                />
              </dd>
            </div>
            <div class="profile-account-fact">
              <dt>加入时间</dt>
              <dd>{{ joinedDate }}</dd>
            </div>
          </dl>

          <section
            class="profile-summary-access"
            aria-labelledby="profile-summary-access-title"
          >
            <h2 id="profile-summary-access-title">
              权限范围
            </h2>
            <p>{{ permissionDescription }}</p>
          </section>
        </section>

        <section
          v-smooth-corner
          class="workspace-section profile-settings-board"
          aria-label="账号偏好与会话设置"
        >
          <section
            class="profile-settings-row profile-appearance-row"
            aria-labelledby="profile-appearance-title"
          >
            <div class="profile-settings-panel-copy">
              <h2 id="profile-appearance-title">
                界面外观
              </h2>
              <p>选择常用主题，或跟随系统偏好</p>
            </div>

            <Tabs
              :model-value="mode"
              class="profile-theme-tabs"
              @update:model-value="(value) => { if (value === 'light' || value === 'dark' || value === 'auto') setMode(value) }"
            >
              <TabsList
                class="profile-theme-list"
                aria-label="界面主题"
              >
                <TabsTrigger value="light">
                  <IconSun
                    class="size-4"
                    aria-hidden="true"
                  />
                  <span>浅色模式</span>
                </TabsTrigger>
                <TabsTrigger value="dark">
                  <IconMoon
                    class="size-4"
                    aria-hidden="true"
                  />
                  <span>深色模式</span>
                </TabsTrigger>
                <TabsTrigger value="auto">
                  <IconDeviceDesktop
                    class="size-4"
                    aria-hidden="true"
                  />
                  <span>跟随系统</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </section>

          <section
            class="profile-settings-row profile-access-section"
            aria-labelledby="profile-access-title"
          >
            <div class="profile-settings-panel-copy">
              <h2 id="profile-access-title">
                访问范围
              </h2>
              <p>{{ permissionDescription }}</p>
            </div>
            <AppActionLink
              v-if="auth.isAdmin"
              to="/users"
              label="进入用户管理"
              icon="next"
              size="lg"
              variant="outline"
            >
              <span>管理系统用户</span>
            </AppActionLink>
          </section>

          <section
            class="profile-settings-row profile-session-exit"
            aria-labelledby="profile-session-title"
          >
            <div class="profile-session-copy">
              <h2 id="profile-session-title">
                当前会话
              </h2>
              <p>退出后将清除本机登录凭证，需要重新登录才能访问系统。</p>
            </div>

            <Button
              variant="outline"
              size="xl"
              @click="logout"
            >
              <IconLogout class="size-4" />
              <span>退出登录</span>
            </Button>
          </section>
        </section>
      </div>
    </main>
  </MotionPage>
</template>
