<script setup>
import { computed } from 'vue'
import { CheckCircle2, XCircle, Zap } from 'lucide-vue-next'
import { usePostsStore } from '@/stores/posts.js'
import { useXpStore } from '@/stores/xp.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { translate } from '@/i18n/index.js'

// Carte interactive de quiz intégrée directement dans le fil
const props = defineProps({
  postId: { type: String, required: true },
  quiz: { type: Object, required: true },
})

const postsStore = usePostsStore()
const xpStore = useXpStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const selectedIndex = computed(() => postsStore.quizAnswers[props.postId])
const hasAnswered = computed(() => selectedIndex.value !== undefined)

function chooseOption(index) {
  requireAuth(async () => {
    const result = postsStore.answerQuiz(props.postId, index)
    if (result.alreadyAnswered) return
    if (result.correct) {
      await xpStore.awardXp(
        'quiz_correct',
        { resourceId: props.postId, answerIndex: index },
        translate('xp.correctQuiz')
      )
      toast.success(translate('post.quizCorrect'))
    } else {
      toast.info(translate('post.quizWrong'))
    }
  })
}

function optionStyle(index) {
  if (!hasAnswered.value) {
    return 'background: var(--s2); border-color: var(--bd); color: var(--tx);'
  }
  if (index === props.quiz.correctIndex) {
    return 'background: rgba(31, 209, 139, 0.16); border-color: var(--grn); color: var(--grn);'
  }
  if (index === selectedIndex.value) {
    return 'background: rgba(255, 59, 92, 0.16); border-color: var(--red); color: var(--red);'
  }
  return 'background: var(--s2); border-color: var(--bd); color: var(--mu); opacity: 0.7;'
}
</script>

<template>
  <div class="rounded-2xl p-4 border-2 grid gap-3" style="background: #0B122E; border-color: var(--bd);">
    <div class="flex items-start justify-between gap-2">
      <p class="font-extrabold text-sm sm:text-base text-white leading-snug">{{ quiz.question }}</p>
      <span
        class="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold"
        style="background: rgba(0, 229, 255, 0.15); color: var(--cyan);"
      >
        <Zap :size="12" /> +{{ quiz.xpReward || 10 }} XP
      </span>
    </div>

    <div class="grid gap-2">
      <button
        v-for="(option, index) in quiz.options"
        :key="index"
        type="button"
        class="w-full text-left px-4 py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-between gap-2 cursor-pointer transition hover:brightness-110"
        :style="optionStyle(index)"
        @click="chooseOption(index)"
      >
        <span>{{ option }}</span>
        <CheckCircle2 v-if="hasAnswered && index === quiz.correctIndex" :size="17" />
        <XCircle v-else-if="hasAnswered && index === selectedIndex" :size="17" />
      </button>
    </div>
  </div>
</template>
