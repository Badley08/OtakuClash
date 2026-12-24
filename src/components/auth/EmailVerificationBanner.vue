<script setup>
import { computed, ref } from 'vue'
import { MailCheck, RefreshCw, Send } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { reloadCurrentUser, sendVerificationEmail } from '@/services/firebase/auth.js'
import { translate } from '@/i18n/index.js'

// Bannière guidée de vérification d'adresse e-mail (affichée uniquement si non vérifiée)
const auth = useAuthStore()
const toast = useToastStore()
const busy = ref(false)

const needsVerification = computed(
  () => Boolean(auth.user && auth.user.email && !auth.user.emailVerified)
)

async function handleSend() {
  busy.value = true
  try {
    await sendVerificationEmail()
    toast.success(translate('verification.sent'))
  } catch (error) {
    console.error('[OtakuClash] Erreur envoi vérification :', error)
    toast.warning(translate('verification.wait'))
  } finally {
    busy.value = false
  }
}

async function handleRefresh() {
  busy.value = true
  try {
    const updated = await reloadCurrentUser()
    if (updated?.emailVerified) {
      auth.user = updated
      toast.success(translate('verification.verified'))
    } else {
      toast.info(translate('verification.pending'))
    }
  } catch (error) {
    console.error('[OtakuClash] Erreur refresh vérification :', error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div
    v-if="needsVerification"
    class="rounded-2xl p-4 border-2 flex flex-wrap items-center justify-between gap-3"
    style="background: rgba(255, 194, 26, 0.1); border-color: var(--yel);"
  >
    <div class="flex items-start gap-2.5 min-w-0">
      <MailCheck :size="18" style="color: var(--yel);" class="shrink-0 mt-0.5" />
      <div>
        <p class="text-xs font-extrabold text-white">{{ translate('verification.title') }}</p>
        <p class="text-[11px]" style="color: var(--mu);">
          {{ translate('verification.description') }}
        </p>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <button type="button" class="oc-btn oc-btn-gold py-1.5 px-3 text-xs" :disabled="busy" @click="handleSend">
        <Send :size="12" />
        <span>{{ translate('verification.send') }}</span>
      </button>
      <button type="button" class="oc-btn oc-btn-ghost py-1.5 px-3 text-xs" :disabled="busy" @click="handleRefresh">
        <RefreshCw :size="12" />
        <span>{{ translate('verification.check') }}</span>
      </button>
    </div>
  </div>
</template>
