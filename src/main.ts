import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import '@fontsource/press-start-2p'
import '@fontsource/vt323'
import '@south-paw/typeface-minecraft'

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)

app.mount('#app')
