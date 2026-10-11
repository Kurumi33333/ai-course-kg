import { fileURLToPath, URL } from 'node:url'

export const frontendAliases = {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
}
