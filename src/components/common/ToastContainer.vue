<script setup>
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast.js'

// Conteneur global des notifications toast (remplace alert())
const toastStore = useToastStore()

function toneStyle(type) {
  if (type === 'success') {
    return { borderColor: 'var(--grn)', color: 'var(--grn)' }
  }
  if (type === 'error') {
    return { borderColor: 'var(--red)', color: 'var(--red)' }
  }
  if (type === 'warning') {
    return { borderColor: 'var(--yel)', color: 'var(--yel)' }
  }
  return { borderColor: 'var(--cyan)', color: 'var(--cyan)' }
}
</script>

<template>
  <div
    class="fixed top-4 left-1/2 -translate-x-1/2 z-[120] w-[min(420px,calc(100%-24px))] flex flex-col gap-2 pointer-events-none"
    aria-live="polite"
  >
    <TransitionGroup name="oc-toast">
      <div
        v-for="item in toastStore.items"
        :key="item.id"
        class="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl border-2 font-semibold text-sm shadow-xl"
        style="background: rgba(15, 22, 53, 0.96); backdrop-filter: blur(12px);"
        :style="{ borderColor: toneStyle(item.type).borderColor }"
      >
        <CheckCircle2 v-if="item.type === 'success'" :size="18" :style="{ color: toneStyle(item.type).color }" class="shrink-0" />
        <AlertTriangle v-else-if="item.type === 'warning'" :size="18" :style="{ color: toneStyle(item.type).color }" class="shrink-0" />
        <XCircle v-else-if="item.type === 'error'" :size="18" :style="{ color: toneStyle(item.type).color }" class="shrink-0" />
        <Info v-else :size="18" :style="{ color: toneStyle(item.type).color }" class="shrink-0" />

        <span class="flex-1 text-white leading-snug">{{ item.message }}</span>

        <button
          type="button"
          class="opacity-70 hover:opacity-100 cursor-pointer"
          aria-label="Fermer la notification"
          @click="toastStore.remove(item.id)"
        >
          <X :size="16" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
