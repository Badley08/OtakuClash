<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Settings, LogOut, LogIn, Shield, Award, Sparkles, Upload, Grid, Bookmark, BookOpen, Bell, ShieldCheck, Check, X } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import CommunityRoleBadges from '@/components/common/CommunityRoleBadges.vue'
import PostCard from '@/components/posts/PostCard.vue'
import BadgesPanel from '@/components/profile/BadgesPanel.vue'
import LibraryShowcase from '@/components/profile/LibraryShowcase.vue'
import LibraryProgressDialog from '@/components/profile/LibraryProgressDialog.vue'
import ProfileCustomizer from '@/components/profile/ProfileCustomizer.vue'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { usePostsStore } from '@/stores/posts.js'
import { useLibraryStore } from '@/stores/library.js'
import { useSocialStore } from '@/stores/social.js'
import { useChatsStore } from '@/stores/chats.js'
import { useEventsStore } from '@/stores/events.js'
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
const chats = useChatsStore()
const events = useEventsStore()
const settings = useSettingsStore()
const toast = useToastStore()

const isStaff = computed(
  () =>
    (auth.isFounder && auth.user?.emailVerified)
    || ['moderator', 'admin', 'owner'].includes(auth.profile?.role || '')
)

const activeTab = ref('posts') // 'posts' | 'saved'
const uploadingAvatar = ref(false)
const dailyCheckInBusy = ref(false)
const dailyCheckInClaimed = ref(false)
const progressDialogItem = ref(null)
const processingFollowRequests = ref([])

onMounted(() => {
  if (auth.user?.uid && !library.loaded) {
    library.loadLibrary(auth.user.uid)
  }
  if (auth.user?.uid && !chats.loaded) chats.loadRealGroups()
  if (auth.user?.uid && !events.loaded) events.loadEvents()
  try {
    const day = new Date().toISOString().slice(0, 10)
    dailyCheckInClaimed.value = localStorage.getItem(`otakuclash_checkin_${day}`) === 'true'
  } catch (error) {
    console.error('[OtakuClash] Erreur lecture du statut quotidien :', error)
  }
})

const myPosts = computed(() => postsStore.postsByAuthor(auth.displayName))
const groupsCreated = computed(() => chats.groups.filter((group) => group.ownerUid === auth.user?.uid).length)
const eventsJoined = computed(() => events.events.filter((event) => (event.participants || []).includes(auth.user?.uid)).length)

async function handleDailyCheckIn() {
  if (!auth.user?.uid || dailyCheckInBusy.value || dailyCheckInClaimed.value) return
  dailyCheckInBusy.value = true
  try {
    const result = await xpStore.awardXp('daily_checkin', {}, translate('xp.dailyCheckIn'))
    if (result.awarded || result.reason === 'already_claimed') {
      dailyCheckInClaimed.value = true
      const day = new Date().toISOString().slice(0, 10)
      try {
        localStorage.setItem(`otakuclash_checkin_${day}`, 'true')
      } catch (error) {
        console.error('[OtakuClash] Erreur sauvegarde du statut quotidien :', error)
      }
      toast[result.awarded ? 'success' : 'info'](
        translate(result.awarded ? 'xp.checkInSuccess' : 'xp.checkInAlready')
      )
    }
  } catch (error) {
    console.error('[OtakuClash] Erreur validation du bonus quotidien :', error)
    toast.error(translate('xp.rewardFailed'))
  } finally {
    dailyCheckInBusy.value = false
  }
}

async function handleFollowRequest(requesterUid, accept) {
  if (processingFollowRequests.value.includes(requesterUid)) return
  processingFollowRequests.value.push(requesterUid)
  try {
    await social.respondToRequest(requesterUid, accept)
    toast.success(translate(accept ? 'profile.followRequestAccepted' : 'profile.followRequestRejected'))
  } catch (error) {
    console.error('[OtakuClash] Erreur traitement demande d’abonnement :', error)
    toast.error(translate('err.502Desc'))
  } finally {
    processingFollowRequests.value = processingFollowRequests.value.filter((uid) => uid !== requesterUid)
  }
}

