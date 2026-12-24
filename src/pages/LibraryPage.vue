<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowLeft,
  BookOpen,
  Search,
  Star,
  Plus,
  Trash2,
  ExternalLink,
  Check,
  LogIn,
} from 'lucide-vue-next'
import { LIBRARY_STATUSES, getStatusLabel, useLibraryStore } from '@/stores/library.js'
import LibraryProgressDialog from '@/components/profile/LibraryProgressDialog.vue'
import ComicLoader from '@/components/common/ComicLoader.vue'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { searchAniListMedia } from '@/services/anilist/client.js'
import { translate } from '@/i18n/index.js'

// Bibliothèque personnelle AniList (anime & manga, 6 statuts, favoris, progression et stats)
const router = useRouter()
const library = useLibraryStore()
const auth = useAuthStore()
const toast = useToastStore()

const typeFilter = ref('ALL') // 'ALL' | 'ANIME' | 'MANGA'
const statusFilter = ref('all') // 'all' | 'favorites' | status id
const searchQuery = ref('')
const searchResults = ref([])
const searching = ref(false)
const progressItem = ref(null)

onMounted(() => {
  if (auth.user?.uid) {
    library.loadLibrary(auth.user.uid)
  }
})

const filteredItems = computed(() => {
  return library.items.filter((item) => {
    if (typeFilter.value !== 'ALL' && item.type !== typeFilter.value) return false
    if (statusFilter.value === 'favorites' && !item.favorite) return false
    if (statusFilter.value !== 'all' && statusFilter.value !== 'favorites' && item.status !== statusFilter.value) {
      return false
    }
    return true
  })
})

async function handleSearch() {
  if (!searchQuery.value.trim()) return
  searching.value = true
  try {
    searchResults.value = await searchAniListMedia(searchQuery.value, 6)
  } catch (error) {
    console.error('[OtakuClash] Erreur recherche AniList :', error)
    toast.error(translate('err.502Desc'))
  } finally {
    searching.value = false
  }
}

async function addFromSearch(media) {
  try {
    const alreadyAdded = library.hasMedia(media.id)
    const entry = await library.addOrUpdateMedia(media, 'planned')
    toast.success(translate('explore.addedToLibrary', { title: media.title?.english || media.title?.romaji }))
    if (!alreadyAdded) progressItem.value = entry
  } catch (error) {
    console.error('[OtakuClash] Erreur vérification AniList :', error)
    toast.error(translate('err.502Desc'))
  }
}

async function handleRemove(item) {
  await library.removeEntry(item.mediaId)
  toast.info(translate('library.removed', { title: item.title }))
}

function openProgressDialog(item) {
  progressItem.value = item
}

</script>

