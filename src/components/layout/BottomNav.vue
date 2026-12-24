<script setup>
import { useRoute, useRouter } from 'vue-router'
import { Home, Compass, Plus, MessageCircle, User } from 'lucide-vue-next'
import { translate } from '@/i18n/index.js'
import { usePostsStore } from '@/stores/posts.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'

// Barre de navigation unique placée en bas (aucune barre dupliquée en haut)
const route = useRoute()
const router = useRouter()
const postsStore = usePostsStore()
const { requireAuth } = useAuthGuard()

function isActive(name) {
  return route.name === name
}

function handleCreateClick() {
  requireAuth(() => {
    postsStore.createModalOpen = true
  })
}
</script>

<template>
  <nav class="oc-bottom-nav" :aria-label="translate('nav.ariaLabel')">
    <button
      type="button"
      data-tour="nav-feed"
      class="oc-nav-item"
      :class="{ 'oc-nav-item-active': isActive('home') }"
      @click="router.push({ name: 'home' })"
    >
      <Home :size="20" :stroke-width="2.3" />
      <span>{{ translate('nav.feed') }}</span>
    </button>

    <button
      type="button"
      data-tour="nav-explore"
      class="oc-nav-item"
      :class="{ 'oc-nav-item-active': isActive('explore') }"
      @click="router.push({ name: 'explore' })"
    >
      <Compass :size="20" :stroke-width="2.3" />
      <span>{{ translate('nav.explore') }}</span>
    </button>

    <button
      type="button"
      data-tour="nav-create"
      class="oc-nav-item oc-nav-create"
      :aria-label="translate('nav.create')"
      @click="handleCreateClick"
    >
      <Plus :size="24" :stroke-width="2.8" />
    </button>

    <button
      type="button"
      data-tour="nav-chats"
      class="oc-nav-item"
      :class="{ 'oc-nav-item-active': isActive('chats') }"
      @click="router.push({ name: 'chats' })"
    >
      <MessageCircle :size="20" :stroke-width="2.3" />
      <span>{{ translate('nav.chats') }}</span>
    </button>

    <button
      type="button"
      data-tour="nav-profile"
      class="oc-nav-item"
      :class="{ 'oc-nav-item-active': isActive('profile') || isActive('settings') }"
      @click="router.push({ name: 'profile' })"
    >
      <User :size="20" :stroke-width="2.3" />
      <span>{{ translate('nav.profile') }}</span>
    </button>
  </nav>
</template>
