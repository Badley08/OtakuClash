<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { Home, RotateCcw, LogIn } from 'lucide-vue-next'
import { useErrorStore } from '@/stores/error.js'
import { useAuthStore } from '@/stores/auth.js'
import { translate } from '@/i18n/index.js'

// Écran d'erreur global affiché automatiquement lors d'un échec Firebase (403, 404, 429, 502)
const errorStore = useErrorStore()
const auth = useAuthStore()
const router = useRouter()

const meta = computed(() => {
  switch (errorStore.errorState) {
    case '404':
      return {
        code: '404',
        title: translate('err.404Title'),
        desc: translate('err.404Desc'),
        accent: 'var(--cyan)',
      }
    case '403':
      return {
        code: '403',
        title: translate('err.403Title'),
        desc: translate('err.403Desc'),
        accent: 'var(--red)',
      }
    case '429':
      return {
        code: '429',
        title: translate('err.429Title'),
        desc: translate('err.429Desc'),
        accent: 'var(--yel)',
      }
    case '500':
      return {
        code: '500',
        title: translate('err.500Title'),
        desc: translate('err.500Desc'),
        accent: 'var(--red)',
      }
    case '503':
      return {
        code: '503',
        title: translate('err.503Title'),
        desc: translate('err.503Desc'),
        accent: 'var(--yel)',
      }
    case '502':
      return {
        code: '502',
        title: translate('err.502Title'),
        desc: translate('err.502Desc'),
        accent: 'var(--yel)',
      }
    default:
      return {
        code: '500',
        title: translate('err.500Title'),
        desc: translate('err.500Desc'),
        accent: 'var(--yel)',
      }
  }
})

function goHome() {
  errorStore.clearError()
  router.push({ name: 'home' })
}

function goLogin() {
  errorStore.clearError()
  auth.openAuthModal('login')
}
</script>

<template>
  <Transition name="oc-modal">
    <div
      v-if="errorStore.errorState"
      class="fixed inset-0 z-[140] flex items-center justify-center p-4"
      style="background: rgba(3, 6, 21, 0.92); backdrop-filter: blur(10px);"
      role="alertdialog"
      aria-modal="true"
    >
      <div class="oc-card w-full max-w-md p-8 text-center grid gap-5 oc-animate-pop">
        <div
          class="text-6xl font-extrabold tracking-tight"
          :style="{ color: meta.accent, textShadow: '0 6px 0 rgba(4, 10, 35, 0.85)' }"
        >
          {{ meta.code }}
        </div>
        <h2 class="text-2xl font-extrabold text-white">{{ meta.title }}</h2>
        <p class="text-sm leading-relaxed" style="color: var(--mu);">{{ meta.desc }}</p>

        <div class="flex flex-wrap justify-center gap-3 pt-2">
          <button
            v-if="errorStore.errorState === '403'"
            type="button"
            class="oc-btn oc-btn-cyan"
            @click="goLogin"
          >
            <LogIn :size="17" />
            <span>{{ translate('common.login') }}</span>
          </button>

          <button
            v-if="errorStore.lastRetry"
            type="button"
            class="oc-btn oc-btn-cyan"
            @click="errorStore.retry()"
          >
            <RotateCcw :size="17" />
            <span>{{ translate('err.retry') }}</span>
          </button>

          <button type="button" class="oc-btn oc-btn-ghost" @click="goHome">
            <Home :size="17" />
            <span>{{ translate('err.backHome') }}</span>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
