<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { userApi } from '../api'
import { errorText } from '../api/client'
import AppLayout from '../components/layout/AppLayout.vue'
import PageContainer from '../components/layout/PageContainer.vue'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import UserList from '../components/users/UserList.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppIcon from '../components/primitives/AppIcon.vue'
import InlineMetrics from '../components/app/InlineMetrics.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet'
import { Card, CardContent, CardFooter, CardHeader } from '../components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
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
const pendingAction = ref<'role' | 'status'>('role')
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
const nextStatusLabel = computed(() => pendingUser.value?.is_active ? '停用' : '启用')
const confirmationTitle = computed(() => pendingAction.value === 'role' ? '确认角色变更' : '确认账号状态变更')
const confirmationDescription = computed(() => {
  if (!pendingUser.value) return undefined
  return pendingAction.value === 'role'
    ? `将 ${pendingUser.value.username} 调整为${nextRoleLabel.value}`
    : `将 ${pendingUser.value.username} 账号${nextStatusLabel.value}`
})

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
  pendingAction.value = 'role'
  pendingUser.value = user
}

function requestStatusChange(user: User) {
  if (user.id === auth.user?.id) return
  pendingAction.value = 'status'
  pendingUser.value = user
}

async function confirmPendingAction() {
  const user = pendingUser.value
  if (!user || user.id === auth.user?.id) return
  busy.value = user.id
  error.value = ''
  try {
    if (pendingAction.value === 'role') await userApi.role(user.id, nextRole.value)
    else await userApi.status(user.id, !user.is_active)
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
        <PageHeader
          eyebrow="系统治理"
          title="用户管理"
          description="查看系统账号状态，并谨慎分配学习者与管理员权限。"
        >
          <template #actions>
            <StatusBadge
              value="仅管理员可访问"
              tone="info"
            />
          </template>
        </PageHeader>

        <ErrorState
          v-if="error"
          class="mb-4"
          :message="error"
        />
        <LoadingState
          v-if="loading"
          label="加载系统用户"
        />
        <Card
          v-else
          class="users-workspace gap-0 py-0"
        >
          <CardHeader class="users-command-bar">
            <div>
              <h2>系统用户</h2>
              <p>筛选账号并调整其角色或使用状态。</p>
            </div>
            <InlineMetrics
              :items="[
                { icon: 'users', label: '全部账号', value: total },
                { icon: 'userCheck', label: '本页管理员', value: adminCount },
                { icon: 'check', label: '本页启用', value: activeCount },
              ]"
              label="用户概览"
            />
            <InputGroup class="users-search-field">
              <InputGroupAddon>
                <AppIcon
                  name="search"
                  :size="17"
                />
              </InputGroupAddon>
              <InputGroupInput
                v-model="filterQuery"
                aria-label="搜索用户"
                placeholder="搜索用户名或邮箱"
              />
            </InputGroup>
            <div class="users-role-filter">
              <span>角色</span>
              <Select
                :model-value="filterRole"
                @update:model-value="filterRole = String($event)"
              >
                <SelectTrigger
                  aria-label="筛选用户角色"
                  class="users-role-select"
                >
                  <SelectValue placeholder="全部" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">
                      全部
                    </SelectItem>
                    <SelectItem value="user">
                      学习者
                    </SelectItem>
                    <SelectItem value="admin">
                      管理员
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>

          <CardContent class="users-table-scroll p-0">
            <Table class="users-table">
              <TableHeader>
                <TableRow>
                  <TableHead>
                    用户
                  </TableHead>
                  <TableHead>
                    加入时间
                  </TableHead>
                  <TableHead>
                    状态
                  </TableHead>
                  <TableHead>
                    权限
                  </TableHead>
                  <TableHead class="text-right">
                    操作
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="user in filteredUsers"
                  :key="user.id"
                  class="users-row"
                >
                  <TableCell>
                    <div class="users-user-cell">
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
                    </div>
                  </TableCell>
                  <TableCell>
                    <time :datetime="user.created_at">{{ formatDate(user.created_at) }}</time>
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      :value="user.is_active ? '启用' : '停用'"
                      :tone="user.is_active ? 'success' : 'danger'"
                    />
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      :value="user.role === 'admin' ? '管理员' : '学习者'"
                      :tone="user.role === 'admin' ? 'info' : 'muted'"
                    />
                  </TableCell>
                  <TableCell class="text-right">
                    <div class="users-row-actions">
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
                      <AppButton
                        :icon="user.is_active ? 'close' : 'check'"
                        size="sm"
                        :variant="user.is_active ? 'danger-outline' : 'success-outline'"
                        :disabled="user.id === auth.user?.id"
                        :loading="busy === user.id"
                        @click="requestStatusChange(user)"
                      >
                        {{ user.id === auth.user?.id ? '不可操作' : user.is_active ? '停用' : '启用' }}
                      </AppButton>
                    </div>
                  </TableCell>
                </TableRow>
                <TableRow v-if="!filteredUsers.length">
                  <TableCell
                    colspan="5"
                    class="users-filter-empty"
                  >
                    当前筛选条件下没有用户。
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <UserList
              :users="filteredUsers"
              :current-user-id="auth.user?.id"
              :busy="busy"
              @role="requestRoleChange"
              @status="requestStatusChange"
            />
          </CardContent>

          <CardFooter class="users-pagination">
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
          </CardFooter>
        </Card>

        <Sheet
          :open="Boolean(pendingUser)"
          @update:open="pendingUser = $event ? pendingUser : null"
        >
          <SheetContent
            side="right"
            class="app-sheet-panel w-full sm:max-w-[var(--kg-sheet-width)]"
          >
            <SheetHeader class="app-sheet-header">
              <SheetTitle>{{ confirmationTitle }}</SheetTitle>
              <SheetDescription>{{ confirmationDescription }}</SheetDescription>
            </SheetHeader>
            <div class="app-sheet-content">
              <div class="users-role-confirm">
                <span><AppIcon
                  :name="pendingAction === 'role' ? 'userCheck' : pendingUser?.is_active ? 'close' : 'check'"
                  :size="24"
                /></span>
                <h3>{{ pendingAction === 'role' ? '权限将在确认后立即生效' : '账号状态将在确认后立即生效' }}</h3>
                <p>{{ pendingAction === 'role' ? '管理员可以管理课程、知识图谱、抽取审核和系统用户。请确认该账号确实需要相应权限。' : '停用后该账号将无法继续使用当前登录凭证；如需恢复，可在这里重新启用。' }}</p>
                <dl v-if="pendingUser">
                  <div><dt>用户</dt><dd>{{ pendingUser.username }}</dd></div>
                  <template v-if="pendingAction === 'role'">
                    <div><dt>当前角色</dt><dd>{{ pendingUser.role === 'admin' ? '管理员' : '学习者' }}</dd></div>
                    <div><dt>变更为</dt><dd>{{ nextRoleLabel }}</dd></div>
                  </template>
                  <template v-else>
                    <div><dt>当前状态</dt><dd>{{ pendingUser.is_active ? '启用' : '停用' }}</dd></div>
                    <div><dt>变更为</dt><dd>{{ nextStatusLabel }}</dd></div>
                  </template>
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
                    @click="confirmPendingAction"
                  >
                    确认{{ pendingAction === 'role' ? '变更' : nextStatusLabel }}
                  </AppButton>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </PageContainer>
    </MotionPage>
  </AppLayout>
</template>
