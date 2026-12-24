<script setup>
import { ref } from 'vue'
import { MessageSquare, Send } from 'lucide-vue-next'
import { useForumsStore } from '@/stores/forums.js'
import { useAuthStore } from '@/stores/auth.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { formatRelativeTime } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Carte modulaire d'un sujet de forum avec réponses dépliables
const props = defineProps({
  topic: { type: Object, required: true },
})

const forums = useForumsStore()
const auth = useAuthStore()
const settings = useSettingsStore()
const { requireAuth } = useAuthGuard()

const expanded = ref(false)
const replyDraft = ref('')

async function toggleReplies() {
  expanded.value = !expanded.value
  if (expanded.value) {
    await forums.loadReplies(props.topic.id)
  }
}

function submitReply() {
  if (!replyDraft.value.trim()) return
  requireAuth(async () => {
    await forums.replyToTopic(props.topic.id, {
      author: auth.displayName,
      text: replyDraft.value,
    })
    replyDraft.value = ''
  })
}
</script>

<template>
  <article class="oc-card p-4 sm:p-5 grid gap-3">
    <div class="flex items-start justify-between gap-2">
      <div class="grid gap-1 min-w-0">
        <span
          class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full w-fit"
          style="background: var(--s2); color: var(--cyan);"
        >
          {{ translate(`forums.category.${topic.category}`) }}
        </span>
        <h3 class="text-base font-extrabold text-white leading-snug">{{ topic.title }}</h3>
        <p class="text-xs font-semibold" style="color: var(--mu);">
          {{ topic.author }} · {{ formatRelativeTime(topic.createdAt, settings.uiLocale) }}
        </p>
      </div>

      <button
        type="button"
        class="oc-btn oc-btn-ghost py-1.5 px-3 text-xs shrink-0"
        @click="toggleReplies"
      >
        <MessageSquare :size="14" />
        <span>{{ topic.replies?.length || topic.repliesCount || 0 }}</span>
      </button>
    </div>

    <p class="text-sm leading-relaxed" style="color: var(--mu);">{{ topic.body }}</p>

    <div v-if="expanded" class="grid gap-2.5 pt-3 border-t" style="border-color: var(--bd);">
      <div
        v-for="reply in topic.replies"
        :key="reply.id"
        class="rounded-xl p-3 text-sm"
        style="background: var(--s2);"
      >
        <span class="font-extrabold text-white mr-2">{{ reply.author }}</span>
        <span style="color: var(--mu);">{{ reply.text }}</span>
      </div>

      <form class="flex items-center gap-2" @submit.prevent="submitReply">
        <input v-model="replyDraft" type="text" class="oc-input py-2 text-xs" :placeholder="translate('forums.replyPlaceholder')" />
        <button type="submit" class="oc-btn oc-btn-cyan py-2 px-3 shrink-0" :aria-label="translate('common.send')">
          <Send :size="14" />
        </button>
      </form>
    </div>
  </article>
</template>
