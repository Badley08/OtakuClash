<script setup>
import { computed, ref, watch } from 'vue'
import { Copy, Send, Share2, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.js'
import { useDmStore } from '@/stores/dm.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  post: { type: Object, required: true },
})
const emit = defineEmits(['close'])
const auth = useAuthStore()
const dm = useDmStore()
const toast = useToastStore()
const sendingTo = ref('')
const shareUrl = computed(() => `${window.location.origin}/post/${encodeURIComponent(props.post.id)}`)
const peers = computed(() => dm.conversations.map((conversation) => {
  const peerUid = (conversation.participants || []).find((uid) => uid !== auth.user?.uid)
  return {
    conversation,
    uid: peerUid,
    ...(conversation.participantProfiles?.[peerUid] || {}),
  }
}).filter((peer) => peer.uid))

watch(() => props.open, async (isOpen) => {
  if (!isOpen || !auth.user?.uid) return
  try {
    await dm.loadConversations(auth.user.uid)
  } catch (error) {
    console.error('[OtakuClash] Erreur chargement des conversations pour le partage :', error)
    toast.error(translate('share.loadChatsFailed'))
  }
})

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    toast.success(translate('post.shareCopied'))
    emit('close')
  } catch (error) {
    console.error('[OtakuClash] Erreur copie du lien :', error)
    toast.error(translate('share.copyFailed'))
  }
}

async function shareOutside() {
  if (navigator.share) {
    try {
      await navigator.share({ title: props.post.title, url: shareUrl.value })
      emit('close')
      return
    } catch (error) {
      if (error?.name === 'AbortError') return
      console.error('[OtakuClash] Erreur partage natif :', error)
    }
  }
  await copyLink()
}

async function sendToPeer(peer) {
  if (sendingTo.value || !auth.user?.uid) return
  sendingTo.value = peer.uid
  try {
    await dm.openWithUser(
      {
        uid: auth.user.uid,
        pseudo: auth.displayName,
        avatarUrl: auth.profile?.avatarUrl || '',
      },
      { uid: peer.uid, pseudo: peer.pseudo || 'Membre', avatarUrl: peer.avatarUrl || '' }
    )
    await dm.sendMessage({
      authorUid: auth.user.uid,
      author: auth.displayName,
      text: translate('share.message', { title: props.post.title, url: shareUrl.value }),
    })
    toast.success(translate('share.sent', { pseudo: peer.pseudo || 'Membre' }))
    emit('close')
  } catch (error) {
    console.error('[OtakuClash] Erreur partage en message privé :', error)
    toast.error(translate('share.sendFailed'))
  } finally {
    sendingTo.value = ''
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="oc-modal">
      <div
        v-if="open"
        class="fixed inset-0 z-[150] grid place-items-center p-4"
        style="background: rgba(3, 6, 21, 0.82); backdrop-filter: blur(8px);"
        @click.self="emit('close')"
      >
        <section class="oc-card w-full max-w-md max-h-[85dvh] overflow-hidden grid grid-rows-[auto_1fr]">
          <header class="p-4 flex items-center gap-2 border-b" style="border-color: var(--bd);">
            <Share2 :size="18" style="color: var(--cyan);" />
            <h2 class="font-extrabold text-white flex-1">{{ translate('share.title') }}</h2>
            <button type="button" class="w-8 h-8 rounded-lg grid place-items-center" style="background: var(--s2);" :aria-label="translate('common.close')" @click="emit('close')">
              <X :size="16" />
            </button>
          </header>

          <div class="p-4 grid gap-3 overflow-y-auto content-start">
            <p class="text-xs font-bold" style="color: var(--mu);">{{ translate('share.privateChats') }}</p>
            <button
              v-for="peer in peers"
              :key="peer.uid"
              type="button"
              class="oc-btn oc-btn-ghost justify-start"
              :disabled="Boolean(sendingTo)"
              @click="sendToPeer(peer)"
            >
              <Send :size="15" />
              <span class="truncate flex-1 text-left">{{ peer.pseudo || translate('dm.newConversation') }}</span>
              <span v-if="sendingTo === peer.uid" class="loading loading-spinner loading-xs"></span>
            </button>
            <p v-if="!peers.length" class="text-xs" style="color: var(--mu);">{{ translate('share.noChats') }}</p>

            <div class="grid grid-cols-2 gap-2 pt-2 border-t" style="border-color: var(--bd);">
              <button type="button" class="oc-btn oc-btn-ghost py-2 px-3 text-xs" @click="shareOutside">
                <Share2 :size="14" />
                {{ translate('share.outside') }}
              </button>
              <button type="button" class="oc-btn oc-btn-ghost py-2 px-3 text-xs" @click="copyLink">
                <Copy :size="14" />
                {{ translate('share.copyLink') }}
              </button>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
