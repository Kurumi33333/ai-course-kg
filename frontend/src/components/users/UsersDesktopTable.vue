<script setup lang="ts">
import {
  Check,
  CircleX,
  UserCheck,
} from '@/components/icons/lucide-motion-adapter'
import type { Role, User } from '../../types'
import { userInitials, userRolePresentation, userStatusActionLabel, userStatusPresentation, type UserRoleGroup } from '../../domain/userModel'
import { formatDate } from '../../lib/dateFormat'
import StatusBadge from '../primitives/StatusBadge.vue'
import AppButton from '../primitives/AppButton.vue'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table'
import DisclosureChevron from '../primitives/DisclosureChevron.vue'
import AnimatedList from '../motion/AnimatedList.vue'

const props = defineProps<{
  groups: UserRoleGroup[]
  collapsedGroups: Role[]
  currentUserId?: number
}>()

const emit = defineEmits<{
  role: [user: User]
  status: [user: User]
  'toggle-group': [role: Role]
}>()

const userKey = (user: User) => user.id
</script>

<template>
  <div class="users-table-scroll overflow-x-auto">
    <Table class="users-data-table w-full text-xs">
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
        <template
          v-for="group in props.groups"
          :key="group.role"
        >
          <TableRow class="users-role-group-row hover:bg-transparent">
            <TableCell colspan="5">
              <button
                type="button"
                class="users-role-group-toggle"
                :aria-expanded="!props.collapsedGroups.includes(group.role)"
                @click="emit('toggle-group', group.role)"
              >
                <DisclosureChevron
                  class="size-4"
                  :expanded="!props.collapsedGroups.includes(group.role)"
                />
                <span>{{ group.label }}</span>
                <span class="users-role-group-count">· {{ group.users.length }}</span>
              </button>
            </TableCell>
          </TableRow>
          <AnimatedList
            :items="props.collapsedGroups.includes(group.role) ? [] : group.users"
            :get-key="userKey"
            :as="null"
            :layout="false"
          >
            <template #default="{ item: user }">
              <TableRow
                class="border-b border-border/40 hover:bg-muted/30 transition-colors duration-(--motion-duration-quick) ease-[var(--motion-ease-out)]"
              >
                <TableCell class="py-2 px-3">
                  <div class="flex items-center gap-3">
                    <div class="flex size-8 items-center justify-center rounded-(--kg-apple-radius-control) bg-muted border border-border/60 font-bold text-xs text-foreground shrink-0">
                      {{ userInitials(user.username) }}
                    </div>
                    <div class="min-w-0 space-y-0.5">
                      <div class="flex items-center gap-2">
                        <strong class="font-semibold text-sm text-foreground truncate">{{ user.username }}</strong>
                        <StatusBadge
                          v-if="user.id === currentUserId"
                          value="当前账号"
                          tone="info"
                        />
                      </div>
                      <small class="text-muted-foreground block truncate">{{ user.email }}</small>
                    </div>
                  </div>
                </TableCell>

                <TableCell class="py-2 px-3 text-muted-foreground">
                  <time :datetime="user.created_at">{{ formatDate(user.created_at, 'date') ?? '—' }}</time>
                </TableCell>

                <TableCell class="py-2 px-3">
                  <StatusBadge
                    :value="userStatusPresentation(user.is_active).label"
                    :tone="userStatusPresentation(user.is_active).tone"
                  />
                </TableCell>

                <TableCell class="py-2 px-3">
                  <StatusBadge
                    :value="userRolePresentation(user.role).label"
                    :tone="userRolePresentation(user.role).tone"
                  />
                </TableCell>

                <TableCell class="py-2 px-3 text-right">
                  <div
                    v-if="user.id !== currentUserId"
                    class="flex items-center justify-end gap-1.5"
                  >
                    <div class="users-role-action inline-flex">
                      <AppButton
                        variant="secondary-outline"
                        size="sm"
                        @click="emit('role', user)"
                      >
                        <UserCheck class="size-3.5 text-muted-foreground" />
                        <span>变更角色</span>
                      </AppButton>
                    </div>

                    <div class="users-status-action inline-flex">
                      <AppButton
                        size="sm"
                        :variant="user.is_active ? 'danger-outline' : 'success-outline'"
                        @click="emit('status', user)"
                      >
                        <CircleX
                          v-if="user.is_active"
                          class="size-3.5"
                        />
                        <Check
                          v-else
                          class="size-3.5"
                        />
                        <span>{{ userStatusActionLabel(user.is_active) }}</span>
                      </AppButton>
                    </div>
                  </div>
                  <span
                    v-else
                    class="sr-only"
                  >
                    当前账号不可操作
                  </span>
                </TableCell>
              </TableRow>
            </template>
          </AnimatedList>
        </template>

        <TableRow v-if="!props.groups.length">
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
</template>
