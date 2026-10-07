import { onBeforeUnmount, onMounted, ref } from 'vue'

export function useReducedMotion() {
  const reduced = ref(typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false)
  let media: MediaQueryList | undefined

  function update(event?: MediaQueryListEvent) {
    reduced.value = event?.matches ?? media?.matches ?? false
  }

  onMounted(() => {
    if (typeof window.matchMedia !== 'function') return
    media = window.matchMedia('(prefers-reduced-motion: reduce)')
    update()
    media.addEventListener?.('change', update)
  })

  onBeforeUnmount(() => media?.removeEventListener?.('change', update))

  return reduced
}
