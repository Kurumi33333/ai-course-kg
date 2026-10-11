<script setup lang="ts">
import PageHeader from '../components/app/PageHeader.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import UsersConfirmationSheet from '../components/users/UsersConfirmationSheet.vue'
import UsersWorkspace from '../components/users/UsersWorkspace.vue'
import UsersSummaryStrip from '../components/users/UsersSummaryStrip.vue'
import LoadingState from '../components/primitives/LoadingState.vue'
import { useUsersWorkspace } from '../composables/useUsersWorkspace'

const {
  activeCount,
  adminCount,
  busy,
  changePage,
  closePendingAction,
  confirmPendingAction,
  confirmationDescription,
  confirmationTitle,
  currentUserId,
  error,
  filterQuery,
  filterRole,
  filteredUsers,
  load,
  loading,
  nextRoleLabel,
  nextStatusLabel,
  page,
  pageCount,
  pendingAction,
  pendingUser,
  requestRoleChange,
  requestStatusChange,
  total,
} = useUsersWorkspace()
</script>

<template>
  <MotionPage>
    <main class="workspace-page users-page">
      <PageHeader
        title="用户管理"
        description="查看账号状态，管理角色与访问权限。"
      >
        <template #actions>
          <UsersSummaryStrip
            v-if="!loading && !error"
            :total="total"
            :admin-count="adminCount"
            :active-count="activeCount"
          />
        </template>
      </PageHeader>

      <LoadingState
        v-if="loading"
        placement="page"
        label="正在加载系统用户..."
      />

      <ErrorState
        v-else-if="error"
        :message="error"
        show-retry
        @retry="load"
      />

      <UsersWorkspace
        v-else
        :users="filteredUsers"
        :current-user-id="currentUserId"
        :busy="busy"
        :filter-query="filterQuery"
        :filter-role="filterRole"
        :page="page"
        :page-count="pageCount"
        :total="total"
        @update:filter-query="filterQuery = $event"
        @update:filter-role="filterRole = $event"
        @role="requestRoleChange"
        @status="requestStatusChange"
        @change-page="changePage"
      />

      <UsersConfirmationSheet
        :open="Boolean(pendingUser)"
        :pending-user="pendingUser"
        :pending-action="pendingAction"
        :next-role-label="nextRoleLabel"
        :next-status-label="nextStatusLabel"
        :confirmation-title="confirmationTitle"
        :confirmation-description="confirmationDescription"
        :busy="busy"
        @close="closePendingAction"
        @confirm="confirmPendingAction"
      />
    </main>
  </MotionPage>
</template>

<style src="../styles/domains/users.css"></style>
