import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import postcssGlobalData from '@csstools/postcss-global-data'
import postcssCustomMedia from 'postcss-custom-media'
import { fileURLToPath } from 'node:url'
import { frontendAliases } from './vite.aliases.ts'

const breakpointTokensPath = fileURLToPath(
  new URL('./src/styles/tokens/breakpoints.css', import.meta.url),
)

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 5175,
    strictPort: false,
  },
  plugins: [
    vue(),
    tailwindcss(),
  ],
  css: {
    postcss: {
      plugins: [
        postcssGlobalData({ files: [breakpointTokensPath] }),
        postcssCustomMedia(),
      ],
    },
  },
  resolve: {
    alias: frontendAliases,
  },
})
