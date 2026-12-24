<script setup>
import { ref } from 'vue'
import { Megaphone, Send, X } from 'lucide-vue-next'
import { broadcastSystemNotification } from '@/services/firebase/notifications.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

defineProps({
  allowed: { type: Boolean, default: false },
})

const auth = useAuthStore()
const toast = useToastStore()
const type = ref('announcement')
const title = ref('')
const message = ref('')
const confirming = ref(false)
const sending = ref(false)

function prepareBroadcast() {
  if (!title.value.trim() || !message.value.trim()) return
  confirming.value = true
}

async function sendBroadcast() {
  if (!auth.user?.uid || sending.value) return
  sending.value = true
  try {
    const count = await broadcastSystemNotification({
      senderUid: auth.user.uid,
      title: title.value,
      message: message.value,
      type: type.value,
    })
    toast.success(translate('admin.broadcastSent', { count }))
    title.value = ''
    message.value = ''
    confirming.value = false
  } catch (error) {
    console.error('[OtakuClash] Erreur diffusion notification :', error)
    toast.error(translate('admin.broadcastFailed'))
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section v-if="allowed" class="oc-card p-5 grid gap-4">
    <header class="flex items-start gap-3">
      <span class="w-10 h-10 rounded-xl grid place-items-center shrink-0" style="background: var(--s2); color: var(--cyan);">
        <Megaphone :size="19" />
      </span>
      <div class="grid gap-1">
        <h2 class="font-extrabold text-white">{{ translate('admin.broadcastTitle') }}</h2>
        <p class="text-xs leading-relaxed" style="color: var(--mu);">{{ translate('admin.broadcastDesc') }}</p>
      </div>
    </header>

    <form v-if="!confirming" class="grid gap-3" @submit.prevent="prepareBroadcast">
      <label class="grid gap-1 text-xs font-bold text-white">
        <span>{{ translate('admin.broadcastType') }}</span>
        <select v-model="type" class="oc-input">
          <option v-for="kind in ['announcement', 'update', 'alert', 'ban', 'maintenance']" :key="kind" :value="kind">
            {{ translate(`notifications.type.${kind}`) }}
          </option>
        </select>
      </label>
      <label class="grid gap-1 text-xs font-bold text-white">
        <span>{{ translate('admin.broadcastSubject') }}</span>
        <input v-model="title" class="oc-input" maxlength="100" required />
      </label>
      <label class="grid gap-1 text-xs font-bold text-white">
        <span>{{ translate('admin.broadcastMessage') }}</span>
        <textarea v-model="message" class="oc-input resize-y" rows="4" maxlength="1000" required />
      </label>
      <button type="submit" class="oc-btn oc-btn-cyan justify-self-start py-2 px-4 text-xs">
        <Send :size="14" />
        {{ translate('admin.broadcastPreview') }}
      </button>
    </form>

    <div v-else class="grid gap-3 rounded-xl border p-4" style="background: var(--s2); border-color: var(--bd);">
      <p class="text-xs font-extrabold uppercase" style="color: var(--yel);">
        {{ translate('admin.broadcastConfirm') }}
      </p>
      <p class="font-extrabold text-white">{{ title }}</p>
      <p class="text-sm whitespace-pre-wrap break-words" style="color: var(--mu);">{{ message }}</p>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="oc-btn oc-btn-cyan py-2 px-3 text-xs" :disabled="sending" @click="sendBroadcast">
          <Send :size="14" />
          {{ sending ? translate('common.loading') : translate('admin.broadcastSendAll') }}
        </button>
        <button type="button" class="oc-btn oc-btn-ghost py-2 px-3 text-xs" :disabled="sending" @click="confirming = false">
          <X :size="14" />
          {{ translate('common.cancel') }}
        </button>
      </div>
    </div>
  </section>
</template>
