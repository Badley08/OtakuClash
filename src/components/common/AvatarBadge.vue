<script setup>
import { computed } from 'vue'
import { getInitials } from '@/utils/formatters.js'

// Avatar circulaire réutilisable avec repli sur les initiales
const props = defineProps({
  name: { type: String, default: 'Otaku' },
  src: { type: String, default: '' },
  size: { type: Number, default: 38 },
})

const initials = computed(() => getInitials(props.name))
const boxStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.max(11, Math.round(props.size * 0.36))}px`,
}))
</script>

<template>
  <div
    class="rounded-full shrink-0 overflow-hidden grid place-items-center font-extrabold border-2"
    :style="boxStyle"
    style="
      border-color: var(--cyan);
      background: linear-gradient(135deg, var(--blue), var(--cyan));
      color: var(--ink);
    "
  >
    <img
      v-if="src"
      :src="src"
      :alt="name"
      class="w-full h-full object-cover"
      loading="lazy"
    />
    <span v-else>{{ initials }}</span>
  </div>
</template>
