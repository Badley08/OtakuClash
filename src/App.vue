<script setup>
import { onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useBreakpoints } from '@vueuse/core'
import BottomNav from '@/components/layout/BottomNav.vue'
import AppSplash from '@/components/common/AppSplash.vue'
import SectionTipToast from '@/components/common/SectionTipToast.vue'
import ToastContainer from '@/components/common/ToastContainer.vue'
import AuthModal from '@/components/auth/AuthModal.vue'
import CreatePostModal from '@/components/posts/CreatePostModal.vue'
import ProductTour from '@/components/tour/ProductTour.vue'
import StoryViewerModal from '@/components/stories/StoryViewerModal.vue'
import GlobalErrorOverlay from '@/components/common/GlobalErrorOverlay.vue'
import PwaInstallBanner from '@/components/common/PwaInstallBanner.vue'
import { useAuthStore } from '@/stores/auth.js'
import { useSocialStore } from '@/stores/social.js'
import { useXpStore } from '@/stores/xp.js'
import { useNotificationsStore } from '@/stores/notifications.js'
import { useSectionTipsStore } from '@/stores/sectionTips.js'

// Coquille principale avec une seule barre de navigation placée en bas
const auth = useAuthStore()
const social = useSocialStore()
const xp = useXpStore()
const notifications = useNotificationsStore()
const route = useRoute()
const sectionTips = useSectionTipsStore()
const breakpoints = useBreakpoints({ narrow: 0, compact: 360, tablet: 768, desktop: 1024 })
const isCompactLayout = breakpoints.smaller('tablet')
const isNarrowLayout = breakpoints.smaller('compact')
const splashVisible = ref(true)
const splashStartedAt = Date.now()
let splashDismissTimer
let splashFallbackTimer

provide('otakuclash:isCompactLayout', isCompactLayout)
provide('otakuclash:isNarrowLayout', isNarrowLayout)

watch(
  () => route.name,
  (name) => sectionTips.showForRoute(name)
)

onMounted(() => {
  splashFallbackTimer = window.setTimeout(() => {
    splashVisible.value = false
  }, 10000)
  auth.init()
})

watch(
  () => auth.ready,
  (ready) => {
    if (!ready) return
    const minSplashTime = 2500
    const remaining = Math.max(0, minSplashTime - (Date.now() - splashStartedAt))
    splashDismissTimer = window.setTimeout(() => {
      splashVisible.value = false
      window.clearTimeout(splashFallbackTimer)
    }, remaining)
  }
)

onBeforeUnmount(() => {
  window.clearTimeout(splashDismissTimer)
  window.clearTimeout(splashFallbackTimer)
})

watch(
  () => auth.user?.uid,
  (uid, _previousUid, onCleanup) => {
    social.syncForUser(uid)
    const stopXpSync = uid ? xp.watchServerXp(uid) : null
    const stopNotificationSync = notifications.syncForUser(uid)
    onCleanup(() => {
      social.syncForUser('')
      stopXpSync?.()
      stopNotificationSync?.()
    })
    social.loadBlockedUsers(uid).catch((error) => {
      console.error('[OtakuClash] Erreur chargement utilisateurs bloqués :', error)
    })
  },
  { immediate: true }
)
</script>

<template>
  <div class="oc-shell" :class="{ 'oc-shell-compact': isCompactLayout }">
    <main>
      <RouterView v-slot="{ Component }">
        <Transition name="oc-page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>

    <BottomNav />
    <AuthModal />
    <CreatePostModal />
    <StoryViewerModal />
    <ProductTour />
    <GlobalErrorOverlay />
    <PwaInstallBanner />
    <ToastContainer />
    <SectionTipToast />
    <Transition name="oc-splash">
      <AppSplash v-if="splashVisible" />
    </Transition>
  </div>
</template>

<style>
.oc-splash-enter-active,
.oc-splash-leave-active {
  transition: opacity 360ms ease, visibility 360ms ease;
}

.oc-splash-enter-from,
.oc-splash-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .oc-splash-enter-active,
  .oc-splash-leave-active {
    transition-duration: 1ms;
  }
}
</style>
