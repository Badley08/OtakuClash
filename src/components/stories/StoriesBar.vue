<script setup>
import { ref } from 'vue'
import { Plus } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import { useSocialStore } from '@/stores/social.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { translate } from '@/i18n/index.js'

// Barre horizontale de stories inspirée d'Instagram Web
const social = useSocialStore()
const auth = useAuthStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const addingStory = ref(false)
const storyCaption = ref('')

function openStory(story) {
  social.activeStory = story
}

function startAddStory() {
  requireAuth(() => {
    addingStory.value = true
  })
}

function publishStory() {
  if (!storyCaption.value.trim()) return
  social.addStory({
    pseudo: auth.displayName,
    avatarUrl: auth.profile?.avatarUrl || '',
    isFounder: auth.isFounder,
    caption: storyCaption.value,
  })
  storyCaption.value = ''
  addingStory.value = false
  toast.success('Story publiée pour 24h.')
}
</script>

<template>
  <div class="oc-card p-3 sm:p-4 grid gap-3">
    <div class="flex items-center gap-3.5 overflow-x-auto oc-no-scrollbar pb-1">
      <!-- Bouton ajouter une story -->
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
          {{ translate('ig.addStory') }}
        </span>
      </button>

      <!-- Liste des stories actives -->
      <button
        v-for="story in social.stories"
        :key="story.id"
        type="button"
        class="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer"
        @click="openStory(story)"
      >
        <div
          class="p-[2.5px] rounded-full"
          style="background: linear-gradient(135deg, var(--blue), var(--cyan));"
        >
          <div class="p-[2px] rounded-full" style="background: var(--s1);">
            <AvatarBadge :name="story.pseudo" :src="story.avatarUrl" :size="50" />
          </div>
        </div>
        <span class="text-[11px] font-bold text-white max-w-[66px] truncate">
          {{ story.pseudo }}
        </span>
      </button>
    </div>

    <!-- Formulaire compact d'ajout de story -->
    <form v-if="addingStory" class="flex items-center gap-2 pt-2 border-t" style="border-color: var(--bd);" @submit.prevent="publishStory">
      <input
        v-model="storyCaption"
        type="text"
        class="oc-input py-2 text-xs"
        placeholder="Partage un moment otaku (24h)…"
        maxlength="140"
        required
      />
      <button type="submit" class="oc-btn oc-btn-cyan py-2 px-3 text-xs shrink-0">Publier</button>
      <button type="button" class="oc-btn oc-btn-ghost py-2 px-3 text-xs shrink-0" @click="addingStory = false">
        {{ translate('common.cancel') }}
      </button>
    </form>
  </div>
</template>
