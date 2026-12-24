<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, UserPlus, UserCheck, Ban, ShieldAlert, Award, MessageSquare, LockKeyhole } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import CommunityRoleBadges from '@/components/common/CommunityRoleBadges.vue'
import PostCard from '@/components/posts/PostCard.vue'
import LibraryShowcase from '@/components/profile/LibraryShowcase.vue'
import { useSocialStore } from '@/stores/social.js'
import { usePostsStore } from '@/stores/posts.js'
import { useAuthStore } from '@/stores/auth.js'
import { useDmStore } from '@/stores/dm.js'
import { useLibraryStore } from '@/stores/library.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { getRanksFromXp } from '@/utils/xp.js'
import { fetchPrivatePostsByAuthor } from '@/services/firebase/firestore.js'
import { watchFollowerCount, watchFollowingCount } from '@/services/firebase/social.js'
import { translate } from '@/i18n/index.js'

// Profil public façon Instagram : stats, abonnement, blocage strict et grille de publications
const route = useRoute()
const router = useRouter()
const social = useSocialStore()
const postsStore = usePostsStore()
const auth = useAuthStore()
const dm = useDmStore()
const library = useLibraryStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const publicLibrary = ref([])
const privatePosts = ref([])
const followersCount = ref(0)
const followingCount = ref(0)
const pseudo = computed(() => String(route.params.pseudo || ''))
const user = computed(() => social.findUserByPseudo(pseudo.value))
const following = computed(() => social.isFollowing(pseudo.value, user.value?.uid))
const canViewPrivateContent = computed(
  () => user.value?.isPrivate !== true || following.value || isOwnProfile.value
)

const userPosts = computed(() => {
  const byId = new Map(postsStore.postsByAuthor(pseudo.value).map((post) => [post.id, post]))
  for (const post of privatePosts.value) byId.set(post.id, post)
  return Array.from(byId.values())
})
const blocked = computed(() => social.isBlocked(pseudo.value))
const ranks = computed(() => getRanksFromXp(user.value?.xp || 0))

const isOwnProfile = computed(
  () =>
    (user.value?.uid && auth.user?.uid && user.value.uid === auth.user.uid) ||
    (auth.isAuthenticated && String(pseudo.value).toLowerCase() === String(auth.displayName).toLowerCase())
)

let stopFollowers = null
let stopFollowingCount = null

onMounted(() => {
  social.loadRealUsers()
})

