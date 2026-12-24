<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Download, X } from 'lucide-vue-next'
import { translate } from '@/i18n/index.js'

// Bannière d'installation PWA discrète (reprise propre du concept d'otaku-clash.pages.dev)
const deferredPrompt = ref(null)
const dismissed = ref(sessionStorage.getItem('oc_pwa_dismissed') === 'true')

const visible = computed(() => Boolean(deferredPrompt.value && !dismissed.value))

function handleBeforeInstall(event) {
  event.preventDefault()
  deferredPrompt.value = event
}

async function installApp() {
  if (!deferredPrompt.value) return
  deferredPrompt.value.prompt()
  await deferredPrompt.value.userChoice
  deferredPrompt.value = null
}

function dismiss() {
  dismissed.value = true
  sessionStorage.setItem('oc_pwa_dismissed', 'true')
}

onMounted(() => {
  window.addEventListener('beforeinstallprompt', handleBeforeInstall)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
})
</script>

<template>
  <Transition name="oc-toast">
    <div
      v-if="visible"
      class="fixed bottom-24 left-1/2 -translate-x-1/2 z-[90] w-[min(420px,calc(100%-24px))] oc-card px-4 py-3 flex items-center justify-between gap-3"
      style="border-color: var(--cyan); background: rgba(15, 22, 53, 0.96);"
    >
      <div class="min-w-0">
        <p class="text-xs font-extrabold text-white">{{ translate('pwa.title') }}</p>
        <p class="text-[11px] truncate" style="color: var(--mu);">{{ translate('pwa.description') }}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" class="oc-btn oc-btn-cyan py-1.5 px-3 text-xs" @click="installApp">
          <Download :size="13" />
          <span>{{ translate('pwa.install') }}</span>
        </button>
        <button type="button" class="p-1.5 cursor-pointer opacity-75 hover:opacity-100" :aria-label="translate('common.close')" @click="dismiss">
          <X :size="15" />
        </button>
      </div>
    </div>
  </Transition>
</template>
