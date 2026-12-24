<script setup>
import { useRouter } from 'vue-router'
import { Home, RotateCcw } from 'lucide-vue-next'
import { translate } from '@/i18n/index.js'

// Gabarit réutilisable pour les pages d'erreur HTTP
defineProps({
  code: { type: String, required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  accent: { type: String, default: 'var(--cyan)' },
})

const router = useRouter()

function reloadPage() {
  window.location.reload()
}
</script>

<template>
  <section class="oc-container min-h-[70vh] flex items-center justify-center">
    <div class="oc-card w-full max-w-md p-8 text-center grid gap-5 oc-animate-pop">
      <div
        class="text-6xl font-extrabold tracking-tight"
        :style="{ color: accent, textShadow: '0 6px 0 rgba(4, 10, 35, 0.85)' }"
      >
        {{ code }}
      </div>
      <h1 class="text-2xl font-extrabold text-white">{{ title }}</h1>
      <p class="text-sm leading-relaxed" style="color: var(--mu);">{{ description }}</p>

      <div class="flex flex-wrap justify-center gap-3 pt-2">
        <button type="button" class="oc-btn oc-btn-cyan" @click="router.push('/')">
          <Home :size="17" />
          <span>{{ translate('err.backHome') }}</span>
        </button>
        <button type="button" class="oc-btn oc-btn-ghost" @click="reloadPage">
          <RotateCcw :size="17" />
          <span>{{ translate('err.reload') }}</span>
        </button>
      </div>
    </div>
  </section>
</template>
