<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-vue-next'
import { useTourStore } from '@/stores/tour.js'
import { translate } from '@/i18n/index.js'

// Guide interactif avec projecteur lumineux (spotlight) et bulle adaptative mobile/PC
const tour = useTourStore()
const router = useRouter()

const targetRect = ref(null)
const viewportWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 1024)
const viewportHeight = ref(typeof window !== 'undefined' ? window.innerHeight : 768)

function syncViewport() {
  viewportWidth.value = window.innerWidth
  viewportHeight.value = window.innerHeight
  measureTarget()
}

function measureTarget() {
  if (!tour.isOpen || !tour.currentStep) {
    targetRect.value = null
    return
  }
  const el = document.querySelector(tour.currentStep.selector)
  if (!el) {
    targetRect.value = null
    return
  }
  const rect = el.getBoundingClientRect()
  const padding = 6
  targetRect.value = {
    top: Math.max(8, rect.top - padding),
    left: Math.max(8, rect.left - padding),
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
    bottom: rect.bottom + padding,
    centerX: rect.left + rect.width / 2,
  }
}

watch(
  () => [tour.isOpen, tour.stepIndex],
  async ([open]) => {
    if (!open) return
    const targetRoute = tour.currentStep?.route
    if (targetRoute && router.currentRoute.value.name !== targetRoute) {
      await router.push({ name: targetRoute })
    }
    await nextTick()
    setTimeout(measureTarget, 80)
  },
  { immediate: true }
)

onMounted(() => {
  window.addEventListener('resize', syncViewport)
  window.addEventListener('scroll', measureTarget, true)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncViewport)
  window.removeEventListener('scroll', measureTarget, true)
})

const spotlightStyle = computed(() => {
  if (!targetRect.value) return {}
  return {
    top: `${targetRect.value.top}px`,
    left: `${targetRect.value.left}px`,
    width: `${targetRect.value.width}px`,
    height: `${targetRect.value.height}px`,
    boxShadow: '0 0 0 9999px rgba(3, 6, 21, 0.78), 0 0 0 3px #00E5FF, 0 0 28px rgba(0, 229, 255, 0.45)',
  }
})

const tooltipStyle = computed(() => {
  const cardWidth = Math.min(340, viewportWidth.value - 28)
  if (!targetRect.value) {
    return {
      width: `${cardWidth}px`,
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
    }
  }

  const placeAbove = targetRect.value.top > viewportHeight.value * 0.55
  const idealLeft = targetRect.value.centerX - cardWidth / 2
  const clampedLeft = Math.max(14, Math.min(viewportWidth.value - cardWidth - 14, idealLeft))

  if (placeAbove) {
    const bottomGap = viewportHeight.value - targetRect.value.top + 16
    return {
      width: `${cardWidth}px`,
      left: `${clampedLeft}px`,
      bottom: `${Math.max(16, bottomGap)}px`,
    }
  }

  const topPos = Math.min(viewportHeight.value - 220, targetRect.value.bottom + 16)
  return {
    width: `${cardWidth}px`,
    left: `${clampedLeft}px`,
    top: `${Math.max(16, topPos)}px`,
  }
})

const progressPercent = computed(() =>
  Math.round(((tour.stepIndex + 1) / tour.totalSteps) * 100)
)
</script>

<template>
  <Teleport to="body">
    <Transition name="oc-modal">
      <div
        v-if="tour.isOpen && tour.currentStep"
        class="fixed inset-0 z-[130]"
        role="dialog"
        aria-modal="true"
      >
        <!-- Fond sombre sans cible si l'élément n'est pas trouvé -->
        <div
          v-if="!targetRect"
          class="fixed inset-0"
          style="background: rgba(3, 6, 21, 0.78);"
          @click="tour.finish()"
        ></div>

        <!-- Découpe lumineuse autour de l'élément ciblé -->
        <div
          v-else
          class="fixed rounded-2xl pointer-events-none transition-all duration-300 ease-out"
          :style="spotlightStyle"
        ></div>

        <!-- Bulle interactive -->
        <div
          class="fixed z-[135] oc-card p-5 grid gap-3.5 transition-all duration-300 ease-out oc-animate-pop"
          :style="tooltipStyle"
          style="border-color: var(--cyan); box-shadow: 0 10px 34px rgba(0, 0, 0, 0.65), 0 5px 0 rgba(0, 157, 179, 0.45);"
        >
          <div class="flex items-center justify-between gap-2">
            <span
              class="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full"
              style="background: rgba(0, 229, 255, 0.14); color: var(--cyan);"
            >
              <Sparkles :size="12" />
              {{ tour.stepIndex + 1 }} / {{ tour.totalSteps }}
            </span>

            <button
              type="button"
              class="w-7 h-7 rounded-lg grid place-items-center opacity-75 hover:opacity-100 cursor-pointer"
              style="background: var(--s2);"
              :aria-label="translate('tour.skip')"
              @click="tour.finish()"
            >
              <X :size="14" />
            </button>
          </div>

          <!-- Barre de progression -->
          <div class="w-full h-1.5 rounded-full overflow-hidden" style="background: var(--s2);">
            <div
              class="h-full rounded-full transition-all duration-300"
              :style="{
                width: `${progressPercent}%`,
                background: 'linear-gradient(90deg, var(--blue), var(--cyan))',
              }"
            ></div>
          </div>

          <div class="grid gap-1">
            <h3 class="text-base font-extrabold text-white">{{ translate(tour.currentStep.titleKey) }}</h3>
            <p class="text-xs sm:text-sm leading-relaxed" style="color: var(--mu);">
              {{ translate(tour.currentStep.descKey) }}
            </p>
          </div>

          <div class="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              class="text-xs font-bold cursor-pointer opacity-80 hover:opacity-100"
              style="color: var(--mu);"
              @click="tour.finish()"
            >
              {{ translate('tour.skip') }}
            </button>

            <div class="flex items-center gap-2">
              <button
                v-if="!tour.isFirst"
                type="button"
                class="oc-btn oc-btn-ghost py-2 px-3 text-xs"
                @click="tour.prev()"
              >
                <ArrowLeft :size="14" />
                <span>{{ translate('common.back') }}</span>
              </button>
              <button
                type="button"
                class="oc-btn oc-btn-cyan py-2 px-3.5 text-xs"
                @click="tour.next()"
              >
                <span>{{ tour.isLast ? translate('tour.done') : translate('tour.next') }}</span>
                <ArrowRight v-if="!tour.isLast" :size="14" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
