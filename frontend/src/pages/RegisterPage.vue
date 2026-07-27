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
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  loading.value = true
  error.value = ''
  try {
    await auth.register(username.value, email.value, password.value)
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
      eyebrow="创建学习账号"
      title="开始构建知识地图"
      description="注册后即可查看课程图谱、搜索知识点并生成学习路径。"
    >
      <form
        class="auth-form"
        @submit.prevent="submit"
      >
        <AppField
          v-model="username"
          label="用户名"
          icon="userCheck"
          placeholder="输入用户名"
          autocomplete="username"
          required
          :min-length="2"
          :max-length="64"
          :disabled="loading"
        />
        <AppField
          v-model="email"
          label="邮箱"
          icon="mail"
          type="email"
          placeholder="name@example.com"
          autocomplete="email"
          required
          :disabled="loading"
        />
        <AppField
          v-model="password"
          label="密码"
          icon="lock"
          type="password"
          placeholder="至少 8 位密码"
          autocomplete="new-password"
          required
          :min-length="8"
          :max-length="128"
          :disabled="loading"
        />
        <ErrorState
          v-if="error"
          :message="error"
        />
        <AppButton
          type="submit"
          icon="userCheck"
          size="block"
          :loading="loading"
        >
          注册并登录
        </AppButton>
      </form>
      <template #footer>
        <span>已有账号？</span>
        <AppTextLink
          to="/login"
          label="返回登录"
        >
          返回登录
        </AppTextLink>
      </template>
    </AuthShell>
  </MotionPage>
</template>
