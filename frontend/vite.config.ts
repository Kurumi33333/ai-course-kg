import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { frontendAliases } from './vite.aliases.ts'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5175,
    strictPort: true,
  },
  plugins: [
    vue(),
    tailwindcss(),
  ],
  resolve: {
    alias: frontendAliases,
  },
})
