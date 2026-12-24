<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Lightbulb, X } from 'lucide-vue-next'
import { useSectionTipsStore } from '@/stores/sectionTips.js'
import { translate } from '@/i18n/index.js'

const tips = useSectionTipsStore()
const viewport = ref({ width: window.innerWidth, height: window.innerHeight })
function updateViewport() {
  viewport.value = { width: window.innerWidth, height: window.innerHeight }
}
onMounted(() => window.addEventListener('resize', updateViewport))
onBeforeUnmount(() => window.removeEventListener('resize', updateViewport))

const tipStyle = computed(() => {
  if (!tips.targetRect) return {}
  const width = Math.min(320, viewport.value.width - 28)
  const left = Math.max(14, Math.min(viewport.value.width - width - 14, tips.targetRect.centerX - width / 2))
  const placeAbove = tips.targetRect.bottom + 180 > viewport.value.height
  return {
    width: `${width}px`,
    left: `${left}px`,
    top: placeAbove ? 'auto' : `${Math.min(viewport.value.height - 175, tips.targetRect.bottom + 12)}px`,
    bottom: placeAbove ? `${Math.max(14, viewport.value.height - tips.targetRect.top + 12)}px` : 'auto',
  }
})
</script>

<template>
  <Transition name="oc-toast">
    <aside
      v-if="tips.currentTip"
      class="fixed z-[85] oc-card p-4 grid gap-2 section-tip-card"
      :style="tipStyle"
      role="status"
      aria-live="polite"
    >
      <header class="flex items-center gap-2">
        <Lightbulb :size="17" style="color: var(--yel);" />
        <h2 class="text-sm font-extrabold text-white flex-1">{{ translate(tips.currentTip.titleKey) }}</h2>
        <button
          type="button"
          class="w-7 h-7 rounded-lg grid place-items-center cursor-pointer"
          style="background: var(--s2); color: var(--mu);"
          :aria-label="translate('common.close')"
          @click="tips.dismiss()"
        >
          <X :size="14" />
        </button>
      </header>
      <p class="text-xs leading-relaxed" style="color: var(--mu);">
        {{ translate(tips.currentTip.descriptionKey) }}
      </p>
    </aside>
  </Transition>
</template>

<style>
.oc-tip-target {
  position: relative;
  z-index: 82;
  outline: 2px solid var(--cyan);
  outline-offset: 3px;
  border-radius: 0.85rem;
}

.section-tip-card {
  border-color: var(--cyan);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.48), 0 3px 0 var(--cyanD);
}
</style>
