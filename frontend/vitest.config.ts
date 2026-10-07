import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { frontendAliases } from './vite.aliases.ts'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: frontendAliases,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    css: false,
    restoreMocks: true,
  },
})
