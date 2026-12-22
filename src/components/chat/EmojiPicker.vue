<script setup>
import { ref } from 'vue'
import { EMOJI_CATEGORIES } from '@/data/emojis.js'

// Sélecteur d'emojis léger pour PC et navigateurs sans sélecteur natif
const emit = defineEmits(['select'])
const activeTab = ref(EMOJI_CATEGORIES[0].id)

function currentItems() {
  return EMOJI_CATEGORIES.find((cat) => cat.id === activeTab.value)?.items || []
}
</script>

<template>
  <div
    class="rounded-2xl border-2 p-2.5 shadow-2xl w-[268px] oc-animate-pop"
    style="background: var(--s1); border-color: var(--bd);"
  >
    <div class="flex gap-1.5 mb-2 pb-2 border-b" style="border-color: var(--bd);">
      <button
        v-for="category in EMOJI_CATEGORIES"
        :key="category.id"
        type="button"
        class="flex-1 py-1.5 rounded-xl text-base cursor-pointer transition"
        :style="
          activeTab === category.id
            ? 'background: var(--s2); box-shadow: inset 0 -2px 0 var(--cyan);'
            : 'opacity: 0.7;'
        "
        @click="activeTab = category.id"
      >
        {{ category.label }}
      </button>
    </div>

    <div class="grid grid-cols-6 gap-1 max-h-44 overflow-y-auto oc-no-scrollbar">
      <button
        v-for="emoji in currentItems()"
        :key="emoji"
        type="button"
        class="h-9 w-9 rounded-lg text-lg grid place-items-center cursor-pointer hover:scale-110 transition"
        style="background: transparent;"
        @click="emit('select', emoji)"
      >
        {{ emoji }}
      </button>
    </div>
  </div>
</template>
