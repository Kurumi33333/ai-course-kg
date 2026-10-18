import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './styles/index.css'
import App from './App.vue'
import { router } from './router'
import { vSmoothCorner } from './directives/smoothCorner'
import { STORAGE_KEYS } from './lib/storageKeys'

// The public demo signs every visitor in as the demo account, so the workbench opens directly.
if (import.meta.env.VITE_PUBLIC_DEMO === 'true' && !localStorage.getItem(STORAGE_KEYS.authToken)) {
  localStorage.setItem(STORAGE_KEYS.authToken, 'public-demo-token')
}

createApp(App)
  .use(createPinia())
  .use(router)
  .directive('smooth-corner', vSmoothCorner)
  .mount('#app')

if (import.meta.env.DEV) {
  void import('./utils/shadowClippingAudit').then(({ auditShadowClipping }) => {
    Object.assign(window, { auditShadowClipping })
  })
}