const PROFILE_MODES = [
  {
    id: 'standard',
    label: 'mode.standard',
    badge: 'mode.standardBadge',
    desc: 'mode.standardDesc',
  },
  {
    id: 'hikikomori',
    label: 'mode.hikikomori',
    badge: 'mode.hikikomoriBadge',
    desc: 'mode.hikikomoriDesc',
  },
  {
    id: 'yandere',
    label: 'mode.yandere',
    badge: 'mode.yandereBadge',
    desc: 'mode.yandereDesc',
  },
]

const activeModeInfo = computed(
  () => PROFILE_MODES.find((item) => item.id === settings.profileMode) || PROFILE_MODES[0]
)

async function handleSelectMode(modeId) {
  try {
    await auth.updateProfileMode(modeId)
    toast.success(translate('profile.modeSaved', { mode: translate(activeModeInfo.value.label) }))
  } catch {
    toast.error(translate('err.502Desc'))
  }
}

async function handleAvatarChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const check = validateMediaFile(file, 'image')
  if (!check.ok) {
    toast.error(translate('profile.invalidImage'))
    event.target.value = ''
    return
  }
  uploadingAvatar.value = true
  try {
    const result = await uploadMediaToCloudinary(file, 'image', { maxWidth: 512, maxHeight: 512, quality: 0.84 })
    if (!auth.profile) auth.profile = {}
    auth.profile.avatarUrl = result.url
    toast.success(translate('profile.photoUpdated'))
  } catch (error) {
    console.error('[OtakuClash] Erreur upload photo profil :', error)
    toast.error(error?.message === 'cloudinary_not_configured'
      ? translate('media.hostingUnavailable')
      : translate('err.502Desc'))
  } finally {
    uploadingAvatar.value = false
  }
}

