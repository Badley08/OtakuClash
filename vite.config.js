import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { lingui } from '@lingui/vite-plugin'
import { linguiVue } from '@lingui/vue/vite'
import { fileURLToPath, URL } from 'node:url'

// Configuration Vite : Vue 3 (JS pur), Tailwind CSS v4, DaisyUI et Lingui
export default defineConfig({
  plugins: [
    tailwindcss(),
    vue(),
    linguiVue(),
    lingui(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: false,
  },
})
