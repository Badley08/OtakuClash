<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Settings, LogOut, LogIn, Shield, Award, Sparkles, Upload, Grid, Bookmark, BookOpen, MessageSquare, ShieldCheck } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import PostCard from '@/components/posts/PostCard.vue'
import BadgesPanel from '@/components/profile/BadgesPanel.vue'
import LibraryShowcase from '@/components/profile/LibraryShowcase.vue'
import ProfileCustomizer from '@/components/profile/ProfileCustomizer.vue'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { usePostsStore } from '@/stores/posts.js'
import { useLibraryStore } from '@/stores/library.js'
import { useSocialStore } from '@/stores/social.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { validateMediaFile } from '@/utils/validation.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import { translate } from '@/i18n/index.js'

// Profil personnel façon Instagram : upload avatar compressé, stats, onglets Publications/Enregistrés
const router = useRouter()
const auth = useAuthStore()
const xpStore = useXpStore()
const postsStore = usePostsStore()
const library = useLibraryStore()
const social = useSocialStore()
const settings = useSettingsStore()
const toast = useToastStore()

const isStaff = computed(
  () => auth.isFounder || ['moderator', 'admin', 'owner'].includes(auth.profile?.role || '')
)

const activeTab = ref('posts') // 'posts' | 'saved'
const uploadingAvatar = ref(false)

onMounted(() => {
  if (auth.user?.uid && !library.loaded) {
    library.loadLibrary(auth.user.uid)
  }
})

const myPosts = computed(() => postsStore.postsByAuthor(auth.displayName))

const PROFILE_MODES = [
  {
    id: 'standard',
    label: 'Standard',
    badge: 'Public',
    desc: 'Profil visible dans Explorer et la recherche. Tes publications, stories et statistiques suivent tes paramètres classiques.',
  },
  {
    id: 'hikikomori',
    label: 'Hikikomori',
    badge: 'Confidentialité max',
    desc: 'Inspiré du retrait social : ton profil passe en privé, tes stories, publications et statistiques d’œuvres sont masquées et tu n’apparais plus dans la recherche publique.',
  },
  {
    id: 'yandere',
    label: 'Yandere',
    badge: 'Thème visuel',
    desc: 'Applique une ambiance néon rose/rouge (#FF3B5C) et des bordures spécifiques sur l’interface sans restreindre automatiquement ta visibilité.',
  },
]

const activeModeInfo = computed(
  () => PROFILE_MODES.find((item) => item.id === settings.profileMode) || PROFILE_MODES[0]
)

async function handleSelectMode(modeId) {
  try {
    await auth.updateProfileMode(modeId)
    toast.success(`Mode ${activeModeInfo.value.label} enregistré.`)
  } catch {
    toast.error(translate('err.502Desc'))
  }
}

async function handleAvatarChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const check = validateMediaFile(file, 'image')
  if (!check.ok) {
    toast.error('Image refusée (JPG, PNG, WebP ou GIF · max 5 Mo).')
    event.target.value = ''
    return
  }
  uploadingAvatar.value = true
  try {
    const result = await uploadMediaToCloudinary(file, 'image', { maxWidth: 512, maxHeight: 512, quality: 0.84 })
    if (!auth.profile) auth.profile = {}
    auth.profile.avatarUrl = result.url
    toast.success('Photo de profil mise à jour.')
  } catch (error) {
    console.error('[OtakuClash] Erreur upload photo profil :', error)
    toast.error(translate('err.502Desc'))
  } finally {
    uploadingAvatar.value = false
  }
}

function handleSignOut() {
  auth
    .signOut()
    .then(() => {
      toast.info('Déconnexion effectuée.')
    })
    .catch((error) => {
      console.error('[OtakuClash] Erreur déconnexion :', error)
      toast.error(translate('err.502Desc'))
    })
}
</script>

