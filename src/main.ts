import { createApp } from 'vue'
import App from './App.vue'
import { applyLang } from './i18n.ts'
import { boot } from './store.ts'
import './style.css'

applyLang()
boot()
createApp(App).mount('#app')
