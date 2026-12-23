<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, UserPlus, UserCheck, Ban, ShieldAlert, Award, MessageSquare } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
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
const pseudo = computed(() => String(route.params.pseudo || ''))
const user = computed(() => social.findUserByPseudo(pseudo.value))

watch(
  () => user.value?.uid,
  async (uid) => {
    if (uid && user.value?.isPrivate !== true) {
      publicLibrary.value = await library.fetchPublicLibraryForUser(uid)
    } else {
      publicLibrary.value = []
    }
  },
  { immediate: true }
)
const userPosts = computed(() => postsStore.postsByAuthor(pseudo.value))
const blocked = computed(() => social.isBlocked(pseudo.value))
const following = computed(() => social.isFollowing(pseudo.value))
const ranks = computed(() => getRanksFromXp(user.value?.xp || 0))

const isOwnProfile = computed(
  () =>
    (user.value?.uid && auth.user?.uid && user.value.uid === auth.user.uid) ||
    (auth.isAuthenticated && String(pseudo.value).toLowerCase() === String(auth.displayName).toLowerCase())
)

function handleFollow() {
  requireAuth(() => {
    if (isOwnProfile.value) return
    const nowFollowing = social.toggleFollow(pseudo.value, user.value?.uid)
    toast.success(nowFollowing ? `Tu suis maintenant ${pseudo.value}.` : `Désabonné de ${pseudo.value}.`)
  })
}

function handleBlock() {
  requireAuth(() => {
    if (isOwnProfile.value) return
    const nowBlocked = social.toggleBlock(pseudo.value, user.value?.uid)
    toast.info(nowBlocked ? `${pseudo.value} a été bloqué.` : `${pseudo.value} a été débloqué.`)
  })
}

function handleMessage() {
  requireAuth(async () => {
    if (!user.value?.uid || isOwnProfile.value) return
    await dm.openWithUser(
      {
        uid: auth.user.uid,
        pseudo: auth.displayName,
        avatarUrl: auth.profile?.avatarUrl || auth.user.photoURL || '',
      },
      user.value
    )
    router.push({ name: 'messages' })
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
        @click="router.back()"
      >
        <ArrowLeft :size="18" />
      </button>
      <h1 class="text-xl font-extrabold text-white truncate">@{{ pseudo }}</h1>
    </header>

    <div v-if="!user && !userPosts.length" class="oc-card p-10 text-center grid gap-3 justify-items-center">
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
              <FounderBadge v-if="user?.isFounder" />
            </div>
            <p v-if="user?.bio" class="text-sm" style="color: var(--mu);">{{ user.bio }}</p>
            <div class="flex items-center gap-5 pt-1 text-xs font-bold">
              <span><strong class="text-white">{{ userPosts.length }}</strong> {{ translate('ig.postsTab') }}</span>
              <span><strong class="text-white">{{ user?.followers || 0 }}</strong> {{ translate('ig.followers') }}</span>
              <span><strong class="text-white">{{ user?.following || 0 }}</strong> {{ translate('ig.followingCount') }}</span>
            </div>
          </div>

          <div v-if="!isOwnProfile" class="flex flex-wrap gap-2">
            <button
              v-if="!blocked"
              type="button"
              class="oc-btn py-2 px-4 text-xs"
              :class="following ? 'oc-btn-ghost' : 'oc-btn-cyan'"
              @click="handleFollow"
            >
              <UserCheck v-if="following" :size="15" />
              <UserPlus v-else :size="15" />
              <span>{{ following ? translate('ig.following') : translate('ig.follow') }}</span>
            </button>

            <button
              v-if="!blocked && user?.uid"
              type="button"
              class="oc-btn oc-btn-ghost py-2 px-3.5 text-xs"
              @click="handleMessage"
            >
              <MessageSquare :size="15" />
              <span>Message</span>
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

        <div v-if="!blocked" class="grid grid-cols-3 gap-2.5">
          <div class="rounded-xl p-2.5 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">Lettres</p>
            <p class="text-base font-extrabold" style="color: var(--cyan);">{{ ranks.letter }}</p>
          </div>
          <div class="rounded-xl p-2.5 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">Compétitif</p>
            <p class="text-xs font-extrabold text-white mt-1">{{ ranks.competitive }}</p>
          </div>
          <div class="rounded-xl p-2.5 text-center border" style="background: var(--bg); border-color: var(--bd);">
            <p class="text-[10px] font-bold uppercase" style="color: var(--mu);">RPG</p>
            <p class="text-xs font-extrabold" style="color: var(--yel);">{{ ranks.rpg }}</p>
          </div>
        </div>

        <div v-if="user?.favoriteWorks?.length && !blocked" class="flex flex-wrap items-center gap-1.5">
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
          v-if="!blocked && user?.isPrivate !== true"
          :items="publicLibrary"
          title="Bibliothèque"
        />
      </div>

      <!-- Blocage strict -->
      <div v-if="blocked" class="oc-card p-8 text-center grid gap-2 justify-items-center">
        <ShieldAlert :size="32" style="color: var(--red);" />
        <p class="font-extrabold text-white">{{ translate('ig.blockedBanner') }}</p>
        <p class="text-xs" style="color: var(--mu);">Impossible de consulter ses publications ou d’interagir.</p>
      </div>

      <!-- Publications du membre -->
      <div v-else-if="userPosts.length" class="grid gap-4">
        <PostCard
          v-for="post in userPosts"
          :key="post.id"
          :post="post"
          @hashtag="(tag) => router.push({ name: 'explore', query: { q: tag } })"
        />
      </div>
    </template>
  </section>
</template>
