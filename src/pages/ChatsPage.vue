<script setup>
import { Users } from 'lucide-vue-next'
import ChatRoom from '@/components/chat/ChatRoom.vue'
import { useChatsStore } from '@/stores/chats.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Page des discussions et groupes communautaires
const chatsStore = useChatsStore()
</script>

<template>
  <section class="oc-container oc-container-wide grid gap-4">
    <header class="flex items-center gap-2.5">
      <Users :size="22" style="color: var(--cyan);" />
      <h1 class="text-2xl font-extrabold text-white">{{ translate('chats.title') }}</h1>
    </header>

    <div class="grid md:grid-cols-[260px_1fr] gap-4 items-start">
      <aside class="oc-card p-3 grid gap-2">
        <button
          v-for="group in chatsStore.groups"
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
      </aside>

      <ChatRoom />
    </div>
  </section>
</template>
