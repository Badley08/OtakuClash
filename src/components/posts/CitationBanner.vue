<script setup>
import { computed } from 'vue'
import { Quote } from 'lucide-vue-next'

// Bannière visuelle dédiée aux publications de type Citation
const props = defineProps({
  citation: { type: Object, required: true },
})

const bannerBackground = computed(() => {
  const theme = props.citation?.bannerTheme || 'cobalt'
  if (theme === 'crimson') {
    return 'linear-gradient(135deg, #2B0D24 0%, #6A173B 55%, #172050 100%)'
  }
  if (theme === 'emerald') {
    return 'linear-gradient(135deg, #06282A 0%, #0D6E5C 55%, #0F1635 100%)'
  }
  return 'linear-gradient(135deg, #0B1B4F 0%, #1F6BFF 55%, #009DB3 100%)'
})
</script>

<template>
  <div
    class="relative rounded-2xl p-6 overflow-hidden border-2"
    :style="{ background: bannerBackground, borderColor: 'rgba(255,255,255,0.16)' }"
  >
    <div
      class="absolute -right-8 -top-8 w-36 h-36 rounded-full opacity-15 pointer-events-none"
      style="background: var(--cyan);"
    ></div>
    <Quote :size="26" class="mb-3 opacity-85" style="color: var(--cyan);" />
    <blockquote class="text-white font-bold text-base sm:text-lg leading-relaxed relative z-10">
      « {{ citation.text }} »
    </blockquote>
    <div class="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold relative z-10">
      <span style="color: var(--cyan);">— {{ citation.speaker }}</span>
      <span
        v-if="citation.source"
        class="px-2.5 py-1 rounded-full"
        style="background: rgba(4, 18, 46, 0.72); color: #fff;"
      >
        {{ citation.source }}
      </span>
    </div>
  </div>
</template>