<template>
  <section class="oc-container grid gap-5">
    <header class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-extrabold text-white">{{ translate('profile.title') }}</h1>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" class="oc-btn oc-btn-cyan py-2 px-3.5 text-xs" @click="router.push({ name: 'library' })">
          <BookOpen :size="15" />
          <span>Bibliothèque</span>
        </button>
        <button type="button" class="oc-btn oc-btn-ghost py-2 px-3.5 text-xs" @click="router.push({ name: 'messages' })">
          <MessageSquare :size="15" />
          <span>Messages</span>
        </button>
        <button
          v-if="isStaff"
          type="button"
          class="oc-btn oc-btn-gold py-2 px-3.5 text-xs"
          @click="router.push({ name: 'admin' })"
        >
          <ShieldCheck :size="15" />
          <span>Admin</span>
        </button>
        <button type="button" class="oc-btn oc-btn-ghost py-2 px-3.5 text-xs" @click="router.push({ name: 'settings' })">
          <Settings :size="16" />
          <span>{{ translate('profile.settings') }}</span>
        </button>
      </div>
    </header>

    <!-- Carte principale du profil -->
    <div class="oc-card overflow-hidden grid">
      <div
        v-if="auth.profile?.bannerUrl"
        class="h-28 sm:h-36 w-full bg-cover bg-center border-b-2"
        :style="{ backgroundImage: `url(${auth.profile.bannerUrl})`, borderColor: 'var(--bd)' }"
      ></div>
      <div class="p-6 grid gap-5">
      <div class="flex flex-wrap items-center gap-4">
        <div class="relative">
          <AvatarBadge
            :name="auth.displayName"
            :src="auth.profile?.avatarUrl || auth.user?.photoURL || ''"
            :size="72"
          />
          <label
            v-if="auth.isAuthenticated"
            class="absolute -bottom-1 -right-1 w-7 h-7 rounded-full grid place-items-center cursor-pointer border-2"
            style="background: var(--cyan); color: var(--ink); border-color: var(--s1);"
            :title="translate('ig.uploadPhoto')"
          >
            <Upload :size="13" />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              class="hidden"
              :disabled="uploadingAvatar"
              @change="handleAvatarChange"
            />
          </label>
        </div>

        <div class="flex-1 min-w-[180px] grid gap-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-xl font-extrabold text-white">{{ auth.displayName }}</h2>
            <FounderBadge v-if="auth.isFounder" />
          </div>
          <p class="text-xs font-semibold" style="color: var(--mu);">
            {{ auth.user?.email || 'Mode visiteur — connecte-toi pour sauvegarder ton profil.' }}
          </p>
          <div class="flex items-center gap-4 pt-1 text-xs font-bold">
            <span><strong class="text-white">{{ myPosts.length }}</strong> {{ translate('ig.postsTab') }}</span>
            <span><strong class="text-white">{{ social.followingPseudos.length }}</strong> {{ translate('ig.followingCount') }}</span>
            <span><strong class="text-white">{{ postsStore.savedPosts.length }}</strong> {{ translate('ig.savedTab') }}</span>
          </div>
          <div class="flex flex-wrap gap-1.5 pt-1">
            <span
              v-for="lang in settings.contentLanguages"
              :key="lang"
              class="px-2 py-0.5 rounded-full text-[11px] font-bold"
              style="background: var(--s2); color: var(--cyan);"
            >
              {{ getLanguageLabel(lang) }}
            </span>
          </div>
        </div>

        <button
          v-if="auth.isAuthenticated"
          type="button"
          class="oc-btn oc-btn-danger py-2 px-3.5 text-xs"
          @click="handleSignOut"
        >
          <LogOut :size="15" />
          <span>{{ translate('common.logout') }}</span>
        </button>
        <button
          v-else
          type="button"
          class="oc-btn oc-btn-cyan py-2.5 px-4 text-xs"
          @click="auth.openAuthModal('login')"
        >
          <LogIn :size="15" />
          <span>{{ translate('common.login') }}</span>
        </button>
      </div>

      <!-- Barre de progression XP -->
      <div class="rounded-2xl p-4 border-2 grid gap-2" style="background: var(--s2); border-color: var(--bd);">
        <div class="flex items-center justify-between text-xs font-extrabold">
          <span class="text-white flex items-center gap-1.5">
            <Sparkles :size="14" style="color: var(--cyan);" />
            Niveau {{ xpStore.levelInfo.level }}
          </span>
          <span style="color: var(--cyan);">
            {{ xpStore.levelInfo.currentXp }} / {{ xpStore.levelInfo.requiredXp }} XP
          </span>
        </div>
        <div class="w-full h-3 rounded-full overflow-hidden" style="background: var(--bg);">
          <div
            class="h-full rounded-full transition-all duration-300"
            :style="{
              width: `${xpStore.levelInfo.progressPercent}%`,
              background: 'linear-gradient(90deg, var(--blue), var(--cyan))',
            }"
          ></div>
        </div>
      </div>

      <!-- Trois familles de rangs -->
      <div class="grid gap-2">
        <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
          <Award :size="16" style="color: var(--yel);" />
          {{ translate('profile.ranks') }}
        </h3>
        <div class="grid grid-cols-3 gap-2.5">
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">Lettres</p>
            <p class="text-lg font-extrabold" style="color: var(--cyan);">{{ xpStore.ranks.letter }}</p>
          </div>
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">Compétitif</p>
            <p class="text-sm font-extrabold text-white mt-1">{{ xpStore.ranks.competitive }}</p>
          </div>
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">RPG</p>
            <p class="text-sm font-extrabold" style="color: var(--yel);">{{ xpStore.ranks.rpg }}</p>
          </div>
        </div>
      </div>

      <!-- Personnalisation (bio, bannière, couleur) -->
      <ProfileCustomizer v-if="auth.isAuthenticated" />

      <!-- Badges -->
      <BadgesPanel
        :posts-count="myPosts.length"
        :library-count="library.items.length"
        :total-xp="xpStore.totalXp"
        :is-founder="auth.isFounder"
      />

      <!-- Vitrine publique des œuvres Lus (mangas/webtoons/light novels) et Vus (anime) -->
      <LibraryShowcase
        :items="library.items"
        title="Ma bibliothèque"
      />

      <!-- Mode spécial de profil -->
      <div class="grid gap-2.5">
        <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
          <Shield :size="16" style="color: var(--cyan);" />
          {{ translate('profile.mode') }}
        </h3>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="mode in PROFILE_MODES"
            :key="mode.id"
            type="button"
            class="oc-chip"
            :class="{ 'oc-chip-active': settings.profileMode === mode.id }"
            @click="handleSelectMode(mode.id)"
          >
            {{ mode.label }}
          </button>
        </div>

        <div
          class="rounded-xl p-3.5 border grid gap-1"
          style="background: var(--bg); border-color: var(--bd);"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-white">{{ activeModeInfo.label }}</span>
            <span
              class="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
              style="background: var(--s2); color: var(--accent);"
            >
              {{ activeModeInfo.badge }}
            </span>
          </div>
          <p class="text-xs leading-relaxed" style="color: var(--mu);">
            {{ activeModeInfo.desc }}
          </p>
        </div>
      </div>
      </div>
    </div>

    <!-- Onglets Instagram : Publications / Enregistrés -->
    <div class="flex gap-2">
      <button
        type="button"
        class="oc-chip flex-1 justify-center"
        :class="{ 'oc-chip-active': activeTab === 'posts' }"
        @click="activeTab = 'posts'"
      >
        <Grid :size="14" />
        <span>{{ translate('ig.postsTab') }}</span>
      </button>
      <button
        type="button"
        class="oc-chip flex-1 justify-center"
        :class="{ 'oc-chip-active': activeTab === 'saved' }"
        @click="activeTab = 'saved'"
      >
        <Bookmark :size="14" />
        <span>{{ translate('ig.savedTab') }}</span>
      </button>
    </div>

    <div v-if="activeTab === 'posts'" class="grid gap-4">
      <PostCard v-for="post in myPosts" :key="post.id" :post="post" />
      <div v-if="!myPosts.length" class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        Aucune publication pour le moment.
      </div>
    </div>

    <div v-else class="grid gap-4">
      <PostCard v-for="post in postsStore.savedPosts" :key="post.id" :post="post" />
      <div v-if="!postsStore.savedPosts.length" class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        Aucun contenu enregistré pour le moment.
      </div>
    </div>
  </section>
</template>
