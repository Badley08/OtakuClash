<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Search,
  Trophy,
  ExternalLink,
  Users,
  Hash,
  FileText,
  Sparkles,
  UserPlus,
  UserCheck,
  Plus,
  Check,
} from 'lucide-vue-next'
import PostCard from '@/components/posts/PostCard.vue'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import { usePostsStore } from '@/stores/posts.js'
import { useSocialStore } from '@/stores/social.js'
import { useAuthStore } from '@/stores/auth.js'
import { useLibraryStore } from '@/stores/library.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { fuzzySearchItems } from '@/services/search/fuzzy.js'
import { searchAniListMedia } from '@/services/anilist/client.js'
import { translate } from '@/i18n/index.js'

// Explorer complet : recherche floue Fuse.js (utilisateurs, publications, hashtags) et AniList
const route = useRoute()
const router = useRouter()
const postsStore = usePostsStore()
const social = useSocialStore()
const auth = useAuthStore()
const library = useLibraryStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

// Liste fusionnée : vrais utilisateurs Firestore + compte connecté s'il est public
const searchableUsers = computed(() => {
  const byUid = new Map()
  for (const member of social.users) {
    if (member.uid) byUid.set(member.uid, member)
  }
  if (auth.user?.uid && auth.profile?.pseudo && auth.profile?.isPrivate !== true) {
    if (!byUid.has(auth.user.uid)) {
      byUid.set(auth.user.uid, {
        uid: auth.user.uid,
        pseudo: auth.profile.pseudo,
        email: auth.user.email || '',
        avatarUrl: auth.profile.avatarUrl || auth.user.photoURL || '',
        bio: auth.profile.bio || '',
        xp: auth.profile.xp || 0,
        level: auth.profile.level || 1,
        followers: auth.profile.followers || 0,
        isFounder: auth.isFounder,
      })
    }
  }
  return Array.from(byUid.values())
})

const leaderboard = computed(() =>
  [...searchableUsers.value]
    .sort((a, b) => (b.xp || 0) - (a.xp || 0))
    .slice(0, 10)
)
const query = ref(String(route.query.q || ''))
const activeTab = ref(String(route.query.tab || 'all')) // 'all' | 'users' | 'posts' | 'hashtags' | 'anilist'
const anilistResults = ref([])
const loadingAniList = ref(false)

onMounted(() => {
  social.loadRealUsers()
})

watch(
  () => route.query.q,
  (nextQuery) => {
    if (nextQuery !== undefined) {
      query.value = String(nextQuery || '')
    }
  }
)

const matchedUsers = computed(() =>
  fuzzySearchItems(searchableUsers.value, query.value, ['pseudo', 'bio', 'favoriteWorks'])
)

const matchedPosts = computed(() =>
  postsStore
    .searchPosts(query.value)
    .filter((post) => !social.blockedPseudos.includes(post.author?.pseudo))
)

const hashtagStats = computed(() => {
  const counts = new Map()
  for (const post of postsStore.posts) {
    if (social.blockedPseudos.includes(post.author?.pseudo)) continue
    for (const tag of post.hashtags || []) {
      counts.set(tag, (counts.get(tag) || 0) + 1)
    }
  }
  const allTags = Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)

  return fuzzySearchItems(allTags, query.value, ['tag'])
})

async function runAniListSearch() {
  if (!query.value.trim()) {
    toast.warning('Écris un titre d’anime ou de manga à rechercher.')
    return
  }
  loadingAniList.value = true
  try {
    anilistResults.value = await searchAniListMedia(query.value, 6)
    if (activeTab.value === 'all' || activeTab.value === 'users' || activeTab.value === 'posts') {
      activeTab.value = 'anilist'
    }
  } catch (error) {
    console.error('[OtakuClash] Erreur AniList :', error)
    toast.error(translate('err.502Desc'))
  } finally {
    loadingAniList.value = false
  }
}

function isCurrentUser(member) {
  if (auth.user?.uid && member.uid === auth.user.uid) return true
  if (auth.isAuthenticated && String(member.pseudo || '').toLowerCase() === String(auth.displayName || '').toLowerCase()) {
    return true
  }
  return false
}

function handleFollowUser(member) {
  requireAuth(() => {
    if (isCurrentUser(member)) {
      toast.warning('Tu ne peux pas t’abonner à ton propre compte.')
      return
    }
    const nowFollowing = social.toggleFollow(member.pseudo, member.uid)
    toast.success(nowFollowing ? `Tu suis maintenant ${member.pseudo}.` : `Désabonné de ${member.pseudo}.`)
  })
}