function handleSignOut() {
  auth
    .signOut()
    .then(() => {
      toast.info(translate('profile.signedOut'))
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
          <span>{{ translate('profile.library') }}</span>
        </button>
        <button type="button" class="oc-btn oc-btn-ghost py-2 px-3.5 text-xs" @click="router.push({ name: 'notifications' })">
          <Bell :size="15" />
          <span>{{ translate('profile.systemNotifications') }}</span>
        </button>
        <button
          v-if="isStaff"
          type="button"
          class="oc-btn oc-btn-gold py-2 px-3.5 text-xs"
          @click="router.push({ name: 'admin' })"
        >
          <ShieldCheck :size="15" />
          <span>{{ translate('profile.admin') }}</span>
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
            <CommunityRoleBadges :role="auth.profile?.role" :is-founder="auth.isFounder" />
          </div>
          <p class="text-xs font-semibold" style="color: var(--mu);">
            {{ auth.user?.email || translate('profile.guestNotice') }}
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

      <section
        v-if="auth.isAuthenticated && social.incomingFollowRequests.length"
        class="oc-card p-5 grid gap-3"
      >
        <h2 class="font-extrabold text-white">{{ translate('profile.followRequests') }}</h2>
        <div
          v-for="request in social.incomingFollowRequests"
          :key="request.requesterUid"
          class="flex items-center gap-3 rounded-xl p-3"
          style="background: var(--s2);"
        >
          <AvatarBadge
            :name="request.requesterPseudo || request.requesterUid"
            :src="request.requesterAvatarUrl || ''"
            :size="38"
          />
          <span class="flex-1 min-w-0 truncate text-sm font-bold text-white">
            {{ request.requesterPseudo || request.requesterUid }}
          </span>
          <button
            type="button"
            class="oc-btn oc-btn-cyan py-2 px-3 text-xs"
            :disabled="processingFollowRequests.includes(request.requesterUid)"
            :aria-label="translate('profile.acceptFollowRequest')"
            @click="handleFollowRequest(request.requesterUid, true)"
          >
            <Check :size="15" />
          </button>
          <button
            type="button"
            class="oc-btn oc-btn-danger py-2 px-3 text-xs"
            :disabled="processingFollowRequests.includes(request.requesterUid)"
            :aria-label="translate('profile.rejectFollowRequest')"
            @click="handleFollowRequest(request.requesterUid, false)"
          >
            <X :size="15" />
          </button>
        </div>
      </section>

      <!-- Barre de progression XP -->
      <div data-tip="profile-xp" class="rounded-2xl p-4 border-2 grid gap-2" style="background: var(--s2); border-color: var(--bd);">
        <div class="flex items-center justify-between text-xs font-extrabold">
          <span class="text-white flex items-center gap-1.5">
            <Sparkles :size="14" style="color: var(--cyan);" />
            {{ translate('profile.level', { level: xpStore.levelInfo.level }) }}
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

      <div class="rounded-2xl p-4 border-2 grid gap-3" style="background: var(--bg); border-color: var(--bd);">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="grid gap-1">
            <h3 class="text-sm font-extrabold text-white">{{ translate('xp.howToEarn') }}</h3>
            <p class="text-xs" style="color: var(--mu);">{{ translate('xp.howToEarnDesc') }}</p>
          </div>
          <button
            v-if="auth.isAuthenticated"
            type="button"
            data-tip="profile-checkin"
            class="oc-btn oc-btn-cyan py-2 px-3 text-xs shrink-0"
            :disabled="dailyCheckInBusy || dailyCheckInClaimed"
            @click="handleDailyCheckIn"
          >
            <Sparkles :size="14" />
            {{ translate(dailyCheckInClaimed ? 'xp.checkInDone' : 'xp.checkInButton') }}
          </button>
        </div>
        <ul class="grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] font-semibold" style="color: var(--mu);">
          <li>{{ translate('xp.ruleDaily') }}</li>
          <li>{{ translate('xp.rulePost') }}</li>
          <li>{{ translate('xp.ruleQuiz') }}</li>
          <li>{{ translate('xp.ruleLikeComment') }}</li>
          <li>{{ translate('xp.ruleLibrary') }}</li>
          <li>{{ translate('xp.ruleEvents') }}</li>
        </ul>
      </div>

      <!-- Trois familles de rangs -->
      <div class="grid gap-2">
        <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
          <Award :size="16" style="color: var(--yel);" />
          {{ translate('profile.ranks') }}
        </h3>
        <div class="grid grid-cols-3 gap-2.5">
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('rank.letters') }}</p>
            <p class="text-lg font-extrabold" style="color: var(--cyan);">{{ xpStore.ranks.letter }}</p>
          </div>
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('rank.competitive') }}</p>
            <p class="text-sm font-extrabold text-white mt-1">{{ xpStore.ranks.competitive }}</p>
          </div>
          <div class="rounded-xl p-3 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('rank.rpg') }}</p>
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
        :groups-created="groupsCreated"
        :events-joined="eventsJoined"
      />

      <!-- Vitrine publique des œuvres Lus (mangas/webtoons/light novels) et Vus (anime) -->
      <LibraryShowcase
        :items="library.items"
        :title="translate('profile.library')"
        editable
        @update-progress="progressDialogItem = $event"
      />
      <LibraryProgressDialog :item="progressDialogItem" @close="progressDialogItem = null" />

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
            {{ translate(mode.label) }}
          </button>
        </div>

        <div
          class="rounded-xl p-3.5 border grid gap-1"
          style="background: var(--bg); border-color: var(--bd);"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-white">{{ translate(activeModeInfo.label) }}</span>
            <span
              class="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
              style="background: var(--s2); color: var(--accent);"
            >
              {{ translate(activeModeInfo.badge) }}
            </span>
          </div>
          <p class="text-xs leading-relaxed" style="color: var(--mu);">
            {{ translate(activeModeInfo.desc) }}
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
        {{ translate('profile.postsEmpty') }}
      </div>
    </div>

    <div v-else class="grid gap-4">
      <PostCard v-for="post in postsStore.savedPosts" :key="post.id" :post="post" />
      <div v-if="!postsStore.savedPosts.length" class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        {{ translate('profile.savedEmpty') }}
      </div>
    </div>
  </section>
</template>
