import { computed, ref } from 'vue'
import { STORAGE_KEYS } from '../lib/storageKeys'

const recentSearches = ref<string[]>([])
let initialized = false

function initializeSearchHistory() {
  if (initialized) return
  initialized = true

  try {
    const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.recentSearches) || '[]')
    recentSearches.value = Array.isArray(stored)
      ? stored.filter((value): value is string => typeof value === 'string')
      : []
  } catch {
    recentSearches.value = []
  }
}

export function useSearchHistory(limit: number) {
  initializeSearchHistory()

  const searchSuggestions = computed(() => recentSearches.value.slice(0, limit))

  function addRecentSearch(value: string) {
    const keyword = value.trim()
    if (!keyword) return

    recentSearches.value = [keyword, ...recentSearches.value.filter((item) => item !== keyword)]
      .slice(0, limit)

    try {
      localStorage.setItem(STORAGE_KEYS.recentSearches, JSON.stringify(recentSearches.value))
    } catch {
      // Search history is optional; storage restrictions must not fail a search.
    }
  }

  return { addRecentSearch, searchSuggestions }
}
