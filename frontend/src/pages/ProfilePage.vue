<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppCardLink from '../components/primitives/AppCardLink.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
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
        <header class="profile-page-hero">
          <div class="profile-page-heading">
            <span class="profile-eyebrow"><AppIcon name="users" :size="15" />账户与权限</span>
            <h1>个人中心</h1>
            <p>查看当前登录账号、系统权限和会话状态。</p>
          </div>
          <StatusBadge :value="statusLabel" :tone="auth.user?.is_active ? 'success' : 'danger'" />
        </header>

        <div class="profile-workspace">
          <section class="profile-identity-card">
            <img src="/images/student-avatar.jpg" alt="用户头像" />
            <span class="profile-role-label">{{ roleLabel }}</span>
            <h2>{{ auth.user?.username || '未登录用户' }}</h2>
            <p>{{ auth.user?.email || '未绑定邮箱' }}</p>
            <div class="profile-identity-status">
              <span><i />当前会话已验证</span>
              <small>账号 ID {{ auth.user?.id ?? '—' }}</small>
            </div>
          </section>

          <div class="profile-detail-stack">
            <section class="profile-detail-panel">
              <div class="profile-panel-header">
                <div><span class="section-eyebrow">基本资料</span><h2>账号信息</h2></div>
                <AppIcon name="userCheck" :size="21" />
              </div>
              <dl class="profile-detail-list">
                <div><dt>用户名</dt><dd>{{ auth.user?.username || '—' }}</dd></div>
                <div><dt>邮箱地址</dt><dd>{{ auth.user?.email || '—' }}</dd></div>
                <div><dt>系统角色</dt><dd>{{ roleLabel }}</dd></div>
                <div><dt>加入时间</dt><dd>{{ joinedDate }}</dd></div>
              </dl>
            </section>

            <section class="profile-permission-panel">
              <div class="profile-permission-icon"><AppIcon name="userCheck" :size="23" /></div>
              <div>
                <span class="section-eyebrow">访问权限</span>
                <h2>{{ roleLabel }}权限</h2>
                <p>{{ permissionDescription }}</p>
              </div>
              <AppCardLink v-if="auth.isAdmin" class="profile-admin-link" to="/users" label="进入用户管理">
                <span>管理系统用户 <AppIcon name="next" :size="15" /></span>
              </AppCardLink>
            </section>

            <section class="profile-session-panel">
              <div>
                <span class="section-eyebrow">登录会话</span>
                <h2>会话与安全</h2>
                <p>退出后将清除本机登录凭证，需要重新登录才能访问系统。</p>
              </div>
              <AppButton icon="logout" variant="secondary" @click="logout">退出登录</AppButton>
            </section>
          </div>
        </div>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
