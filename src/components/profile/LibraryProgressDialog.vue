<script setup>
import { ref, watch } from 'vue'
import { X } from 'lucide-vue-next'
import { useLibraryStore } from '@/stores/library.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

const props = defineProps({
  item: { type: Object, default: null },
})
const emit = defineEmits(['close'])
const library = useLibraryStore()
const toast = useToastStore()
const progress = ref(0)
const saving = ref(false)

watch(
  () => props.item,
  (item) => { progress.value = Number(item?.progress) || 0 },
  { immediate: true }
)

function close() {
  if (!saving.value) emit('close')
}

async function save() {
  const item = props.item
  const next = Number(progress.value)
  if (!item || saving.value || !Number.isInteger(next) || next < 0) return
  saving.value = true
  try {
    const result = await library.setProgress(item.mediaId, next)
    toast.success(translate('library.progressSaved', { xp: result.awardedXp }))
    emit('close')
  } catch (error) {
    console.error('[OtakuClash] Erreur modification progression :', error)
    if (error?.code === 'functions/out-of-range' || error?.message === 'progress_exceeds_total') {
      toast.warning(translate('library.progressExceedsTotal', { count: item.maxProgress }))
    } else if (
      error?.code === 'functions/resource-exhausted'
      || error?.message === 'progress_title_limit'
    ) {
      toast.warning(translate('library.progressRateLimit'))
    } else if (
      error?.code === 'functions/failed-precondition'
      || error?.message === 'progress_count_unavailable'
    ) {
      toast.warning(translate('library.progressCountUnavailable'))
    } else if (error?.message === 'progress_count_mismatch') {
      toast.warning(translate('library.progressCountMismatch'))
    } else if (error?.message === 'progress_daily_limit') {
      toast.warning(translate('library.progressDailyLimit'))
    } else if (error?.message === 'progress_cannot_decrease') {
      toast.warning(translate('library.progressCannotDecrease'))
    } else {
      toast.error(translate('err.502Desc'))
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div
    v-if="item"
    class="fixed inset-0 z-[100] grid place-items-center p-4"
    style="background: rgba(3, 8, 24, 0.82);"
    @click.self="close"
    @keydown.esc.prevent="close"
  >
    <section
      class="oc-card w-full max-w-md p-5 grid gap-4"
      role="dialog"
      aria-modal="true"
      :aria-label="translate('library.progressDialogTitle')"
    >
      <header class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-bold uppercase" style="color: var(--cyan);">
            {{ translate('library.progressDialogTitle') }}
          </p>
          <h2 class="mt-1 text-lg font-extrabold text-white truncate">{{ item.title }}</h2>
        </div>
        <button
          type="button"
          class="w-8 h-8 rounded-lg grid place-items-center cursor-pointer shrink-0"
          style="background: var(--s2); color: var(--mu);"
          :aria-label="translate('common.close')"
          :disabled="saving"
          @click="close"
        >
          <X :size="16" />
        </button>
      </header>

      <label class="grid gap-2">
        <span class="text-sm font-bold text-white">
          {{ translate('library.progressQuestion', {
            unit: item.type === 'MANGA'
              ? translate('library.chapterAbbr')
              : translate('library.episodeAbbr'),
          }) }}
        </span>
        <input
          v-model.number="progress"
          type="number"
          min="0"
          :max="item.maxProgress > 0 ? item.maxProgress : undefined"
          step="1"
          inputmode="numeric"
          class="oc-input text-lg font-extrabold"
          :aria-label="translate('library.progressQuestion', {
            unit: item.type === 'MANGA'
              ? translate('library.chapterAbbr')
              : translate('library.episodeAbbr'),
          })"
          @keydown.enter.prevent="save"
        />
      </label>

      <p class="text-xs leading-relaxed" style="color: var(--mu);">
        {{ translate('library.progressRewardInfo') }}
      </p>

      <footer class="flex justify-end gap-2">
        <button type="button" class="oc-btn text-xs" :disabled="saving" @click="close">
          {{ translate('common.cancel') }}
        </button>
        <button
          type="button"
          class="oc-btn oc-btn-cyan text-xs"
          :disabled="saving || !Number.isInteger(progress) || progress < 0"
          @click="save"
        >
          {{ saving ? translate('common.loading') : translate('common.save') }}
        </button>
      </footer>
    </section>
  </div>
</template>
