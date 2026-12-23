<script setup>
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import BottomNav from '@/components/layout/BottomNav.vue'
import ToastContainer from '@/components/common/ToastContainer.vue'
import AuthModal from '@/components/auth/AuthModal.vue'
import CreatePostModal from '@/components/posts/CreatePostModal.vue'
import ProductTour from '@/components/tour/ProductTour.vue'
import StoryViewerModal from '@/components/stories/StoryViewerModal.vue'
import GlobalErrorOverlay from '@/components/common/GlobalErrorOverlay.vue'
import PwaInstallBanner from '@/components/common/PwaInstallBanner.vue'
import { useAuthStore } from '@/stores/auth.js'

// Coquille principale avec une seule barre de navigation placée en bas
const auth = useAuthStore()

onMounted(() => {
  auth.init()
})
</script>

<template>
  <div class="oc-shell">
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
  </div>
</template>
