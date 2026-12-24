<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Trash2, X } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { useMomentsStore } from '@/stores/moments.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useSettingsStore } from '@/stores/settings.js'
import { formatRelativeTime } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Visionneuse plein écran des Moments temporaires
const moments = useMomentsStore()
const auth = useAuthStore()
const toast = useToastStore()
const settings = useSettingsStore()
const router = useRouter()
const deleting = ref(false)
const canDeleteMoment = computed(() =>
  Boolean(auth.user?.uid && moments.activeMoment?.authorUid === auth.user.uid)
)

function closeStory() {
  moments.closeMoment()
}

async function deleteMoment() {
  const momentId = moments.activeMoment?.id
  if (!momentId || !canDeleteMoment.value || deleting.value) return
  if (!window.confirm(translate('moments.deleteConfirm'))) return
  deleting.value = true
  try {
    const deleted = await moments.deleteMoment(momentId)
    if (deleted) toast.success(translate('moments.deleted'))
    else toast.error(translate('moments.deleteFailed'))
  } catch (error) {
    console.error('[OtakuClash] Erreur suppression Moment :', error)
    toast.error(translate('moments.deleteFailed'))
  } finally {
    deleting.value = false
  }
}

function openAuthorProfile() {
  const pseudo = moments.activeMoment?.pseudo
  closeStory()
  if (pseudo) {
    router.push({ name: 'user-profile', params: { pseudo } })
  }
}
</script>

<template>
  <Transition name="oc-modal">
    <div
      v-if="moments.activeMoment"
      class="fixed inset-0 z-[125] flex items-center justify-center p-4"
      style="background: rgba(3, 6, 21, 0.9); backdrop-filter: blur(10px);"
      @click.self="closeStory"
    >
      <div
        class="relative w-full max-w-sm aspect-[9/15] max-h-[82vh] rounded-3xl overflow-hidden border-2 flex flex-col justify-between p-5 oc-animate-pop"
        :style="{
          background: moments.activeMoment.gradient || 'linear-gradient(135deg, #1F6BFF, #009DB3)',
          borderColor: 'var(--cyan)',
        }"
      >
        <img
          v-if="moments.activeMoment.imageUrl"
          :src="moments.activeMoment.imageUrl"
          :alt="moments.activeMoment.caption"
          class="absolute inset-0 w-full h-full object-cover opacity-55"
        />

        <!-- En-tête -->
        <div class="relative z-10 flex items-center justify-between gap-2">
          <button
            type="button"
            class="flex items-center gap-2.5 text-left cursor-pointer"
            @click="openAuthorProfile"
          >
            <AvatarBadge :name="moments.activeMoment.pseudo" :src="moments.activeMoment.avatarUrl" :size="38" />
            <div>
              <div class="flex items-center gap-1.5">
                <span class="font-extrabold text-sm text-white">{{ moments.activeMoment.pseudo }}</span>
                <FounderBadge v-if="moments.activeMoment.isFounder" compact />
              </div>
              <span class="text-[11px] font-semibold text-white/80">
                {{ formatRelativeTime(moments.activeMoment.createdAt, settings.uiLocale) }}
              </span>
            </div>
          </button>

          <div class="flex items-center gap-2">
            <button
              v-if="canDeleteMoment"
              type="button"
              class="w-9 h-9 rounded-full grid place-items-center cursor-pointer disabled:opacity-40"
              style="background: rgba(4, 18, 46, 0.7); color: #fff;"
              :title="translate('moments.delete')"
              :disabled="deleting"
              @click="deleteMoment"
            >
              <Trash2 :size="16" />
            </button>
            <button
              type="button"
              class="w-9 h-9 rounded-full grid place-items-center cursor-pointer"
              style="background: rgba(4, 18, 46, 0.7); color: #fff;"
              :aria-label="translate('common.close')"
              @click="closeStory"
            >
              <X :size="18" />
            </button>
          </div>
        </div>

        <!-- Légende centrale -->
        <div class="relative z-10 text-center px-3 py-4 rounded-2xl" style="background: rgba(4, 18, 46, 0.65); backdrop-filter: blur(6px);">
          <p class="text-base font-extrabold text-white leading-snug">
            {{ moments.activeMoment.caption }}
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>