<template>
  <section class="oc-container oc-container-wide grid gap-5">
    <header class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd);"
          @click="router.push({ name: 'profile' })"
        >
          <ArrowLeft :size="18" />
        </button>
        <div>
          <h1 class="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
            <BookOpen :size="20" style="color: var(--cyan);" />
            <span>{{ translate('library.title') }}</span>
          </h1>
          <p class="text-xs font-semibold" style="color: var(--mu);">
            {{ translate('library.subtitle') }}
          </p>
        </div>
      </div>
    </header>

    <!-- Invité : invitation à se connecter -->
    <div v-if="!auth.isAuthenticated" class="oc-card p-8 text-center grid gap-4 justify-items-center">
      <BookOpen :size="36" style="color: var(--cyan);" />
      <p class="font-extrabold text-white">{{ translate('library.loginRequired') }}</p>
      <p class="text-xs max-w-sm" style="color: var(--mu);">
        {{ translate('library.loginDescription') }}
      </p>
      <button type="button" class="oc-btn oc-btn-cyan" @click="auth.openAuthModal('login')">
        <LogIn :size="16" />
        <span>{{ translate('common.login') }}</span>
      </button>
    </div>

    <template v-else>
      <!-- Statistiques personnelles -->
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div class="oc-card p-3 text-center">
          <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('library.total') }}</p>
          <p class="text-xl font-extrabold text-white">{{ library.stats.total }}</p>
        </div>
        <div class="oc-card p-3 text-center">
          <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('library.inProgress') }}</p>
          <p class="text-xl font-extrabold" style="color: var(--cyan);">{{ library.stats.active }}</p>
        </div>
        <div class="oc-card p-3 text-center">
          <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('library.completed') }}</p>
          <p class="text-xl font-extrabold" style="color: var(--grn);">{{ library.stats.completed }}</p>
        </div>
        <div class="oc-card p-3 text-center">
          <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('library.favorites') }}</p>
          <p class="text-xl font-extrabold" style="color: var(--yel);">{{ library.stats.favorites }}</p>
        </div>
        <div class="oc-card p-3 text-center col-span-2 sm:col-span-1">
          <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('library.episodesChapters') }}</p>
          <p class="text-xl font-extrabold text-white">{{ library.stats.totalProgress }}</p>
        </div>
      </div>

      <!-- Ajout rapide via AniList -->
      <div class="oc-card p-4 grid gap-3">
        <form data-tip="library-search" class="flex flex-col sm:flex-row gap-2" @submit.prevent="handleSearch">
          <div class="relative flex-1">
            <Search :size="16" class="absolute left-3.5 top-1/2 -translate-y-1/2" style="color: var(--mu);" />
            <input
              v-model="searchQuery"
              type="search"
              class="oc-input pl-10 text-sm"
              :placeholder="translate('library.searchPlaceholder')"
            />
          </div>
          <button type="submit" class="oc-btn oc-btn-cyan text-sm shrink-0" :disabled="searching">
            {{ searching ? translate('common.loading') : translate('common.searchButton') }}
          </button>
        </form>

        <div v-if="searchResults.length" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div
            v-for="media in searchResults"
            :key="media.id"
            class="rounded-xl p-2.5 border flex gap-2.5 items-center"
            style="background: var(--s2); border-color: var(--bd);"
          >
            <img
              :src="media.coverImage?.medium"
              :alt="media.title?.romaji"
              class="w-12 h-16 object-cover rounded-lg shrink-0"
              loading="lazy"
            />
            <div class="min-w-0 flex-1 grid gap-0.5">
              <p class="text-xs font-extrabold text-white truncate">
                {{ media.title?.english || media.title?.romaji }}
              </p>
              <p class="text-[10px] font-bold" style="color: var(--cyan);">
                {{ media.type }} · {{ media.seasonYear || '—' }}
              </p>
              <button
                type="button"
                class="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold w-fit cursor-pointer"
                :style="{ color: library.hasMedia(media.id) ? 'var(--grn)' : 'var(--cyan)' }"
                @click="addFromSearch(media)"
              >
                <Check v-if="library.hasMedia(media.id)" :size="12" />
                <Plus v-else :size="12" />
                <span>{{ library.hasMedia(media.id) ? translate('explore.inLibrary') : translate('explore.add') }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Filtres type + statut -->
      <div class="flex flex-wrap gap-2">
        <button
          v-for="t in ['ALL', 'ANIME', 'MANGA']"
          :key="t"
          type="button"
          class="oc-chip"
          :class="{ 'oc-chip-active': typeFilter === t }"
          @click="typeFilter = t"
        >
          {{ t === 'ALL' ? translate('common.all') : t === 'ANIME' ? 'Anime' : 'Manga' }}
        </button>
      </div>

      <div data-tip="library-progress" class="flex gap-2 overflow-x-auto oc-no-scrollbar pb-1">
        <button
          type="button"
          class="oc-chip"
          :class="{ 'oc-chip-active': statusFilter === 'all' }"
          @click="statusFilter = 'all'"
        >
          {{ translate('common.all') }}
        </button>
        <button
          type="button"
          class="oc-chip"
          :class="{ 'oc-chip-active': statusFilter === 'favorites' }"
          @click="statusFilter = 'favorites'"
        >
          <Star :size="12" /> {{ translate('library.favorites') }}
        </button>
        <button
          v-for="st in LIBRARY_STATUSES"
          :key="st.id"
          type="button"
          class="oc-chip"
          :class="{ 'oc-chip-active': statusFilter === st.id }"
          @click="statusFilter = st.id"
        >
          {{ translate(`library.status.${st.id}`) }}
        </button>
      </div>

      <!-- Liste des œuvres enregistrées -->
      <ComicLoader
        v-if="library.loading && !library.loaded"
        :label="translate('loading.library')"
      />

      <div v-else-if="filteredItems.length" class="grid sm:grid-cols-2 gap-3">
        <article
          v-for="item in filteredItems"
          :key="item.mediaId"
          class="oc-card p-3.5 flex gap-3"
        >
          <img
            v-if="item.coverUrl"
            :src="item.coverUrl"
            :alt="item.title"
            class="w-16 h-24 object-cover rounded-xl shrink-0"
            loading="lazy"
          />
          <div class="flex-1 min-w-0 grid gap-2">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <h3 class="font-extrabold text-sm text-white truncate">{{ item.title }}</h3>
                <p class="text-[11px] font-bold" style="color: var(--cyan);">
                  {{ item.type }} · {{ item.seasonYear || '—' }}
                </p>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  class="p-1.5 rounded-lg cursor-pointer"
                  :style="{ color: item.favorite ? 'var(--yel)' : 'var(--mu)' }"
                  @click="library.toggleFavorite(item.mediaId)"
                >
                  <Star :size="15" :fill="item.favorite ? 'currentColor' : 'none'" />
                </button>
                <a
                  v-if="item.siteUrl"
                  :href="item.siteUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="p-1.5 rounded-lg"
                  style="color: var(--mu);"
                >
                  <ExternalLink :size="14" />
                </a>
                <button
                  type="button"
                  class="p-1.5 rounded-lg cursor-pointer"
                  style="color: var(--red);"
                  @click="handleRemove(item)"
                >
                  <Trash2 :size="14" />
                </button>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2">
              <select
                :value="item.status"
                class="oc-input py-1.5 px-2.5 text-xs w-auto"
                @change="library.updateStatus(item.mediaId, $event.target.value)"
              >
                <option v-for="st in LIBRARY_STATUSES" :key="st.id" :value="st.id">
                  {{ getStatusLabel(st.id, item.type) }}
                </option>
              </select>

              <div class="flex items-center gap-2">
                <span class="text-[11px] font-semibold" style="color: var(--mu);">
                  {{ item.type === 'MANGA'
                    ? translate('library.chapterProgress', { progress: item.progress || 0 })
                    : translate('library.episodeProgress', { progress: item.progress || 0 }) }}
                </span>
                <button
                  type="button"
                  class="oc-btn oc-btn-cyan text-xs py-1.5 px-2.5"
                  @click="openProgressDialog(item)"
                >
                  {{ translate('library.updateProgress') }}
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        {{ translate('library.empty') }}
      </div>
    </template>

    <LibraryProgressDialog :item="progressItem" @close="progressItem = null" />
  </section>
</template>