watch(
  () => [user.value?.uid, canViewPrivateContent.value],
  async ([uid, canViewContent]) => {
    stopFollowers?.()
    stopFollowingCount?.()
    stopFollowers = null
    stopFollowingCount = null
    privatePosts.value = []
    publicLibrary.value = []
    followersCount.value = Number(user.value?.followers) || 0
    if (!uid) return

    stopFollowers = watchFollowerCount(
      uid,
      (count) => { followersCount.value = count },
      (error) => console.error('[OtakuClash] Erreur chargement abonnés :', error)
    )
    stopFollowingCount = watchFollowingCount(
      uid,
      (count) => { followingCount.value = count },
      (error) => console.error('[OtakuClash] Erreur chargement abonnements :', error)
    )
    if (canViewContent) {
      publicLibrary.value = await library.fetchPublicLibraryForUser(uid)
      if (user.value?.isPrivate === true) {
        try {
          privatePosts.value = await fetchPrivatePostsByAuthor(uid)
        } catch (error) {
          console.error('[OtakuClash] Erreur chargement publications privées :', error)
        }
      }
    }
    if (auth.user?.uid && auth.user.uid !== uid) {
      try {
        await social.refreshFollowState(uid)
      } catch (error) {
        console.error('[OtakuClash] Erreur chargement statut d’abonnement :', error)
      }
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  stopFollowers?.()
  stopFollowingCount?.()
})

function handleFollow() {
  requireAuth(async () => {
    if (isOwnProfile.value) return
    try {
      const result = await social.toggleFollow(pseudo.value, user.value?.uid)
      const messageKey = {
        followed: 'explore.followedUser',
        unfollowed: 'explore.unfollowedUser',
        requested: 'profile.followRequestSent',
        request_cancelled: 'profile.followRequestCancelled',
      }[result]
      if (messageKey) toast.success(translate(messageKey, { pseudo: pseudo.value }))
    } catch (error) {
      console.error('[OtakuClash] Erreur abonnement :', error)
      toast.error(translate('err.502Desc'))
    }
  })
}

function handleBlock() {
  requireAuth(async () => {
    if (isOwnProfile.value) return
    try {
      const nowBlocked = await social.toggleBlock(pseudo.value, user.value?.uid)
      toast.info(
        nowBlocked
          ? translate('profile.blockedUser', { pseudo: pseudo.value })
          : translate('profile.unblockedUser', { pseudo: pseudo.value })
      )
    } catch (error) {
      console.error('[OtakuClash] Erreur blocage utilisateur :', error)
      toast.error(translate('err.502Desc'))
    }
  })
}

function handleMessage() {
  requireAuth(async () => {
    if (!user.value?.uid || isOwnProfile.value) return
    try {
      await dm.openWithUser(
        {
          uid: auth.user.uid,
          pseudo: auth.displayName,
          avatarUrl: auth.profile?.avatarUrl || auth.user.photoURL || '',
        },
        user.value
      )
      router.push({ name: 'messages' })
    } catch (error) {
      console.error('[OtakuClash] Erreur ouverture conversation :', error)
      toast.error(translate('dm.openFailed'))
    }
  })
}
</script>

<template>
  <section class="oc-container grid gap-5">
    <header class="flex items-center gap-3">
      <button
        type="button"
        class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
        style="background: var(--s2); border-color: var(--bd);"
        :aria-label="translate('common.back')"
        @click="router.back()"
      >
        <ArrowLeft :size="18" />
      </button>
      <h1 class="text-xl font-extrabold text-white truncate">@{{ pseudo }}</h1>
    </header>

    <div v-if="!user && !social.usersLoaded" class="oc-card p-10 text-center text-sm font-semibold" style="color: var(--mu);">
      {{ translate('common.loading') }}
    </div>
    <div v-else-if="!user && !userPosts.length" class="oc-card p-10 text-center grid gap-3 justify-items-center">
      <p class="text-4xl font-extrabold" style="color: var(--cyan);">404</p>
      <p class="font-bold text-white">{{ translate('err.404Title') }}</p>
      <button type="button" class="oc-btn oc-btn-cyan text-xs" @click="router.push({ name: 'home' })">
        {{ translate('err.backHome') }}
      </button>
    </div>

    <template v-else>
      <div class="oc-card p-6 grid gap-5">
        <div class="flex flex-wrap items-center gap-4">
          <AvatarBadge :name="pseudo" :src="user?.avatarUrl || ''" :size="72" />
          <div class="flex-1 min-w-[180px] grid gap-1.5">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-xl font-extrabold text-white">{{ pseudo }}</h2>
              <CommunityRoleBadges :role="user?.role" :is-founder="user?.isFounder" />
            </div>
            <p v-if="user?.bio" class="text-sm" style="color: var(--mu);">{{ user.bio }}</p>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-bold">
              <span><strong class="text-white">{{ userPosts.length }}</strong> {{ translate('ig.postsTab') }}</span>
              <span><strong class="text-white">{{ followersCount }}</strong> {{ translate('ig.followers') }}</span>
              <span><strong class="text-white">{{ followingCount }}</strong> {{ translate('ig.followingCount') }}</span>
            </div>
          </div>

          <div v-if="!isOwnProfile" class="flex flex-wrap gap-2">
            <button
              v-if="!blocked"
              type="button"
              class="oc-btn py-2 px-4 text-xs"
              :class="following ? 'oc-btn-ghost' : 'oc-btn-cyan'"
              :disabled="social.followBusyUids.includes(user?.uid)"
              @click="handleFollow"
            >
              <UserCheck v-if="following" :size="15" />
              <UserPlus v-else :size="15" />
              <span v-if="social.getFollowRequestStatus(user?.uid) === 'pending'">
                {{ translate('profile.followRequestPending') }}
              </span>
              <span v-else>{{ following ? translate('ig.following') : translate('ig.follow') }}</span>
            </button>

            <button
              v-if="!blocked && user?.uid"
              type="button"
              class="oc-btn oc-btn-ghost py-2 px-3.5 text-xs"
              @click="handleMessage"
            >
              <MessageSquare :size="15" />
              <span>{{ translate('profile.message') }}</span>
            </button>

            <button
              type="button"
              class="oc-btn oc-btn-danger py-2 px-3.5 text-xs"
              @click="handleBlock"
            >
              <Ban :size="15" />
              <span>{{ blocked ? translate('ig.unblock') : translate('ig.block') }}</span>
            </button>
          </div>
        </div>

        <div v-if="!blocked && canViewPrivateContent" class="grid grid-cols-3 gap-2.5">
          <div class="rounded-xl p-2.5 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('rank.letters') }}</p>
            <p class="text-base font-extrabold" style="color: var(--cyan);">{{ ranks.letter }}</p>
          </div>
          <div class="rounded-xl p-2.5 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">{{ translate('rank.competitive') }}</p>
            <p class="text-xs font-extrabold text-white mt-1">{{ ranks.competitive }}</p>
          </div>
          <div class="rounded-xl p-2.5 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">RPG</p>
            <p class="text-xs font-extrabold" style="color: var(--yel);">{{ ranks.rpg }}</p>
          </div>
        </div>

        <div v-if="user?.favoriteWorks?.length && !blocked && canViewPrivateContent" class="flex flex-wrap items-center gap-1.5">
          <Award :size="14" style="color: var(--yel);" />
          <span
            v-for="work in user.favoriteWorks"
            :key="work"
            class="px-2.5 py-1 rounded-full text-[11px] font-bold"
            style="background: var(--s2); color: var(--cyan);"
          >
            {{ work }}
          </span>
        </div>

        <!-- Vitrine publique Lus / Vus (masquée si bloqué ou mode Hikikomori) -->
        <LibraryShowcase
          v-if="!blocked && canViewPrivateContent"
          :items="publicLibrary"
          :title="translate('profile.library')"
        />
      </div>

      <!-- Blocage strict -->
      <div v-if="blocked" class="oc-card p-8 text-center grid gap-2 justify-items-center">
        <ShieldAlert :size="32" style="color: var(--red);" />
        <p class="font-extrabold text-white">{{ translate('ig.blockedBanner') }}</p>
        <p class="text-xs" style="color: var(--mu);">{{ translate('profile.blockedContentHidden') }}</p>
      </div>

      <div
        v-else-if="user?.isPrivate === true && !canViewPrivateContent"
        class="oc-card p-8 text-center grid gap-3 justify-items-center"
      >
        <LockKeyhole :size="30" style="color: var(--cyan);" />
        <p class="font-extrabold text-white">{{ translate('profile.privateAccount') }}</p>
        <p class="text-xs" style="color: var(--mu);">{{ translate('profile.privateAccountDesc') }}</p>
      </div>

      <!-- Publications du membre -->
      <div v-else-if="canViewPrivateContent && userPosts.length" class="grid gap-4">
        <PostCard
          v-for="post in userPosts"
          :key="post.id"
          :post="post"
          @hashtag="(tag) => router.push({ name: 'explore', query: { q: tag } })"
        />
      </div>

      <p v-else-if="user && canViewPrivateContent && !userPosts.length" class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
        {{ translate('profile.publicNoPosts') }}
      </p>
    </template>
  </section>
</template>
