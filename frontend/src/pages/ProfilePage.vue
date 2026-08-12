<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppAvatar from '../components/primitives/AppAvatar.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { vSmoothCorner } from '../directives/smoothCorner'
import { useAuthStore } from '../stores/auth.store'

const auth = useAuthStore()
const router = useRouter()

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

function logout() {
  auth.logout()
  router.push('/login')
}
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="profile-page-container">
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

        <section
          v-smooth-corner
          class="profile-account-panel"
        >
          <aside class="profile-account-identity">
            <AppAvatar :name="auth.user?.username || '未登录用户'" />
            <div>
              <span class="profile-role-label">{{ roleLabel }}</span>
              <h2>{{ auth.user?.username || '未登录用户' }}</h2>
              <p>{{ auth.user?.email || '未绑定邮箱' }}</p>
            </div>
            <span class="profile-account-status"><i />{{ statusLabel }}</span>
            <p class="profile-account-summary">
              {{ permissionDescription }}
            </p>
          </aside>

          <div class="profile-settings-stack">
            <section class="profile-settings-section">
              <div class="profile-panel-header">
                <div><h2>账号信息</h2></div>
                <AppIcon
                  name="userCheck"
                  :size="21"
                />
              </div>
              <dl class="profile-detail-list">
                <div><dt>用户名</dt><dd>{{ auth.user?.username || '—' }}</dd></div>
                <div><dt>邮箱地址</dt><dd>{{ auth.user?.email || '—' }}</dd></div>
                <div><dt>系统角色</dt><dd>{{ roleLabel }}</dd></div>
                <div><dt>加入时间</dt><dd>{{ joinedDate }}</dd></div>
              </dl>
            </section>

            <section class="profile-settings-section profile-permission-panel">
              <div class="profile-permission-icon">
                <AppIcon
                  name="userCheck"
                  :size="23"
                />
              </div>
              <div>
                <h2>{{ roleLabel }}访问范围</h2>
                <p>{{ permissionDescription }}</p>
              </div>
              <AppCardLink
                v-if="auth.isAdmin"
                class="profile-admin-link"
                to="/users"
                label="进入用户管理"
              >
                <span>管理系统用户 <AppIcon
                  name="next"
                  :size="15"
                /></span>
              </AppCardLink>
            </section>

            <footer class="profile-session-panel">
              <div>
                <h2>退出当前设备</h2>
                <p>退出后将清除本机登录凭证，需要重新登录才能访问系统。</p>
              </div>
              <AppButton
                icon="logout"
                variant="danger-outline"
                @click="logout"
              >
                退出登录
              </AppButton>
            </footer>
          </div>
        </section>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
