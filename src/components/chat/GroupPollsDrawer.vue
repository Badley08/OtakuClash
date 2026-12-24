<script setup>
import { ref } from 'vue'
import { BarChart3, Plus, Trash2, X } from 'lucide-vue-next'
import { useChatsStore } from '@/stores/chats.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

// Sondages communautaires dans les groupes (repris proprement du concept d'otaku-clash.pages.dev)
const props = defineProps({
  isAdmin: { type: Boolean, default: false },
})

const chats = useChatsStore()
const auth = useAuthStore()
const toast = useToastStore()

const open = ref(false)
const creating = ref(false)
const question = ref('')
const options = ref(['', ''])

const currentUid = () => auth.user?.uid || ''

function addOption() {
  if (options.value.length < 5) options.value.push('')
}

function submitPoll() {
  const cleanOpts = options.value.map((o) => o.trim()).filter(Boolean)
  if (!question.value.trim() || cleanOpts.length < 2) {
    toast.warning(translate('polls.questionRequired'))
    return
  }
  chats.createPoll({
    question: question.value.trim(),
    options: cleanOpts,
    author: auth.displayName,
  })
  question.value = ''
  options.value = ['', '']
  creating.value = false
  toast.success(translate('polls.published'))
}

function totalVotes(poll) {
  return Object.values(poll.votes || {}).reduce(
    (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
    0
  )
}

function percentFor(poll, index) {
  const total = totalVotes(poll)
  if (!total) return 0
  const count = Array.isArray(poll.votes?.[index]) ? poll.votes[index].length : 0
  return Math.round((count / total) * 100)
}

function hasVoted(poll, index) {
  const uid = currentUid()
  return Boolean(uid && Array.isArray(poll.votes?.[index]) && poll.votes[index].includes(uid))
}
</script>

<template>
  <div>
    <button
      type="button"
      class="oc-btn oc-btn-ghost py-1.5 px-2.5 text-[11px] shrink-0"
      :title="translate('polls.groupPolls')"
      @click="open = true"
    >
      <BarChart3 :size="14" style="color: var(--cyan);" />
      <span>{{ translate('polls.title') }}</span>
    </button>

    <div
      v-if="open && chats.activeGroup"
      class="fixed inset-0 z-[115] flex items-center justify-center p-4"
      style="background: rgba(3, 6, 21, 0.82); backdrop-filter: blur(8px);"
      @click.self="open = false"
    >
      <div class="oc-card w-full max-w-md max-h-[85vh] overflow-y-auto p-5 grid gap-4 oc-animate-pop">
        <header class="flex items-center justify-between gap-2">
          <h2 class="text-lg font-extrabold text-white flex items-center gap-2">
            <BarChart3 :size="18" style="color: var(--cyan);" />
            <span>{{ translate('polls.title') }}</span>
          </h2>
          <div class="flex items-center gap-2">
            <button v-if="isAdmin" type="button" class="oc-btn oc-btn-cyan py-1.5 px-3 text-xs" @click="creating = !creating">
              <Plus :size="13" />
              <span>{{ translate('polls.new') }}</span>
            </button>
            <button
              type="button"
              class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer border-2"
              style="background: var(--s2); border-color: var(--bd);"
              @click="open = false"
            >
              <X :size="16" />
            </button>
          </div>
        </header>

        <form v-if="creating" class="grid gap-2.5 p-3 rounded-xl border" style="background: var(--bg); border-color: var(--bd);" @submit.prevent="submitPoll">
          <input v-model="question" type="text" class="oc-input text-xs" :placeholder="translate('polls.questionPlaceholder')" required />
          <input
            v-for="(_, idx) in options"
            :key="idx"
            v-model="options[idx]"
            type="text"
            class="oc-input py-2 text-xs"
            :placeholder="translate('polls.optionNumber', { number: idx + 1 })"
          />
          <div class="flex items-center justify-between gap-2">
            <button type="button" class="text-xs font-bold underline cursor-pointer" style="color: var(--cyan);" @click="addOption">
              {{ translate('polls.addOption') }}
            </button>
            <button type="submit" class="oc-btn oc-btn-cyan py-1.5 px-3 text-xs">{{ translate('common.publish') }}</button>
          </div>
        </form>

        <div v-if="chats.activeGroup.polls?.length" class="grid gap-3">
          <div
            v-for="poll in chats.activeGroup.polls"
            :key="poll.id"
            class="rounded-xl p-3.5 border grid gap-2"
            style="background: var(--s2); border-color: var(--bd);"
          >
            <div class="flex items-start justify-between gap-2">
              <p class="font-extrabold text-sm text-white">{{ poll.question }}</p>
              <button
                v-if="isAdmin"
                type="button"
                class="p-1 cursor-pointer opacity-75 hover:opacity-100"
                style="color: var(--red);"
                @click="chats.deletePoll(poll.id)"
              >
                <Trash2 :size="13" />
              </button>
            </div>

            <div class="grid gap-1.5">
              <button
                v-for="(label, idx) in poll.options"
                :key="idx"
                type="button"
                class="relative w-full text-left px-3 py-2 rounded-xl border overflow-hidden cursor-pointer text-xs font-bold"
                :style="hasVoted(poll, idx) ? 'border-color: var(--cyan); background: var(--bg);' : 'border-color: var(--bd); background: var(--bg);'"
                @click="chats.votePoll(poll.id, idx, currentUid())"
              >
                <span
                  class="absolute inset-y-0 left-0 opacity-25 transition-all"
                  :style="{ width: `${percentFor(poll, idx)}%`, background: 'var(--cyan)' }"
                ></span>
                <span class="relative z-10 flex justify-between gap-2">
                  <span class="text-white">{{ label }}</span>
                  <span style="color: var(--cyan);">{{ percentFor(poll, idx) }}%</span>
                </span>
              </button>
            </div>

            <p class="text-[11px] font-semibold" style="color: var(--mu);">{{ translate('polls.votes', { count: totalVotes(poll) }) }}</p>
          </div>
        </div>

        <p v-else class="text-xs text-center py-6 font-semibold" style="color: var(--mu);">
          {{ translate('polls.empty') }}
        </p>
      </div>
    </div>
  </div>
</template>
