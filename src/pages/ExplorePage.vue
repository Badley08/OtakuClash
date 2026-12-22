<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, Trophy, ExternalLink } from 'lucide-vue-next'
import PostCard from '@/components/posts/PostCard.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { usePostsStore } from '@/stores/posts.js'
import { useToastStore } from '@/stores/toast.js'
import { searchAniListMedia } from '@/services/anilist/client.js'
import { getDemoLeaderboard } from '@/data/demoLoader.js'
import { translate } from '@/i18n/index.js'

// Page Explorer : recherche floue Fuse.js sur les posts + recherche AniList + classement XP
const route = useRoute()
const router = useRouter()
const postsStore = usePostsStore()
const toast = useToastStore()

const leaderboard = getDemoLeaderboard()
const query = ref(String(route.query.q || ''))
const anilistResults = ref([])
const loadingAniList = ref(false)

const matchedPosts = computed(() => postsStore.searchPosts(query.value))

async function runAniListSearch() {
  if (!query.value.trim()) return
  loadingAniList.value = true
  try {
    anilistResults.value = await searchAniListMedia(query.value, 6)
  } catch {
    toast.error('Impossible de charger les œuvres AniList pour le moment.')
  } finally {
    loadingAniList.value = false
  }
}

function handleHashtagClick(tag) {
  query.value = tag
}
</script>

<template>
  <section class="oc-container oc-container-wide grid gap-5">
    <header class="grid gap-1">
      <h1 class="text-2xl font-extrabold text-white">{{ translate('explore.title') }}</h1>
      <p class="text-xs font-semibold" style="color: var(--mu);">Recherche floue rapide (Fuse.js) et catalogue AniList</p>
    </header>

    <form class="flex flex-col sm:flex-row gap-2" @submit.prevent="runAniListSearch">
      <div class="relative flex-1">
        <Search :size="17" class="absolute left-3.5 top-1/2 -translate-y-1/2" style="color: var(--mu);" />
        <input
          v-model="query"
          type="search"
          class="oc-input pl-10"
          :placeholder="translate('explore.searchPlaceholder')"
        />
      </div>
      <button type="submit" class="oc-btn oc-btn-cyan shrink-0" :disabled="loadingAniList">
        {{ loadingAniList ? translate('common.loading') : 'AniList' }}
      </button>
    </form>

    <!-- Hashtags tendances -->
    <div class="flex gap-2 overflow-x-auto oc-no-scrollbar pb-1">
      <button
        v-for="tag in postsStore.popularHashtags"
        :key="tag"
        type="button"
        class="oc-chip"
        :class="{ 'oc-chip-active': query.toLowerCase() === tag }"
        @click="handleHashtagClick(tag)"
      >
        #{{ tag }}
      </button>
    </div>

    <!-- Résultats AniList -->
    <div v-if="anilistResults.length" class="grid gap-3">
      <h2 class="text-base font-extrabold text-white">{{ translate('explore.anilist') }}</h2>
      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <a
          v-for="media in anilistResults"
          :key="media.id"
          :href="media.siteUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="oc-card oc-card-hover p-3 flex gap-3 items-center no-underline"
        >
          <img
            :src="media.coverImage?.medium"
            :alt="media.title?.romaji"
            class="w-14 h-20 object-cover rounded-xl shrink-0"
            loading="lazy"
          />
          <div class="min-w-0 flex-1 grid gap-1">
            <h3 class="text-sm font-extrabold text-white truncate">
              {{ media.title?.english || media.title?.romaji }}
            </h3>
            <p class="text-[11px] font-bold" style="color: var(--cyan);">
              {{ media.type }} · {{ media.seasonYear || '—' }}
            </p>
            <p class="text-[11px] truncate" style="color: var(--mu);">
              {{ (media.genres || []).slice(0, 2).join(', ') }}
            </p>
          </div>
          <ExternalLink :size="15" style="color: var(--mu);" class="shrink-0" />
        </a>
      </div>
    </div>

    <div class="grid lg:grid-cols-[1fr_290px] gap-5 items-start">
      <div class="grid gap-4">
        <h2 class="text-base font-extrabold text-white">{{ translate('explore.posts') }}</h2>
        <PostCard
          v-for="post in matchedPosts"
          :key="post.id"
          :post="post"
          @hashtag="handleHashtagClick"
        />
      </div>

      <!-- Classement XP -->
      <aside class="oc-card p-4 grid gap-3">
        <div class="flex items-center gap-2">
          <Trophy :size="18" style="color: var(--yel);" />
          <h2 class="text-base font-extrabold text-white">{{ translate('explore.leaderboard') }}</h2>
        </div>

        <div class="grid gap-2">
          <div
            v-for="(entry, index) in leaderboard"
            :key="entry.pseudo"
            class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border cursor-pointer hover:brightness-110 transition"
            style="background: var(--s2); border-color: var(--bd);"
            @click="router.push({ name: 'user-profile', params: { pseudo: entry.pseudo } })"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="font-extrabold text-xs w-5 text-center" style="color: var(--cyan);">
                #{{ index + 1 }}
              </span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="font-bold text-sm text-white truncate">{{ entry.pseudo }}</span>
                  <FounderBadge v-if="entry.isFounder" compact />
                </div>
                <span class="text-[11px] font-semibold" style="color: var(--mu);">Nv. {{ entry.level }}</span>
              </div>
            </div>
            <span class="text-xs font-extrabold shrink-0" style="color: var(--yel);">
              {{ entry.xp }} XP
            </span>
          </div>
        </div>
      </aside>
    </div>
  </section>
</template>
