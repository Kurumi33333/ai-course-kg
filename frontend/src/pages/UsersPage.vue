<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  IconArrowLeft,
  IconArrowRight,
  IconBan,
  IconCheck,
  IconSearch,
  IconShield,
  IconShieldCheck,
  IconUserCheck,
  IconUsers,
} from '@tabler/icons-vue'
import { userApi } from '../api'
import { errorText } from '../api/client'
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import StatusBadge from '../components/primitives/StatusBadge.vue'
import { Button } from '../components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { withMinDelay } from '../lib/utils'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { vSmoothCorner } from '../directives/smoothCorner'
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
    const response = await withMinDelay(userApi.list(page.value, pageSize), 350)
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
  
    <MotionPage>
      <main class="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <!-- Page Header -->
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

        <!-- Metric Stat Cards Grid -->
        <div class="w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            v-smooth-corner
            class="flex items-center gap-3.5 p-4 rounded-2xl border border-border/80 bg-card shadow-xs transition-all hover:border-border hover:shadow-xs"
          >
            <div class="flex size-11 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
              <IconUsers class="size-5" />
            </div>
            <div class="min-w-0">
              <span class="text-xs text-muted-foreground font-medium block">全部账号</span>
              <strong class="text-2xl font-bold font-mono tracking-tight text-foreground">{{ total }}</strong>
            </div>
          </div>

          <div
            v-smooth-corner
            class="flex items-center gap-3.5 p-4 rounded-2xl border border-border/80 bg-card shadow-xs transition-all hover:border-border hover:shadow-xs"
          >
            <div class="flex size-11 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0">
              <IconShieldCheck class="size-5" />
            </div>
            <div class="min-w-0">
              <span class="text-xs text-muted-foreground font-medium block">本页管理员</span>
              <strong class="text-2xl font-bold font-mono tracking-tight text-foreground">{{ adminCount }}</strong>
            </div>
          </div>

          <div
            v-smooth-corner
            class="flex items-center gap-3.5 p-4 rounded-2xl border border-border/80 bg-card shadow-xs transition-all hover:border-border hover:shadow-xs"
          >
            <div class="flex size-11 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
              <IconCheck class="size-5" />
            </div>
            <div class="min-w-0">
              <span class="text-xs text-muted-foreground font-medium block">本页启用</span>
              <strong class="text-2xl font-bold font-mono tracking-tight text-foreground">{{ activeCount }}</strong>
            </div>
          </div>
        </div>

        <ErrorState
          v-if="error"
          :message="error"
        />

        <!-- User Workspace Skeleton -->
        <div
          v-if="loading"
          class="w-full rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden space-y-4 p-5"
          aria-label="加载系统用户"
          aria-live="polite"
          aria-busy="true"
        >
          <div class="flex items-center justify-between border-b border-border/50 pb-3.5">
            <Skeleton class="h-5 w-32 rounded-lg" />
            <Skeleton class="h-9 w-64 rounded-lg" />
          </div>
          <div class="space-y-2.5">
            <Skeleton
              v-for="i in 5"
              :key="i"
              class="h-12 w-full rounded-xl"
            />
          </div>
        </div>

        <!-- Main User Workspace Card -->
        <section
          v-else
          v-smooth-corner
          class="w-full rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden space-y-0"
        >
          <!-- Toolbar Header -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-4 border-b border-border/60 bg-card">
            <div class="space-y-0.5">
              <h2 class="text-base font-bold tracking-tight text-foreground">
                系统用户列表
              </h2>
              <p class="text-xs text-muted-foreground">
                筛选账号并调整其角色或使用状态。
              </p>
            </div>

            <!-- Search & Filters -->
            <div class="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              <div class="relative flex items-center min-w-[200px] sm:w-64">
                <IconSearch class="absolute left-3 size-4 text-muted-foreground pointer-events-none" />
                <input
                  v-model="filterQuery"
                  aria-label="搜索用户"
                  placeholder="搜索用户名或邮箱..."
                  class="w-full h-9 pl-9 pr-3 text-xs bg-muted/40 rounded-xl border border-border/70 outline-none text-foreground placeholder:text-muted-foreground/60 focus:bg-background focus:border-foreground/30 transition-all"
                >
              </div>

              <Select v-model="filterRole">
                <SelectTrigger
                  aria-label="筛选用户角色"
                  class="h-9 w-28 text-xs rounded-xl border border-border/70 bg-muted/40 shadow-none focus:ring-0 text-foreground"
                >
                  <SelectValue placeholder="全部角色" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">
                      全部角色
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
          </div>

          <!-- Desktop Table -->
          <div class="overflow-x-auto">
            <Table class="w-full text-xs">
              <TableHeader>
                <TableRow class="border-b border-border/60 hover:bg-transparent bg-muted/20">
                  <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
                    用户
                  </TableHead>
                  <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
                    加入时间
                  </TableHead>
                  <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
                    状态
                  </TableHead>
                  <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-left">
                    权限
                  </TableHead>
                  <TableHead class="py-3 px-4 font-semibold text-muted-foreground text-right">
                    操作
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow
                  v-for="user in filteredUsers"
                  :key="user.id"
                  class="border-b border-border/40 hover:bg-muted/30 transition-colors"
                >
                  <!-- Column: User Avatar & Info -->
                  <TableCell class="py-3 px-4">
                    <div class="flex items-center gap-3">
                      <div class="flex size-9 items-center justify-center rounded-xl bg-muted border border-border/60 font-bold text-xs text-foreground font-mono shrink-0">
                        {{ initials(user.username) }}
                      </div>
                      <div class="min-w-0 space-y-0.5">
                        <div class="flex items-center gap-2">
                          <strong class="font-semibold text-sm text-foreground truncate">{{ user.username }}</strong>
                          <span
                            v-if="user.id === auth.user?.id"
                            class="inline-flex items-center rounded-md border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                          >
                            当前账号
                          </span>
                        </div>
                        <small class="text-muted-foreground font-mono block truncate">{{ user.email }}</small>
                      </div>
                    </div>
                  </TableCell>

                  <!-- Column: Date -->
                  <TableCell class="py-3 px-4 font-mono text-muted-foreground">
                    <time :datetime="user.created_at">{{ formatDate(user.created_at) }}</time>
                  </TableCell>

                  <!-- Column: Status -->
                  <TableCell class="py-3 px-4">
                    <StatusBadge
                      :value="user.is_active ? '启用' : '停用'"
                      :tone="user.is_active ? 'success' : 'danger'"
                    />
                  </TableCell>

                  <!-- Column: Role -->
                  <TableCell class="py-3 px-4">
                    <StatusBadge
                      :value="user.role === 'admin' ? '管理员' : '学习者'"
                      :tone="user.role === 'admin' ? 'info' : 'muted'"
                    />
                  </TableCell>

                  <!-- Column: Actions -->
                  <TableCell class="py-3 px-4 text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      <!-- Role Change Action -->
                      <div class="users-role-action inline-flex">
                        <Button
                          variant="outline"
                          size="xs"
                          class="rounded-lg h-7 px-2.5 text-xs gap-1 shadow-none"
                          :disabled="user.id === auth.user?.id"
                          :aria-label="user.id === auth.user?.id ? '当前账号' : '变更角色'"
                          @click="requestRoleChange(user)"
                        >
                          <IconUserCheck class="size-3.5 text-muted-foreground" />
                          <span>{{ user.id === auth.user?.id ? '当前账号' : '变更角色' }}</span>
                        </Button>
                      </div>

                      <!-- Status Change Action -->
                      <div class="users-status-action inline-flex">
                        <Button
                          variant="outline"
                          size="xs"
                          class="rounded-lg h-7 px-2.5 text-xs gap-1 shadow-none"
                          :class="user.is_active ? 'text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30' : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border-emerald-500/30'"
                          :disabled="user.id === auth.user?.id"
                          :aria-label="user.id === auth.user?.id ? '不可操作' : user.is_active ? '停用' : '启用'"
                          @click="requestStatusChange(user)"
                        >
                          <IconBan
                            v-if="user.is_active"
                            class="size-3.5"
                          />
                          <IconCheck
                            v-else
                            class="size-3.5"
                          />
                          <span>{{ user.id === auth.user?.id ? '不可操作' : user.is_active ? '停用' : '启用' }}</span>
                        </Button>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>

                <!-- Filter Empty State -->
                <TableRow v-if="!filteredUsers.length">
                  <TableCell
                    colspan="5"
                    class="py-12 text-center text-muted-foreground text-xs"
                  >
                    当前筛选条件下没有匹配的用户。
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <!-- Pagination Footer -->
          <div class="flex items-center justify-between p-4 border-t border-border/60 bg-muted/10 text-xs">
            <span class="text-muted-foreground font-medium">第 {{ page }} / {{ pageCount }} 页，共 {{ total }} 个账号</span>
            <div class="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                class="rounded-xl h-8 px-3 text-xs gap-1 shadow-2xs"
                :disabled="page <= 1"
                @click="changePage(page - 1)"
              >
                <IconArrowLeft class="size-3.5" />
                <span>上一页</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                class="rounded-xl h-8 px-3 text-xs gap-1 shadow-2xs"
                :disabled="page >= pageCount"
                @click="changePage(page + 1)"
              >
                <span>下一页</span>
                <IconArrowRight class="size-3.5" />
              </Button>
            </div>
          </div>
        </section>

        <!-- Sheet Modal Confirmation -->
        <Sheet
          :open="Boolean(pendingUser)"
          @update:open="pendingUser = $event ? pendingUser : null"
        >
          <SheetContent
            side="right"
            class="w-full sm:max-w-md p-6 space-y-6"
          >
            <SheetHeader class="space-y-1 text-left">
              <SheetTitle class="text-base font-bold text-foreground">
                {{ confirmationTitle }}
              </SheetTitle>
              <SheetDescription class="text-xs text-muted-foreground">
                {{ confirmationDescription }}
              </SheetDescription>
            </SheetHeader>

            <div class="space-y-5 text-xs">
              <div class="flex items-center gap-3 p-3.5 rounded-xl border border-border/60 bg-muted/40">
                <div class="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shrink-0">
                  <IconShield
                    v-if="pendingAction === 'role'"
                    class="size-5"
                  />
                  <IconBan
                    v-else-if="pendingUser?.is_active"
                    class="size-5"
                  />
                  <IconCheck
                    v-else
                    class="size-5"
                  />
                </div>
                <div class="space-y-0.5">
                  <h3 class="font-bold text-foreground">
                    {{ pendingAction === 'role' ? '权限将在确认后立即生效' : '账号状态将在确认后立即生效' }}
                  </h3>
                  <p class="text-muted-foreground leading-relaxed">
                    {{ pendingAction === 'role' ? '管理员可以管理课程、知识图谱、抽取审核和系统用户。' : '停用后该账号将无法继续登录系统；可在此处重新启用。' }}
                  </p>
                </div>
              </div>

              <dl
                v-if="pendingUser"
                class="divide-y divide-border/50 rounded-xl border border-border/60 bg-card p-3"
              >
                <div class="flex items-center justify-between py-2">
                  <dt class="text-muted-foreground">
                    用户
                  </dt>
                  <dd class="font-semibold text-foreground">
                    {{ pendingUser.username }}
                  </dd>
                </div>
                <template v-if="pendingAction === 'role'">
                  <div class="flex items-center justify-between py-2">
                    <dt class="text-muted-foreground">
                      当前角色
                    </dt>
                    <dd class="font-semibold text-foreground">
                      {{ pendingUser.role === 'admin' ? '管理员' : '学习者' }}
                    </dd>
                  </div>
                  <div class="flex items-center justify-between py-2">
                    <dt class="text-muted-foreground">
                      变更为
                    </dt>
                    <dd class="font-bold text-primary">
                      {{ nextRoleLabel }}
                    </dd>
                  </div>
                </template>
                <template v-else>
                  <div class="flex items-center justify-between py-2">
                    <dt class="text-muted-foreground">
                      当前状态
                    </dt>
                    <dd class="font-semibold text-foreground">
                      {{ pendingUser.is_active ? '启用' : '停用' }}
                    </dd>
                  </div>
                  <div class="flex items-center justify-between py-2">
                    <dt class="text-muted-foreground">
                      变更为
                    </dt>
                    <dd class="font-bold text-destructive">
                      {{ nextStatusLabel }}
                    </dd>
                  </div>
                </template>
              </dl>

              <div class="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  size="default"
                  class="rounded-xl h-9 px-4 text-xs"
                  @click="pendingUser = null"
                >
                  取消
                </Button>
                <Button
                  :variant="pendingAction === 'status' && pendingUser?.is_active ? 'destructive' : 'default'"
                  size="default"
                  class="rounded-xl h-9 px-4 text-xs gap-1.5"
                  :disabled="busy === pendingUser?.id"
                  @click="confirmPendingAction"
                >
                  <span>确认{{ pendingAction === 'role' ? '变更' : nextStatusLabel }}</span>
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </main>
    </MotionPage>
  
</template>
