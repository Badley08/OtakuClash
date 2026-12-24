<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BookOpen, Check, CircleHelp, Heart, MessageCircle, PenLine, Sparkles } from 'lucide-vue-next'
import { fetchTodayXpClaims } from '@/services/firebase/xp.js'
import { useAuthStore } from '@/stores/auth.js'
import { usePostsStore } from '@/stores/posts.js'
import { useXpStore } from '@/stores/xp.js'
import { translate } from '@/i18n/index.js'

const QUESTS_BY_DAY = [
  ['quiz', 'library', 'conversation'],
  ['post', 'support', 'library'],
  ['quiz', 'support', 'conversation'],
  ['post', 'library', 'support'],
]

const QUESTS = {
  quiz: { actions: ['quiz_correct'], icon: CircleHelp, button: 'missions.openQuiz' },
  library: { actions: ['library_add', 'library_progress'], icon: BookOpen, button: 'missions.openLibrary' },
  conversation: { actions: ['comment'], icon: MessageCircle, button: 'missions.openFeed' },
  post: { actions: ['post'], icon: PenLine, button: 'missions.createPost' },
  support: { actions: ['like'], icon: Heart, button: 'missions.openFeed' },
}

const router = useRouter()
const auth = useAuthStore()
const posts = usePostsStore()
const xp = useXpStore()
const claims = ref([])
const loading = ref(false)
const failed = ref(false)
const currentUtcDay = ref(getUtcDay())
let requestId = 0
let dayRefreshTimer

const missions = computed(() => {
  const questIds = QUESTS_BY_DAY[currentUtcDay.value % QUESTS_BY_DAY.length]
  return questIds.map((id) => ({ id, ...QUESTS[id] }))
})

function getUtcDay() {
  const now = new Date()
  return Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000)
}

const completedCount = computed(
  () => missions.value.filter((mission) => isCompleted(mission)).length
)

function isCompleted(mission) {
  return claims.value.some((claim) => mission.actions.includes(claim.action))
}

async function loadClaims(uid) {
  const currentRequest = ++requestId
  claims.value = []
  failed.value = false
  if (!uid) {
    loading.value = false
    return
  }

  loading.value = true
  try {
    const recentClaims = await fetchTodayXpClaims(uid)
    if (currentRequest === requestId) claims.value = recentClaims
  } catch (error) {
    console.error('[OtakuClash] Erreur chargement des missions quotidiennes :', error)
    if (currentRequest === requestId) failed.value = true
  } finally {
    if (currentRequest === requestId) loading.value = false
  }
}

watch(() => auth.user?.uid, (uid) => loadClaims(uid), { immediate: true })
watch(() => xp.totalXp, () => {
  if (auth.user?.uid) loadClaims(auth.user.uid)
})

function scheduleDayRefresh() {
  const now = new Date()
  const nextUtcDay = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  dayRefreshTimer = window.setTimeout(() => {
    currentUtcDay.value = getUtcDay()
    loadClaims(auth.user?.uid)
    scheduleDayRefresh()
  }, Math.max(1000, nextUtcDay - Date.now() + 1000))
}

onMounted(scheduleDayRefresh)
onBeforeUnmount(() => window.clearTimeout(dayRefreshTimer))

async function openMission(mission) {
  if (mission.id === 'library') {
    await router.push({ name: 'library' })
    return
  }
  if (mission.id === 'post') {
    posts.createModalOpen = true
    return
  }

  posts.activeType = mission.id === 'quiz' ? 'quiz' : 'all'
  posts.activeHashtag = ''
  document.getElementById('feed-posts')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <section
    v-if="auth.isAuthenticated"
    class="oc-card p-4 sm:p-5 grid gap-3"
    aria-labelledby="daily-missions-title"
    data-tip="daily-missions"
  >
    <header class="flex items-start justify-between gap-3">
      <div class="grid gap-1">
        <h2 id="daily-missions-title" class="text-base font-extrabold text-white flex items-center gap-2">
          <Sparkles :size="17" style="color: var(--cyan);" />
          {{ translate('missions.title') }}
        </h2>
        <p class="text-xs leading-relaxed" style="color: var(--mu);">
          {{ translate('missions.subtitle') }}
        </p>
      </div>
      <span class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold"
        style="background: var(--s2); color: var(--cyan);">
        {{ completedCount }}/{{ missions.length }}
      </span>
    </header>

    <p class="text-[11px] leading-relaxed" style="color: var(--mu);">
      {{ translate('missions.noPressure') }}
    </p>

    <p v-if="loading" class="text-xs font-semibold" style="color: var(--mu);">
      {{ translate('missions.loading') }}
    </p>
    <div v-else-if="failed" class="flex items-center justify-between gap-3 rounded-xl p-3"
      style="background: var(--s2);">
      <span class="text-xs" style="color: var(--mu);">{{ translate('missions.error') }}</span>
      <button type="button" class="text-xs font-extrabold cursor-pointer" style="color: var(--cyan);"
        @click="loadClaims(auth.user?.uid)">
        {{ translate('missions.retry') }}
      </button>
    </div>

    <div v-else class="grid gap-2 sm:grid-cols-3">
      <article
        v-for="mission in missions"
        :key="mission.id"
        class="rounded-xl p-3 grid content-start gap-2 border"
        :style="{
          background: 'var(--s2)',
          borderColor: isCompleted(mission) ? 'var(--cyan)' : 'var(--bd)',
        }"
      >
        <div class="flex items-center gap-2">
          <component :is="mission.icon" :size="16"
            :style="{ color: isCompleted(mission) ? 'var(--cyan)' : 'var(--mu)' }" />
          <h3 class="text-xs font-extrabold text-white">{{ translate(`missions.${mission.id}.title`) }}</h3>
          <Check v-if="isCompleted(mission)" :size="15" class="ml-auto" style="color: var(--cyan);" />
        </div>
        <p class="text-[11px] leading-relaxed flex-1" style="color: var(--mu);">
          {{ translate(`missions.${mission.id}.description`) }}
        </p>
        <button
          v-if="!isCompleted(mission)"
          type="button"
          class="text-left text-[11px] font-extrabold cursor-pointer"
          style="color: var(--cyan);"
          @click="openMission(mission)"
        >
          {{ translate(mission.button) }} →
        </button>
        <span v-else class="text-[11px] font-bold" style="color: var(--cyan);">
          {{ translate('missions.complete') }}
        </span>
      </article>
    </div>
  </section>
</template>
