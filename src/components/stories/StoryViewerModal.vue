<script setup>
import { useRouter } from 'vue-router'
import { X } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { useSocialStore } from '@/stores/social.js'
import { useSettingsStore } from '@/stores/settings.js'
import { formatRelativeTime } from '@/utils/formatters.js'

// Visionneuse plein écran des stories temporaires
const social = useSocialStore()
const settings = useSettingsStore()
const router = useRouter()

function closeStory() {
  social.activeStory = null
}

function openAuthorProfile() {
  const pseudo = social.activeStory?.pseudo
  closeStory()
  if (pseudo) {
    router.push({ name: 'user-profile', params: { pseudo } })
  }
}
</script>

<template>
  <Transition name="oc-modal">
    <div
      v-if="social.activeStory"
      class="fixed inset-0 z-[125] flex items-center justify-center p-4"
      style="background: rgba(3, 6, 21, 0.9); backdrop-filter: blur(10px);"
      @click.self="closeStory"
    >
      <div
        class="relative w-full max-w-sm aspect-[9/15] max-h-[82vh] rounded-3xl overflow-hidden border-2 flex flex-col justify-between p-5 oc-animate-pop"
        :style="{
          background: social.activeStory.gradient || 'linear-gradient(135deg, #1F6BFF, #009DB3)',
          borderColor: 'var(--cyan)',
        }"
      >
        <img
          v-if="social.activeStory.imageUrl"
          :src="social.activeStory.imageUrl"
          :alt="social.activeStory.caption"
          class="absolute inset-0 w-full h-full object-cover opacity-55"
        />

        <!-- En-tête -->
        <div class="relative z-10 flex items-center justify-between gap-2">
          <button
            type="button"
            class="flex items-center gap-2.5 text-left cursor-pointer"
            @click="openAuthorProfile"
          >
            <AvatarBadge :name="social.activeStory.pseudo" :src="social.activeStory.avatarUrl" :size="38" />
            <div>
              <div class="flex items-center gap-1.5">
                <span class="font-extrabold text-sm text-white">{{ social.activeStory.pseudo }}</span>
                <FounderBadge v-if="social.activeStory.isFounder" compact />
              </div>
              <span class="text-[11px] font-semibold text-white/80">
                {{ formatRelativeTime(social.activeStory.createdAt, settings.uiLocale) }}
              </span>
            </div>
          </button>

          <button
            type="button"
            class="w-9 h-9 rounded-full grid place-items-center cursor-pointer"
            style="background: rgba(4, 18, 46, 0.7); color: #fff;"
            @click="closeStory"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Légende centrale -->
        <div class="relative z-10 text-center px-3 py-4 rounded-2xl" style="background: rgba(4, 18, 46, 0.65); backdrop-filter: blur(6px);">
          <p class="text-base font-extrabold text-white leading-snug">
            {{ social.activeStory.caption }}
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>
