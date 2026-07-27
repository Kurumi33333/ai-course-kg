<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { errorText } from '../api/client'
import AuthShell from '../components/layout/AuthShell.vue'
import MotionPage from '../components/motion/MotionPage.vue'
import AppButton from '../components/primitives/AppButton.vue'
import AppField from '../components/primitives/AppField.vue'
import AppTextLink from '../components/primitives/AppTextLink.vue'
import ErrorState from '../components/primitives/ErrorState.vue'
import { useAuthStore } from '../stores/auth.store'

const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await auth.login(username.value, password.value)
    router.push('/dashboard')
  } catch (err) {
    error.value = errorText(err)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <MotionPage>
    <AuthShell
      eyebrow="欢迎回来"
      title="登录学习工作台"
      description="使用你的账号继续课程知识图谱与学习路径。"
    >
      <form
        class="auth-form"
        @submit.prevent="submit"
      >
        <AppField
          v-model="username"
          label="账号"
          icon="users"
          placeholder="用户名或邮箱"
          autocomplete="username"
          required
          :disabled="loading"
        />
        <AppField
          v-model="password"
          label="密码"
          icon="lock"
          type="password"
          placeholder="输入登录密码"
          autocomplete="current-password"
          required
          :disabled="loading"
        />
        <ErrorState
          v-if="error"
          :message="error"
        />
        <AppButton
          type="submit"
          icon="login"
          size="block"
          :loading="loading"
        >
          登录
        </AppButton>
      </form>
      <template #footer>
        <span>还没有账号？</span>
        <AppTextLink
          to="/register"
          label="注册新账号"
        >
          注册新账号
        </AppTextLink>
      </template>
    </AuthShell>
  </MotionPage>
</template>
