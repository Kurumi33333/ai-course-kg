<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { extractionApi } from '../../api'
import { useAuthStore } from '../../stores/auth.store'
import type { LlmStatus, LlmTestResult } from '../../types/extraction'
import AppButton from '../primitives/AppButton.vue'

const auth = useAuthStore()
const status = ref<LlmStatus | null>(null)
const result = ref<LlmTestResult | null>(null)
const testing = ref(false)

const headline = computed(() => {
  if (!status.value) return '正在检查 AI 抽取配置…'
  if (!status.value.enabled) return 'AI 抽取已关闭，使用本地规则抽取'
  if (!status.value.configured) return 'AI 抽取未配置，当前使用本地规则抽取'
  return `AI 抽取已就绪 · ${status.value.model} · ${status.value.provider_host}`
})
const hint = computed(() => {
  if (!status.value || status.value.configured || !status.value.enabled) return ''
  return `在 backend/.env 补全 ${status.value.missing.join('、')} 后重启后端。`
})

async function load() {
  try {
    status.value = await extractionApi.llmStatus()
  } catch {
    status.value = null
  }
}

async function test() {
  testing.value = true
  try {
    result.value = await extractionApi.testLlm()
  } catch {
    result.value = { ok: false, message: '测试请求失败，请确认后端已启动。' }
  } finally {
    testing.value = false
  }
}

onMounted(load)
</script>

<template>
  <div
    class="extraction-llm-status"
    :data-ready="status?.configured ? 'true' : 'false'"
  >
    <div class="extraction-llm-status__copy">
      <strong>{{ headline }}</strong>
      <small v-if="hint">{{ hint }}</small>
      <small
        v-if="result"
        role="status"
        :data-ok="result.ok"
      >{{ result.message }}<template v-if="result.ok && result.latency_ms != null"> · {{ result.latency_ms }} ms</template></small>
    </div>
    <AppButton
      v-if="auth.isAdmin && status?.configured"
      variant="ghost"
      size="sm"
      :loading="testing"
      @click="test"
    >
      测试连接
    </AppButton>
  </div>
</template>

<style scoped>
.extraction-llm-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--swiss-space-3);
  min-width: 0;
}
.extraction-llm-status__copy { display: grid; gap: var(--swiss-space-1); min-width: 0; }
.extraction-llm-status strong { color: var(--foreground); font-size: var(--type-body-sm); font-weight: var(--swiss-weight-medium); }
.extraction-llm-status small { color: var(--muted-foreground); font-size: var(--type-caption); }
.extraction-llm-status small[data-ok='false'] { color: var(--destructive); }
.extraction-llm-status small[data-ok='true'] { color: var(--kg-success); }
</style>
