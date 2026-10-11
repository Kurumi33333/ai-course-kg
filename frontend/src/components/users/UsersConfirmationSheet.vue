<script setup lang="ts">
import {
  IconBan,
  IconCheck,
  IconShield,
} from '@/components/icons/lucide-motion-adapter'
import { userRolePresentation, userStatusPresentation } from '../../domain/userModel'
import type { User } from '../../types'
import { Button } from '../ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../ui/sheet'

defineProps<{
  open: boolean
  pendingUser: User | null
  pendingAction: 'role' | 'status'
  nextRoleLabel: string
  nextStatusLabel: string
  confirmationTitle: string
  confirmationDescription?: string
  busy: number | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  close: []
  confirm: []
}>()

function updateOpen(value: boolean) {
  emit('update:open', value)
  if (!value) emit('close')
}
</script>

<template>
  <Sheet
    :open="open"
    @update:open="updateOpen"
  >
    <SheetContent
      side="right"
      class="w-full sm:max-w-md p-4 space-y-4"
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
        <div class="flex items-center gap-3 p-3.5 rounded-(--kg-apple-radius-control) border border-border/60 bg-muted/40">
          <div class="flex size-8 items-center justify-center rounded-(--kg-apple-radius-control) bg-primary text-primary-foreground shrink-0">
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
          class="divide-y divide-border/50 rounded-(--kg-apple-radius-control) border border-border/60 bg-card p-3"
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
                {{ userRolePresentation(pendingUser.role).label }}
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
                {{ userStatusPresentation(pendingUser.is_active).label }}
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
            @click="emit('close')"
          >
            取消
          </Button>
          <Button
            :variant="pendingAction === 'status' && pendingUser?.is_active ? 'destructive' : 'default'"
            size="default"
            :disabled="busy === pendingUser?.id"
            @click="emit('confirm')"
          >
            <span>确认{{ pendingAction === 'role' ? '变更' : nextStatusLabel }}</span>
          </Button>
        </div>
      </div>
    </SheetContent>
  </Sheet>
</template>