function addMediaToLibrary(media) {
  requireAuth(async () => {
    await library.addOrUpdateMedia(media, 'planned')
    toast.success(`${media.title?.english || media.title?.romaji} ajouté à ta bibliothèque.`)
  })
}

function openUser(pseudo) {
  router.push({ name: 'user-profile', params: { pseudo } })
}

function selectHashtag(tag) {
  query.value = tag
  activeTab.value = 'posts'
}

const TABS = [
  { id: 'all', label: 'Tout', icon: Sparkles },
  { id: 'users', label: 'Utilisateurs', icon: Users },
  { id: 'posts', label: 'Publications', icon: FileText },
  { id: 'hashtags', label: 'Hashtags', icon: Hash },
  { id: 'anilist', label: 'AniList', icon: Search },
]
</script>

<template>
  <section class="oc-container oc-container-wide grid gap-5">
    <header class="grid gap-1">
      <h1 class="text-2xl font-extrabold text-white">{{ translate('explore.title') }}</h1>
      <p class="text-xs font-semibold" style="color: var(--mu);">
        Recherche instantanée d’utilisateurs, hashtags, publications et œuvres AniList
      </p>
    </header>

    <!-- Barre de recherche principale -->
    <form class="flex flex-col sm:flex-row gap-2" @submit.prevent="runAniListSearch">
      <div class="relative flex-1">
        <Search :size="17" class="absolute left-3.5 top-1/2 -translate-y-1/2" style="color: var(--mu);" />
        <input
          v-model="query"
          type="search"
          class="oc-input pl-10"
          placeholder="Chercher @utilisateur, #hashtag, publication ou anime/manga…"
        />
      </div>
      <button type="submit" class="oc-btn oc-btn-cyan shrink-0" :disabled="loadingAniList">
        {{ loadingAniList ? translate('common.loading') : 'Rechercher AniList' }}
      </button>
    </form>

    <!-- Onglets de recherche -->
    <div class="flex gap-2 overflow-x-auto oc-no-scrollbar pb-1">
      <button
        v-for="tab in TABS"
        :key="tab.id"
        type="button"
        class="oc-chip"
        :class="{ 'oc-chip-active': activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        <component :is="tab.icon" :size="14" />
        <span>{{ tab.label }}</span>
        <span
          v-if="tab.id === 'users'"
          class="text-[10px] font-extrabold opacity-80"
        >
          ({{ matchedUsers.length }})
        </span>
        <span
          v-else-if="tab.id === 'posts'"
          class="text-[10px] font-extrabold opacity-80"
        >
          ({{ matchedPosts.length }})
        </span>
        <span
          v-else-if="tab.id === 'hashtags'"
          class="text-[10px] font-extrabold opacity-80"
        >
          ({{ hashtagStats.length }})
        </span>
      </button>
    </div>

    <div class="grid lg:grid-cols-[1fr_290px] gap-5 items-start">
      <div class="grid gap-5 min-w-0">
        <!-- UTILISATEURS -->
        <section v-if="activeTab === 'all' || activeTab === 'users'" class="grid gap-3">
          <h2 class="text-base font-extrabold text-white flex items-center gap-2">
            <Users :size="17" style="color: var(--cyan);" />
            <span>Utilisateurs ({{ matchedUsers.length }})</span>
          </h2>

          <div v-if="matchedUsers.length" class="grid sm:grid-cols-2 gap-3">
            <div
              v-for="member in matchedUsers"
              :key="member.uid || member.pseudo"
              class="oc-card oc-card-hover p-3.5 flex items-center gap-3"
            >
              <button
                type="button"
                class="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                @click="openUser(member.pseudo)"
              >
                <AvatarBadge :name="member.pseudo" :src="member.avatarUrl || ''" :size="44" />
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-extrabold text-sm text-white truncate">{{ member.pseudo }}</span>
                    <FounderBadge v-if="member.isFounder" compact />
                  </div>
                  <p class="text-xs truncate" style="color: var(--mu);">
                    {{ member.bio || `Nv. ${member.level || 1}` }}
                  </p>
                  <p class="text-[11px] font-bold mt-0.5" style="color: var(--cyan);">
                    {{ member.followers || 0 }} {{ translate('ig.followers').toLowerCase() }}
                  </p>
                </div>
              </button>

              <button
                v-if="!isCurrentUser(member) && !social.isBlocked(member.pseudo)"
                type="button"
                class="oc-btn py-1.5 px-3 text-[11px] shrink-0"
                :class="social.isFollowing(member.pseudo) ? 'oc-btn-ghost' : 'oc-btn-cyan'"
                @click="handleFollowUser(member)"
              >
                <UserCheck v-if="social.isFollowing(member.pseudo)" :size="13" />
                <UserPlus v-else :size="13" />
                <span>{{ social.isFollowing(member.pseudo) ? translate('ig.following') : translate('ig.follow') }}</span>
              </button>
              <span
                v-else-if="isCurrentUser(member)"
                class="text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0"
                style="background: var(--s2); color: var(--cyan);"
              >
                Toi
              </span>
            </div>
          </div>

          <p v-else class="oc-card p-6 text-center text-sm font-semibold" style="color: var(--mu);">
            Aucun utilisateur trouvé pour « {{ query }} ».
          </p>
        </section>

        <!-- HASHTAGS -->
        <section v-if="activeTab === 'all' || activeTab === 'hashtags'" class="grid gap-3">
          <h2 class="text-base font-extrabold text-white flex items-center gap-2">
            <Hash :size="17" style="color: var(--cyan);" />
            <span>Hashtags ({{ hashtagStats.length }})</span>
          </h2>

          <div v-if="hashtagStats.length" class="flex flex-wrap gap-2">
            <button
              v-for="item in hashtagStats"
              :key="item.tag"
              type="button"
              class="oc-chip"
              :class="{ 'oc-chip-active': query.toLowerCase() === item.tag }"
              @click="selectHashtag(item.tag)"
            >
              <span>#{{ item.tag }}</span>
              <span class="opacity-70 text-[11px]">{{ item.count }}</span>
            </button>
          </div>

          <p v-else class="oc-card p-6 text-center text-sm font-semibold" style="color: var(--mu);">
            Aucun hashtag trouvé.
          </p>
        </section>

        <!-- ANILIST -->
        <section v-if="activeTab === 'anilist' || (activeTab === 'all' && anilistResults.length)" class="grid gap-3">
          <h2 class="text-base font-extrabold text-white">{{ translate('explore.anilist') }}</h2>

          <div v-if="anilistResults.length" class="grid sm:grid-cols-2 gap-3">
            <div
              v-for="media in anilistResults"
              :key="media.id"
              class="oc-card oc-card-hover p-3 flex gap-3 items-center"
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
                <div class="flex items-center gap-3 pt-0.5">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 text-[11px] font-extrabold cursor-pointer"
                    :style="{ color: library.hasMedia(media.id) ? 'var(--grn)' : 'var(--cyan)' }"
                    @click="addMediaToLibrary(media)"
                  >
                    <Check v-if="library.hasMedia(media.id)" :size="12" />
                    <Plus v-else :size="12" />
                    <span>{{ library.hasMedia(media.id) ? 'Dans ta liste' : 'Ajouter' }}</span>
                  </button>
                  <a
                    :href="media.siteUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1 text-[11px] font-bold no-underline"
                    style="color: var(--mu);"
                  >
                    <ExternalLink :size="12" />
                    <span>AniList</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <p v-else class="oc-card p-6 text-center text-sm font-semibold" style="color: var(--mu);">
            Tape le nom d’un anime ou manga puis clique sur « Rechercher AniList ».
          </p>
        </section>

        <!-- PUBLICATIONS -->
        <section v-if="activeTab === 'all' || activeTab === 'posts'" class="grid gap-4">
          <h2 class="text-base font-extrabold text-white flex items-center gap-2">
            <FileText :size="17" style="color: var(--cyan);" />
            <span>{{ translate('explore.posts') }} ({{ matchedPosts.length }})</span>
          </h2>

          <template v-if="matchedPosts.length">
            <PostCard
              v-for="post in matchedPosts"
              :key="post.id"
              :post="post"
              @hashtag="selectHashtag"
            />
          </template>

          <p v-else class="oc-card p-6 text-center text-sm font-semibold" style="color: var(--mu);">
            Aucune publication trouvée pour « {{ query }} ».
          </p>
        </section>
      </div>

      <!-- Classement XP -->
      <aside v-if="leaderboard.length" class="oc-card p-4 grid gap-3">
        <div class="flex items-center gap-2">
          <Trophy :size="18" style="color: var(--yel);" />
          <h2 class="text-base font-extrabold text-white">{{ translate('explore.leaderboard') }}</h2>
        </div>

        <div class="grid gap-2">
          <button
            v-for="(entry, index) in leaderboard"
            :key="entry.pseudo"
            type="button"
            class="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border cursor-pointer hover:brightness-110 transition"
            style="background: var(--s2); border-color: var(--bd);"
            @click="openUser(entry.pseudo)"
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
                <span class="text-[11px] font-semibold" style="color: var(--mu);">Nv. {{ entry.level || 1 }}</span>
              </div>
            </div>
            <span class="text-xs font-extrabold shrink-0" style="color: var(--yel);">
              {{ entry.xp || 0 }} XP
            </span>
          </button>
        </div>
      </aside>
    </div>
  </section>
</template>
