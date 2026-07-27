<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { userApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import AppSheet from '../components/primitives/AppSheet.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { uiConfig } from '../design/tokens'
import { useAuthStore } from '../stores/auth.store'
import type { User } from '../types'

const auth = useAuthStore()
const users = ref<User[]>([])
const loading = ref(true)
const busy = ref<number | null>(null)
const error = ref('')
const page = ref(1)
const total = ref(0)
const filterQuery = ref('')
const filterRole = ref('all')
const pendingUser = ref<User | null>(null)
const pageSize = uiConfig.defaultPageSize

const filteredUsers = computed(() => {
  const keyword = filterQuery.value.trim().toLowerCase()
  return users.value.filter((user) => {
    const matchesKeyword = !keyword
      || user.username.toLowerCase().includes(keyword)
      || user.email.toLowerCase().includes(keyword)
    const matchesRole = filterRole.value === 'all' || user.role === filterRole.value
    return matchesKeyword && matchesRole
  })
})
const adminCount = computed(() => users.value.filter((user) => user.role === 'admin').length)
const activeCount = computed(() => users.value.filter((user) => user.is_active).length)
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const nextRole = computed(() => pendingUser.value?.role === 'admin' ? 'user' : 'admin')
const nextRoleLabel = computed(() => nextRole.value === 'admin' ? '管理员' : '学习者')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const response = await userApi.list(page.value, pageSize)
    users.value = response.items
    total.value = response.total
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}

function requestRoleChange(user: User) {
  if (user.id === auth.user?.id) return
  pendingUser.value = user
}

async function confirmRoleChange() {
  const user = pendingUser.value
  if (!user || user.id === auth.user?.id) return
  busy.value = user.id
  error.value = ''
  try {
    await userApi.role(user.id, nextRole.value)
    pendingUser.value = null
    await load()
  } catch (err) {
    error.value = errorText(err)
  } finally {
    busy.value = null
  }
}

async function changePage(nextPage: number) {
  if (nextPage < 1 || nextPage > pageCount.value || nextPage === page.value) return
  page.value = nextPage
  await load()
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value))
}

function initials(username: string) {
  return username.slice(0, 2).toUpperCase()
}

onMounted(load)
</script>

<template>
  <AppLayout>
    <MotionPage>
      <PageContainer class="users-page-container">
        <header class="users-page-hero">
          <div class="users-page-heading">
            <span class="users-eyebrow"><AppIcon
              name="userCheck"
              :size="15"
            />系统治理</span>
            <h1>用户管理</h1>
            <p>查看系统账号状态，并谨慎分配学习者与管理员权限。</p>
          </div>
          <StatusBadge
            value="仅管理员可访问"
            tone="info"
          />
        </header>

        <section
          class="users-summary-strip"
          aria-label="用户概览"
        >
          <div><AppIcon name="users" /><span><strong>{{ total }}</strong><small>系统用户</small></span></div>
          <div><AppIcon name="userCheck" /><span><strong>{{ adminCount }}</strong><small>本页管理员</small></span></div>
          <div><AppIcon name="check" /><span><strong>{{ activeCount }}</strong><small>本页启用账号</small></span></div>
        </section>

        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
        />
        <LoadingState
          v-if="loading"
          label="加载系统用户"
        />
        <section
          v-else
          class="users-workspace"
        >
          <div class="users-command-bar">
            <div>
              <span class="section-eyebrow">账号目录</span>
              <h2>系统用户</h2>
            </div>
            <label class="users-search-field">
              <AppIcon
                name="search"
                :size="17"
              />
              <input
                v-model="filterQuery"
                aria-label="搜索用户"
                placeholder="搜索用户名或邮箱"
              >
            </label>
            <label class="users-role-filter">
              <span>角色</span>
              <select
                v-model="filterRole"
                aria-label="筛选用户角色"
              >
                <option value="all">全部</option>
                <option value="user">学习者</option>
                <option value="admin">管理员</option>
              </select>
              <AppIcon
                name="chevronDown"
                :size="14"
              />
            </label>
          </div>

          <div
            class="users-list-head"
            aria-hidden="true"
          >
            <span>用户</span><span>加入时间</span><span>状态</span><span>权限</span><span>操作</span>
          </div>
          <div class="users-list">
            <article
              v-for="user in filteredUsers"
              :key="user.id"
              class="users-row"
            >
              <span
                class="users-avatar"
                aria-hidden="true"
              >{{ initials(user.username) }}</span>
              <div class="users-identity">
                <div>
                  <strong>{{ user.username }}</strong><StatusBadge
                    v-if="user.id === auth.user?.id"
                    value="当前账号"
                    tone="info"
                  />
                </div>
                <small>{{ user.email }}</small>
              </div>
              <time :datetime="user.created_at">{{ formatDate(user.created_at) }}</time>
              <StatusBadge
                :value="user.is_active ? '启用' : '停用'"
                :tone="user.is_active ? 'success' : 'danger'"
              />
              <StatusBadge
                :value="user.role === 'admin' ? '管理员' : '学习者'"
                :tone="user.role === 'admin' ? 'info' : 'muted'"
              />
              <AppButton
                icon="refresh"
                size="sm"
                variant="secondary"
                :disabled="user.id === auth.user?.id"
                :loading="busy === user.id"
                @click="requestRoleChange(user)"
              >
                {{ user.id === auth.user?.id ? '当前账号' : '变更角色' }}
              </AppButton>
            </article>
            <p
              v-if="!filteredUsers.length"
              class="users-filter-empty"
            >
              当前筛选条件下没有用户。
            </p>
          </div>

          <footer class="users-pagination">
            <span>第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 个账号</span>
            <div>
              <AppButton
                icon="back"
                size="sm"
                variant="secondary"
                :disabled="page <= 1"
                @click="changePage(page - 1)"
              >
                上一页
              </AppButton>
              <AppButton
                icon="next"
                size="sm"
                variant="secondary"
                :disabled="page >= pageCount"
                @click="changePage(page + 1)"
              >
                下一页
              </AppButton>
            </div>
          </footer>
        </section>

        <AppSheet
          :open="Boolean(pendingUser)"
          title="确认角色变更"
          :description="pendingUser ? `将 ${pendingUser.username} 调整为${nextRoleLabel}` : undefined"
          @close="pendingUser = null"
        >
          <div class="users-role-confirm">
            <span><AppIcon
              name="userCheck"
              :size="24"
            /></span>
            <h3>权限将在确认后立即生效</h3>
            <p>管理员可以管理课程、知识图谱、抽取审核和系统用户。请确认该账号确实需要相应权限。</p>
            <dl v-if="pendingUser">
              <div><dt>用户</dt><dd>{{ pendingUser.username }}</dd></div>
              <div><dt>当前角色</dt><dd>{{ pendingUser.role === 'admin' ? '管理员' : '学习者' }}</dd></div>
              <div><dt>变更为</dt><dd>{{ nextRoleLabel }}</dd></div>
            </dl>
            <div class="users-role-confirm-actions">
              <AppButton
                variant="secondary"
                @click="pendingUser = null"
              >
                取消
              </AppButton>
              <AppButton
                icon="check"
                :loading="busy === pendingUser?.id"
                @click="confirmRoleChange"
              >
                确认变更
              </AppButton>
            </div>
          </div>
        </AppSheet>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
