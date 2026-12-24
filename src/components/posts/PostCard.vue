<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Heart, MessageCircle, Share2, Send, Globe, Bookmark, Flag, CornerDownRight, Trash2 } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import QuizCard from '@/components/posts/QuizCard.vue'
import CitationBanner from '@/components/posts/CitationBanner.vue'
import MediaPost from '@/components/posts/MediaPost.vue'
import SharePostDialog from '@/components/posts/SharePostDialog.vue'
import { usePostsStore } from '@/stores/posts.js'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { useToastStore } from '@/stores/toast.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { formatRelativeTime, getLanguageLabel } from '@/utils/formatters.js'
import { isFounderEmail } from '@/utils/founders.js'
import { translate } from '@/i18n/index.js'

// Carte publication façon Instagram : profil cliquable, double-clic like, favoris, commentaires likables + réponses et signalement
const props = defineProps({
  post: { type: Object, required: true },
  reelMode: { type: Boolean, default: false },
})

const emit = defineEmits(['hashtag', 'video-open'])

const router = useRouter()
const postsStore = usePostsStore()
const auth = useAuthStore()
const xpStore = useXpStore()
const toast = useToastStore()
const settings = useSettingsStore()
const { requireAuth } = useAuthGuard()

const commentsOpen = ref(false)
const shareDialogOpen = ref(false)
const commentDraft = ref('')
const replyTargetId = ref(null)
const replyDraft = ref('')
const heartBurst = ref(false)
const deleting = ref(false)
const isOwnPost = computed(() => Boolean(auth.user?.uid && props.post.authorUid === auth.user.uid))

const showFounderBadge = () =>
  Boolean(props.post.author?.isFounder || isFounderEmail(props.post.author?.email))

function openAuthorProfile() {
  if (!props.post.author?.pseudo) return
  router.push({ name: 'user-profile', params: { pseudo: props.post.author.pseudo } })
}

function handleLike() {
  requireAuth(async () => {
    const wasLiked = props.post.likedByMe
    try {
      const liked = await postsStore.toggleLike(props.post.id)
      if (liked && !wasLiked) {
        await xpStore.awardXp('like', { resourceId: props.post.id }, translate('post.like'))
      }
    } catch (error) {
      console.error('[OtakuClash] Erreur like :', error)
      toast.error(translate('err.502Desc'))
    }
  })
}

function handleDoubleTapLike() {
  requireAuth(async () => {
    const wasLiked = props.post.likedByMe
    try {
      const liked = await postsStore.toggleLike(props.post.id, true)
      if (liked && !wasLiked) {
        await xpStore.awardXp('like', { resourceId: props.post.id }, translate('post.like'))
      }
      heartBurst.value = true
      setTimeout(() => {
        heartBurst.value = false
      }, 650)
    } catch (error) {
      console.error('[OtakuClash] Erreur like :', error)
      toast.error(translate('err.502Desc'))
    }
  })
}

function handleSave() {
  requireAuth(() => {
    const saved = postsStore.toggleSave(props.post.id)
    toast.info(saved ? translate('ig.saved') : translate('post.unsaved'))
  })
}

function handleReport() {
  requireAuth(() => {
    toast.info(translate('ig.reported'))
  })
}

async function handleDelete() {
  if (!isOwnPost.value || deleting.value) return
  if (!window.confirm(translate('post.deleteConfirm'))) return
  deleting.value = true
  try {
    const deleted = await postsStore.deletePost(props.post.id)
    if (deleted) toast.success(translate('post.deleted'))
    else toast.error(translate('post.deleteFailed'))
  } catch (error) {
    console.error('[OtakuClash] Erreur suppression publication :', error)
    toast.error(translate('post.deleteFailed'))
  } finally {
    deleting.value = false
  }
}

function handleCommentSubmit() {
  if (!commentDraft.value.trim()) return
  requireAuth(async () => {
    try {
      const commentId = await postsStore.addComment(props.post.id, auth.displayName, commentDraft.value)
      if (!commentId) return
      commentDraft.value = ''
      commentsOpen.value = true
      await xpStore.awardXp(
        'comment',
        { postId: props.post.id, resourceId: commentId },
        translate('xp.comment')
      )
    } catch (error) {
      console.error('[OtakuClash] Erreur commentaire :', error)
      toast.error(translate('err.502Desc'))
    }
  })
}

function handleCommentLike(commentId) {
  requireAuth(() => {
    postsStore.toggleCommentLike(props.post.id, commentId)
  })
}

