import { createApp } from 'vue'
import App from './App.vue'
import { boot } from './store.ts'
import './style.css'

boot()
createApp(App).mount('#app')
