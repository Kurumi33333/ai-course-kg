import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import './styles/task-canvases.css'
import App from './App.vue'
import { router } from './router'
import { vSmoothCorner } from './directives/smoothCorner'

createApp(App)
  .use(createPinia())
  .use(router)
  .directive('smooth-corner', vSmoothCorner)
  .mount('#app')
