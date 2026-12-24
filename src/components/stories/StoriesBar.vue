<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { Plus } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import { useMomentsStore } from '@/stores/moments.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { translate } from '@/i18n/index.js'

// Barre de Moments réels, persistés et disponibles pendant 24 heures
const moments = useMomentsStore()
const auth = useAuthStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const addingStory = ref(false)
const storyCaption = ref('')

watch(
  () => auth.user?.uid,
  (uid) => moments.loadMoments(uid || ''),
  { immediate: true }
)

onBeforeUnmount(() => {
  moments.stopListening()
})

function openMoment(moment) {
  moments.openMoment(moment)
}

function startAddStory() {
  requireAuth(() => {
    addingStory.value = true
  })
}

async function publishMoment() {
  if (!storyCaption.value.trim()) return
  requireAuth(async () => {
    try {
      await moments.publishMoment({
        authorUid: auth.user?.uid || '',
        pseudo: auth.displayName,
        avatarUrl: auth.profile?.avatarUrl || auth.user?.photoURL || '',
        isFounder: auth.isFounder,
        isPrivate: Boolean(auth.profile?.isPrivate),
        caption: storyCaption.value,
      })
      storyCaption.value = ''
      addingStory.value = false
      toast.success(translate('stories.published'))
    } catch (error) {
      console.error('[OtakuClash] Erreur publication du Moment :', error)
      toast.error(translate('stories.publishFailed'))
    }
  })
}
</script>

<template>
  <div class="oc-card p-3 sm:p-4 grid gap-3">
    <h2 class="text-xs font-extrabold uppercase tracking-wider" style="color: var(--cyan);">{{ translate('moments.title') }}</h2>
    <div class="flex items-center gap-3.5 overflow-x-auto oc-no-scrollbar pb-1">
      <!-- Add a real Moment -->
      <button
        type="button"
        class="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
        @click="startAddStory"
      >
        <div class="relative">
          <AvatarBadge
            :name="auth.displayName"
            :src="auth.profile?.avatarUrl || auth.user?.photoURL || ''"
            :size="56"
          />
          <span
            class="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full grid place-items-center border-2"
            style="background: var(--cyan); color: var(--ink); border-color: var(--s1);"
          >
            <Plus :size="12" :stroke-width="3" />
          </span>
        </div>
        <span class="text-[11px] font-bold max-w-[66px] truncate" style="color: var(--mu);">
          {{ translate('moments.add') }}
        </span>
      </button>

      <!-- Active Moments -->
      <button
        v-for="moment in moments.moments"
        :key="moment.id"
        type="button"
        class="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
        @click="openMoment(moment)"
      >
        <div
          class="p-[2.5px] rounded-full"
          style="background: linear-gradient(135deg, var(--blue), var(--cyan));"
        >
          <div class="p-[2px] rounded-full" style="background: var(--s1);">
            <AvatarBadge :name="moment.pseudo" :src="moment.avatarUrl" :size="50" />
          </div>
        </div>
        <span class="text-[11px] font-bold text-white max-w-[66px] truncate">
          {{ moment.pseudo }}
        </span>
      </button>
    </div>

    <!-- Compact Moment composer -->
    <form v-if="addingStory" class="flex items-center gap-2 pt-2 border-t" style="border-color: var(--bd);" @submit.prevent="publishMoment">
      <input
        v-model="storyCaption"
        type="text"
        class="oc-input py-2 text-xs"
        :placeholder="translate('moments.placeholder')"
        maxlength="140"
        required
      />
      <button type="submit" class="oc-btn oc-btn-cyan py-2 px-3 text-xs shrink-0">{{ translate('common.publish') }}</button>
      <button type="button" class="oc-btn oc-btn-ghost py-2 px-3 text-xs shrink-0" @click="addingStory = false">
        {{ translate('common.cancel') }}
      </button>
    </form>
  </div>
</template>
