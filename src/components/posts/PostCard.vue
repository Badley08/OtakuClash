<script setup>
import { ref } from 'vue'
import { Heart, MessageCircle, Share2, Send, Globe } from 'lucide-vue-next'
import AvatarBadge from '@/components/common/AvatarBadge.vue'
import FounderBadge from '@/components/common/FounderBadge.vue'
import QuizCard from '@/components/posts/QuizCard.vue'
import CitationBanner from '@/components/posts/CitationBanner.vue'
import MediaPost from '@/components/posts/MediaPost.vue'
import { usePostsStore } from '@/stores/posts.js'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { useToastStore } from '@/stores/toast.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { formatRelativeTime, getLanguageLabel } from '@/utils/formatters.js'
import { isFounderEmail } from '@/utils/founders.js'
import { translate } from '@/i18n/index.js'

// Carte unifiée de publication (quiz, vidéo, image ou citation)
const props = defineProps({
  post: { type: Object, required: true },
})

const emit = defineEmits(['hashtag'])

const postsStore = usePostsStore()
const auth = useAuthStore()
const xpStore = useXpStore()
const toast = useToastStore()
const settings = useSettingsStore()
const { requireAuth } = useAuthGuard()

const commentsOpen = ref(false)
const commentDraft = ref('')

const showFounderBadge = () =>
  Boolean(props.post.author?.isFounder || isFounderEmail(props.post.author?.email))

function handleLike() {
  requireAuth(() => {
    const liked = postsStore.toggleLike(props.post.id)
    if (liked) {
      xpStore.awardXp(2, 'Like')
    }
  })
}

function handleToggleComments() {
  commentsOpen.value = !commentsOpen.value
}

function handleCommentSubmit() {
  if (!commentDraft.value.trim()) return
  requireAuth(() => {
    postsStore.addComment(props.post.id, auth.displayName, commentDraft.value)
    commentDraft.value = ''
    commentsOpen.value = true
    xpStore.awardXp(3, 'Commentaire')
  })
}

async function handleShare() {
  const shareText = `${props.post.title} — OtakuClash`
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText)
    }
    toast.success('Lien de partage copié.')
  } catch {
    toast.info(shareText)
  }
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
  <article class="oc-card oc-card-hover p-4 sm:p-5 grid gap-4 oc-animate-in">
    <!-- En-tête auteur -->
    <header class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <AvatarBadge :name="post.author?.pseudo || 'Otaku'" :src="post.author?.avatarUrl || ''" :size="40" />
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-extrabold text-sm text-white truncate">{{ post.author?.pseudo }}</span>
            <FounderBadge v-if="showFounderBadge()" compact />
            <span
              class="text-[11px] font-bold px-2 py-0.5 rounded-full"
              style="background: var(--s2); color: var(--cyan);"
            >
              Nv. {{ post.author?.level || 1 }}
            </span>
          </div>
          <p class="text-xs font-semibold" style="color: var(--mu);">
            {{ formatRelativeTime(post.createdAt, settings.uiLocale) }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <span
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border"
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
      </div>
    </header>

    <!-- Titre & description -->
    <div class="grid gap-1">
      <h3 class="text-base sm:text-lg font-extrabold text-white leading-snug">{{ post.title }}</h3>
      <p v-if="post.description" class="text-sm leading-relaxed" style="color: var(--mu);">
        {{ post.description }}
      </p>
    </div>

    <!-- Contenu spécifique selon le type -->
    <QuizCard v-if="post.type === 'quiz' && post.quiz" :post-id="post.id" :quiz="post.quiz" />
    <CitationBanner v-else-if="post.type === 'citation' && post.citation" :citation="post.citation" />
    <MediaPost v-else-if="(post.type === 'image' || post.type === 'video') && post.media" :type="post.type" :media="post.media" />

    <!-- Hashtags -->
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

    <!-- Actions -->
    <footer class="flex items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--bd);">
      <div class="flex items-center gap-4">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer transition"
          :style="{ color: post.likedByMe ? 'var(--red)' : 'var(--mu)' }"
          @click="handleLike"
        >
          <Heart :size="18" :fill="post.likedByMe ? 'currentColor' : 'none'" />
          <span>{{ post.likes }}</span>
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer transition"
          style="color: var(--mu);"
          @click="handleToggleComments"
        >
          <MessageCircle :size="18" />
          <span>{{ post.comments?.length || 0 }}</span>
        </button>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 font-bold text-sm cursor-pointer transition"
        style="color: var(--mu);"
        @click="handleShare"
      >
        <Share2 :size="17" />
      </button>
    </footer>

    <!-- Commentaires -->
    <div v-if="commentsOpen" class="grid gap-3 pt-2 border-t" style="border-color: var(--bd);">
      <div v-if="post.comments?.length" class="grid gap-2">
        <div
          v-for="comment in post.comments"
          :key="comment.id"
          class="rounded-xl px-3.5 py-2.5 text-sm"
          style="background: var(--s2);"
        >
          <span class="font-extrabold text-white mr-2">{{ comment.author }}</span>
          <span style="color: var(--mu);">{{ comment.text }}</span>
        </div>
      </div>

      <form class="flex items-center gap-2" @submit.prevent="handleCommentSubmit">
        <input
          v-model="commentDraft"
          type="text"
          class="oc-input py-2.5 text-sm"
          :placeholder="translate('post.addComment')"
        />
        <button type="submit" class="oc-btn oc-btn-cyan px-3.5 py-2.5 shrink-0" aria-label="Envoyer">
          <Send :size="16" />
        </button>
      </form>
    </div>
  </article>
</template>
