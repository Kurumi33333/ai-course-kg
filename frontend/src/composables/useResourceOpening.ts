import { ref, type Ref } from 'vue'
import { resourceApi } from '../api'
import { errorText } from '../lib/apiError'
import { openUrlInNewTab } from '../lib/open-url'
import type { Resource } from '../types'

export function useResourceOpening(error: Ref<string>) {
  const openingResourceId = ref<number | null>(null)

  async function open(resource: Resource) {
    openingResourceId.value = resource.id
    error.value = ''
    try {
      const result = await resourceApi.open(resource)
      const url = result.kind === 'external'
        ? result.url
        : URL.createObjectURL(result.blob)
      openUrlInNewTab(url)
    } catch (cause) {
      error.value = errorText(cause)
    } finally {
      openingResourceId.value = null
    }
  }

  return { openingResourceId, open }
}
