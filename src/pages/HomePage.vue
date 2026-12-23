<script setup>
import { computed, onMounted, ref } from 'vue'
import { Sparkles, LogIn, Globe, X, HelpCircle, Search, Bell, MessageSquareText } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import PostCard from '@/components/posts/PostCard.vue'
import StoriesBar from '@/components/stories/StoriesBar.vue'
import { usePostsStore } from '@/stores/posts.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useSocialStore } from '@/stores/social.js'
import { useAuthStore } from '@/stores/auth.js'
import { useTourStore } from '@/stores/tour.js'
import { translate } from '@/i18n/index.js'

// Page d'accueil : fil ouvert en lecture sans compte (connexion requise pour interagir)
const router = useRouter()
const postsStore = usePostsStore()
const settings = useSettingsStore()
const social = useSocialStore()
const auth = useAuthStore()
const tour = useTourStore()

const TYPE_FILTERS = [
  { id: 'all', label: 'common.all' },
  { id: 'quiz', label: 'post.quiz' },
  { id: 'citation', label: 'post.citation' },
  { id: 'image', label: 'post.image' },
  { id: 'video', label: 'post.video' },
]

const feedMode = ref('forYou') // 'forYou' | 'following'

const feedPosts = computed(() => {
  const base = postsStore.filteredFeed(settings.contentLanguages, social.blockedPseudos)
  if (feedMode.value === 'following') {
    return base.filter((post) => social.isFollowing(post.author?.pseudo))
  }
  return base
})

onMounted(() => {
  if (!postsStore.loaded) {
    postsStore.loadRealPosts()
  }
})

function selectHashtag(tag) {
  postsStore.activeHashtag = postsStore.activeHashtag === tag ? '' : tag
}
</script>

<template>
  <section class="oc-container grid gap-4">
    <!-- En-tête simple (sans barre de navigation dupliquée) -->
    <header class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-xl grid place-items-center shrink-0"
          style="
            background: linear-gradient(135deg, var(--blue), var(--cyan));
            box-shadow: 0 3px 0 var(--blueD);
            color: var(--ink);
          "
        >
          <Sparkles :size="20" :stroke-width="2.5" />
        </div>
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold text-white leading-tight">OtakuClash</h1>
          <p class="text-xs font-semibold" style="color: var(--mu);">{{ translate('home.subtitle') }}</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
          aria-label="Forums"
          title="Forums"
          @click="router.push({ name: 'forums' })"
        >
          <MessageSquareText :size="18" />
        </button>

        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
          aria-label="Notifications"
          title="Notifications"
          @click="router.push({ name: 'notifications' })"
        >
          <Bell :size="18" />
        </button>

        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
          aria-label="Rechercher un utilisateur ou un hashtag"
          title="Rechercher"
          @click="router.push({ name: 'explore', query: { tab: 'users' } })"
        >
          <Search :size="18" />
        </button>

        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd); color: var(--cyan);"
          :aria-label="translate('tour.restart')"
          :title="translate('tour.restart')"
          @click="tour.start(true)"
        >
          <HelpCircle :size="18" />
        </button>

        <button
          v-if="!auth.isAuthenticated"
          type="button"
          class="oc-btn oc-btn-cyan py-2.5 px-4 text-xs sm:text-sm"
          @click="auth.openAuthModal('login')"
        >
          <LogIn :size="15" />
          <span>{{ translate('common.login') }}</span>
        </button>
      </div>
    </header>

    <!-- Bandeau discret pour les visiteurs non connectés -->
    <div
      v-if="!auth.isAuthenticated"
      class="oc-card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      style="background: linear-gradient(135deg, rgba(31, 107, 255, 0.16), rgba(0, 229, 255, 0.08));"
    >
      <p class="text-xs sm:text-sm font-semibold" style="color: var(--tx);">
        {{ translate('common.guestNotice') }}
      </p>
      <button
        type="button"
        class="text-xs font-extrabold underline cursor-pointer"
        style="color: var(--cyan);"
        @click="auth.openAuthModal('signup')"
      >
        {{ translate('common.signup') }}
      </button>
    </div>

    <!-- Onglets Pour toi / Abonnements (repris de otaku-clash.pages.dev) -->
    <div class="grid grid-cols-2 gap-2">
      <button
        type="button"
        class="py-2.5 rounded-xl text-xs font-extrabold cursor-pointer transition"
        :style="
          feedMode === 'forYou'
            ? 'background: var(--s2); color: var(--cyan); box-shadow: inset 0 -3px 0 var(--cyan);'
            : 'background: var(--s1); color: var(--mu);'
        "
        @click="feedMode = 'forYou'"
      >
        Pour toi
      </button>
      <button
        type="button"
        class="py-2.5 rounded-xl text-xs font-extrabold cursor-pointer transition"
        :style="
          feedMode === 'following'
            ? 'background: var(--s2); color: var(--cyan); box-shadow: inset 0 -3px 0 var(--cyan);'
            : 'background: var(--s1); color: var(--mu);'
        "
        @click="feedMode = 'following'"
      >
        Abonnements
      </button>
    </div>

    <!-- Barre de stories temporaires (Instagram Web) -->
    <StoriesBar />

    <!-- Filtres par type de publication + préférence de langue -->
    <div data-tour="feed-filters" class="flex items-center gap-2 overflow-x-auto oc-no-scrollbar pb-1">
      <button
        v-for="filter in TYPE_FILTERS"
        :key="filter.id"
        type="button"
        class="oc-chip"
        :class="{ 'oc-chip-active': postsStore.activeType === filter.id }"
        @click="postsStore.activeType = filter.id"
      >
        {{ translate(filter.label) }}
      </button>

      <button
        v-if="settings.contentLanguages.length > 0"
        type="button"
        class="oc-chip ml-auto"
        :class="{ 'oc-chip-active': postsStore.respectLanguagePrefs }"
        @click="postsStore.respectLanguagePrefs = !postsStore.respectLanguagePrefs"
      >
        <Globe :size="13" />
        <span>
          {{
            postsStore.respectLanguagePrefs
              ? translate('home.filterPrefs')
              : translate('home.filterAllLangs')
          }}
        </span>
      </button>
    </div>

    <!-- Hashtag actif -->
    <div v-if="postsStore.activeHashtag" class="flex items-center gap-2">
      <button type="button" class="oc-chip oc-chip-active" @click="postsStore.activeHashtag = ''">
        #{{ postsStore.activeHashtag }}
        <X :size="13" />
      </button>
    </div>

    <!-- Liste des publications -->
    <div v-if="feedPosts.length" class="grid gap-4">
      <PostCard
        v-for="post in feedPosts"
        :key="post.id"
        :post="post"
        @hashtag="selectHashtag"
      />
    </div>

    <div v-else class="oc-card p-10 text-center grid gap-3 justify-items-center">
      <p class="font-bold text-white">{{ translate('home.empty') }}</p>
      <button
        type="button"
        class="oc-btn oc-btn-ghost text-xs"
        @click="
          postsStore.activeType = 'all';
          postsStore.activeHashtag = '';
          postsStore.respectLanguagePrefs = false;
        "
      >
        {{ translate('home.filterAllLangs') }}
      </button>
    </div>
  </section>
</template>
