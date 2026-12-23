<script setup>
import { computed, onMounted, ref } from 'vue'
import { Users, Plus, Search } from 'lucide-vue-next'
import ChatRoom from '@/components/chat/ChatRoom.vue'
import { useChatsStore } from '@/stores/chats.js'
import { useAuthStore } from '@/stores/auth.js'
import { useSocialStore } from '@/stores/social.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { fuzzySearchItems } from '@/services/search/fuzzy.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Page des discussions et groupes communautaires avec recherche et création
const chatsStore = useChatsStore()
const auth = useAuthStore()
const social = useSocialStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const searchQuery = ref('')
const creatingGroup = ref(false)
const newGroupName = ref('')
const newGroupDesc = ref('')

const filteredGroups = computed(() =>
  fuzzySearchItems(chatsStore.groups, searchQuery.value, ['name', 'description'])
)

onMounted(() => {
  if (!chatsStore.loaded) {
    chatsStore.loadRealGroups()
  }
  if (!social.usersLoaded) {
    social.loadRealUsers()
  }
})

function openCreateGroup() {
  requireAuth(() => {
    creatingGroup.value = !creatingGroup.value
  })
}

async function submitNewGroup() {
  if (!newGroupName.value.trim()) return
  await chatsStore.createGroup({
    name: newGroupName.value.trim(),
    description: newGroupDesc.value.trim() || 'Nouveau groupe communautaire',
    language: 'fr',
    creatorPseudo: auth.displayName,
    creatorAvatar: auth.profile?.avatarUrl || auth.user?.photoURL || '',
  })
  newGroupName.value = ''
  newGroupDesc.value = ''
  creatingGroup.value = false
  toast.success('Groupe créé.')
}
</script>

<template>
  <section class="oc-container oc-container-wide grid gap-4">
    <header class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <Users :size="22" style="color: var(--cyan);" />
        <h1 class="text-2xl font-extrabold text-white">{{ translate('chats.title') }}</h1>
      </div>
      <button type="button" class="oc-btn oc-btn-cyan py-2 px-3.5 text-xs" @click="openCreateGroup">
        <Plus :size="15" />
        <span>Nouveau groupe</span>
      </button>
    </header>

    <form v-if="creatingGroup" class="oc-card p-4 grid sm:grid-cols-3 gap-2.5" @submit.prevent="submitNewGroup">
      <input v-model="newGroupName" type="text" class="oc-input text-sm" placeholder="Nom du groupe" required />
      <input v-model="newGroupDesc" type="text" class="oc-input text-sm" placeholder="Description courte" />
      <button type="submit" class="oc-btn oc-btn-cyan text-sm">Créer</button>
    </form>

    <div class="grid md:grid-cols-[260px_1fr] gap-4 items-start">
      <aside class="oc-card p-3 grid gap-2">
        <div class="relative">
          <Search :size="14" class="absolute left-3 top-1/2 -translate-y-1/2" style="color: var(--mu);" />
          <input v-model="searchQuery" type="search" class="oc-input py-2 pl-8 text-xs" placeholder="Chercher un groupe…" />
        </div>

        <button
          v-for="group in filteredGroups"
          :key="group.id"
          type="button"
          class="w-full text-left p-3 rounded-xl border-2 transition cursor-pointer grid gap-1"
          :style="
            chatsStore.activeGroupId === group.id
              ? 'background: var(--s2); border-color: var(--cyan);'
              : 'background: transparent; border-color: var(--bd);'
          "
          @click="chatsStore.selectGroup(group.id)"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="font-extrabold text-sm text-white truncate">{{ group.name }}</span>
            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full" style="background: var(--bg); color: var(--cyan);">
              {{ getLanguageLabel(group.language) }}
            </span>
          </div>
          <span class="text-xs truncate" style="color: var(--mu);">{{ group.description }}</span>
        </button>

        <p v-if="!filteredGroups.length" class="text-xs text-center py-4" style="color: var(--mu);">
          Aucun groupe disponible.
        </p>
      </aside>

      <ChatRoom />
    </div>
  </section>
</template>
