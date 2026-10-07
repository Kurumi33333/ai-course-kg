import { fileURLToPath, URL } from 'node:url'

export const frontendAliases = {
  '@lucide/vue': fileURLToPath(new URL('./src/components/icons/lucide-motion-adapter.ts', import.meta.url)),
  '@tabler/icons-vue': fileURLToPath(new URL('./src/components/icons/lucide-motion-adapter.ts', import.meta.url)),
  '@': fileURLToPath(new URL('./src', import.meta.url)),
}