function openReply(commentId) {
  replyTargetId.value = replyTargetId.value === commentId ? null : commentId
  replyDraft.value = ''
}

function submitReply(commentId) {
  if (!replyDraft.value.trim()) return
  requireAuth(() => {
    postsStore.addCommentReply(props.post.id, commentId, auth.displayName, replyDraft.value)
    replyDraft.value = ''
    replyTargetId.value = null
  })
}

async function handleShare() {
  shareDialogOpen.value = true
}

function postTypeLabel(type) {
  if (type === 'quiz') return translate('post.quiz')
  if (type === 'video') return translate('post.video')
  if (type === 'image') return translate('post.image')
  if (type === 'citation') return translate('post.citation')
  return type
}
</script>

<template>
  <article
    :data-post-id="post.id"
    class="oc-card oc-card-hover p-4 sm:p-5 grid gap-4 oc-animate-in"
    :class="{ 'oc-reel-card': reelMode }"
  >
    <!-- En-tête auteur cliquable -->
    <header class="flex items-center justify-between gap-3">
      <button
        type="button"
        class="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
        @click="openAuthorProfile"
      >
        <AvatarBadge :name="post.author?.pseudo || 'Otaku'" :src="post.author?.avatarUrl || ''" :size="40" />
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-extrabold text-sm text-white truncate group-hover:underline">
              {{ post.author?.pseudo }}
            </span>
            <FounderBadge v-if="showFounderBadge()" compact />
            <span
              class="text-[11px] font-bold px-2 py-0.5 rounded-full"
              style="background: var(--s2); color: var(--cyan);"
            >
              {{ translate('profile.level', { level: post.author?.level || 1 }) }}
            </span>
          </div>
          <p class="text-xs font-semibold" style="color: var(--mu);">
            {{ formatRelativeTime(post.createdAt, settings.uiLocale) }}
          </p>
        </div>
      </button>

      <div class="flex items-center gap-1.5 shrink-0">
        <span
          class="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border"
          style="background: var(--s2); border-color: var(--bd); color: var(--mu);"
        >
          <Globe :size="11" />
          {{ getLanguageLabel(post.language) }}
        </span>
        <span
          class="px-2.5 py-1 rounded-full text-[11px] font-extrabold"
          style="background: rgba(31, 107, 255, 0.2); color: var(--cyan);"
        >
          {{ postTypeLabel(post.type) }}
        </span>
        <button
          v-if="isOwnPost"
          type="button"
          class="p-1.5 rounded-lg opacity-65 hover:opacity-100 cursor-pointer disabled:opacity-40"
          style="color: var(--red);"
          :title="translate('post.delete')"
          :disabled="deleting"
          @click="handleDelete"
        >
          <Trash2 :size="14" />
        </button>
        <button
          v-else
          type="button"
          class="p-1.5 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
          style="color: var(--mu);"
          :title="translate('ig.report')"
          @click="handleReport"
        >
          <Flag :size="14" />
        </button>
      </div>
    </header>

    <!-- Titre & description -->
    <div class="grid gap-1">
      <h3 class="text-base sm:text-lg font-extrabold text-white leading-snug">{{ post.title }}</h3>
      <p v-if="post.description" class="text-sm leading-relaxed" style="color: var(--mu);">
        {{ post.description }}
      </p>
    </div>

    <!-- Contenu spécifique avec double-clic like façon Instagram -->
    <div class="relative select-none" @dblclick="handleDoubleTapLike">
      <QuizCard v-if="post.type === 'quiz' && post.quiz" :post-id="post.id" :quiz="post.quiz" />
      <CitationBanner v-else-if="post.type === 'citation' && post.citation" :citation="post.citation" />
      <MediaPost
        v-else-if="(post.type === 'image' || post.type === 'video') && post.media"
        :type="post.type"
        :media="post.media"
        :on-open="!reelMode"
        @open="emit('video-open', post.id)"
      />

      <Transition name="oc-toast">
        <div
          v-if="heartBurst"
          class="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
        >
          <Heart :size="76" fill="#FF3B5C" color="#FF3B5C" class="drop-shadow-2xl" />
        </div>
      </Transition>
    </div>

    <!-- Hashtags cliquables -->
    <div v-if="post.hashtags?.length" class="flex flex-wrap gap-1.5">
      <button
        v-for="tag in post.hashtags"
        :key="tag"
        type="button"
        class="px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer transition hover:brightness-110"
        style="background: var(--s2); color: var(--cyan); border: 1px solid var(--bd);"
        @click="emit('hashtag', tag)"
      >
        #{{ tag }}
      </button>
    </div>

    <!-- Barre d'actions Instagram -->
    <footer class="flex items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--bd);">
      <div class="flex items-center gap-4">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer transition"
          :style="{ color: post.likedByMe ? 'var(--red)' : 'var(--mu)' }"
          @click="handleLike"
        >
          <Heart :size="19" :fill="post.likedByMe ? 'currentColor' : 'none'" />
          <span>{{ post.likes }}</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer transition"
          style="color: var(--mu);"
          @click="commentsOpen = !commentsOpen"
        >
          <MessageCircle :size="19" />
          <span>{{ post.comments?.length || 0 }}</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer transition"
          style="color: var(--mu);"
          @click="handleShare"
        >
          <Share2 :size="18" />
        </button>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer transition"
        :style="{ color: post.savedByMe ? 'var(--cyan)' : 'var(--mu)' }"
        :title="post.savedByMe ? translate('ig.saved') : translate('ig.save')"
        @click="handleSave"
      >
        <Bookmark :size="19" :fill="post.savedByMe ? 'currentColor' : 'none'" />
      </button>
    </footer>

    <!-- Commentaires likables + réponses imbriquées -->
    <div v-if="commentsOpen" class="grid gap-3 pt-2 border-t" style="border-color: var(--bd);">
      <div v-if="post.comments?.length" class="grid gap-2.5">
        <div
          v-for="comment in post.comments"
          :key="comment.id"
          class="rounded-xl px-3.5 py-2.5 text-sm grid gap-2"
          style="background: var(--s2);"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <button
                type="button"
                class="font-extrabold text-white mr-2 cursor-pointer hover:underline"
                @click="router.push({ name: 'user-profile', params: { pseudo: comment.author } })"
              >
                {{ comment.author }}
              </button>
              <span style="color: var(--mu);">{{ comment.text }}</span>
            </div>

            <button
              type="button"
              class="inline-flex items-center gap-1 text-xs font-bold shrink-0 cursor-pointer"
              :style="{ color: comment.likedByMe ? 'var(--red)' : 'var(--mu)' }"
              @click="handleCommentLike(comment.id)"
            >
              <Heart :size="13" :fill="comment.likedByMe ? 'currentColor' : 'none'" />
              <span v-if="comment.likes">{{ comment.likes }}</span>
            </button>
          </div>

          <button
            type="button"
            class="inline-flex items-center gap-1 text-[11px] font-bold w-fit cursor-pointer"
            style="color: var(--cyan);"
            @click="openReply(comment.id)"
          >
            <CornerDownRight :size="12" />
            <span>{{ translate('ig.reply') }}</span>
          </button>

          <!-- Réponses -->
          <div v-if="comment.replies?.length" class="grid gap-1.5 pl-3 border-l-2" style="border-color: var(--bd);">
            <div v-for="reply in comment.replies" :key="reply.id" class="text-xs">
              <span class="font-extrabold text-white mr-1.5">{{ reply.author }}</span>
              <span style="color: var(--mu);">{{ reply.text }}</span>
            </div>
          </div>

          <!-- Saisie de réponse -->
          <form v-if="replyTargetId === comment.id" class="flex items-center gap-2" @submit.prevent="submitReply(comment.id)">
            <input
              v-model="replyDraft"
              type="text"
              class="oc-input py-1.5 text-xs"
              :placeholder="translate('post.replyPlaceholder', { author: comment.author })"
            />
            <button type="submit" class="oc-btn oc-btn-cyan py-1.5 px-3 text-xs shrink-0">
              <Send :size="13" />
            </button>
          </form>
        </div>
      </div>

      <form class="flex items-center gap-2" @submit.prevent="handleCommentSubmit">
        <input
          v-model="commentDraft"
          type="text"
          class="oc-input py-2.5 text-sm"
          :placeholder="translate('post.addComment')"
        />
        <button type="submit" class="oc-btn oc-btn-cyan px-3.5 py-2.5 shrink-0" :aria-label="translate('common.send')">
          <Send :size="16" />
        </button>
      </form>
    </div>

    <SharePostDialog
      :open="shareDialogOpen"
      :post="post"
      @close="shareDialogOpen = false"
    />
  </article>
</template>
