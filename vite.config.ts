import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Relative base so the build works at any path, e.g. https://<user>.github.io/Commitree/
export default defineConfig({
  base: './',
  plugins: [vue()],
})
