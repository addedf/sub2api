import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'vant/es/dialog/style'
import './styles/tokens.css'
import './styles/vant-overrides.css'
import './styles/base.css'

import App from './App.vue'
import router from './router'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
