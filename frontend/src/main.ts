import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './styles/index.css'
import App from './App.vue'
import { router } from './router'
import { vSmoothCorner } from './directives/smoothCorner'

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
