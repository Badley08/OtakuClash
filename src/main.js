import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createLingui } from '@lingui/vue'
import { i18n } from '@/i18n/index.js'
import router from '@/router/index.js'
import App from './App.vue'
import '@/styles/main.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(createLingui({ i18n }))

app.mount('#app')
