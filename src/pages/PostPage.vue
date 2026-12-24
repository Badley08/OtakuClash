<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PostCard from '@/components/posts/PostCard.vue'
import ComicLoader from '@/components/common/ComicLoader.vue'
import ErrorLayout from '@/components/common/ErrorLayout.vue'
import { fetchPostById } from '@/services/firebase/firestore.js'
import { useAuthStore } from '@/stores/auth.js'
import { translate } from '@/i18n/index.js'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const post = ref(null)
const state = ref('loading')

async function loadPost() {
  const postId = String(route.params.postId || '')
  post.value = null
  state.value = 'loading'
  if (!/^[\w-]{1,150}$/.test(postId)) {
    state.value = 'not-found'
    return
  }

  try {
    const result = await fetchPostById(postId)
    if (!result) {
      state.value = 'not-found'
      return
    }

    post.value = result
    state.value = 'ready'
  } catch (error) {
    console.error('[OtakuClash] Erreur chargement du lien de publication :', error)
    if (error?.code === 'permission-denied' || error?.code === 'unauthenticated') {
      state.value = 'forbidden'
    } else if (error?.code === 'unavailable' || error?.code === 'deadline-exceeded') {
      state.value = 'unavailable'
    } else {
      state.value = 'failed'
    }
  }
}

onMounted(loadPost)
watch(() => route.params.postId, loadPost)
</script>

<template>
  <section class="oc-container grid gap-4">
    <button
      v-if="state === 'ready' || state === 'loading'"
      type="button"
      class="oc-btn oc-btn-ghost justify-self-start py-2 px-3 text-xs"
      @click="router.push({ name: 'home' })"
    >
      {{ translate('err.backHome') }}
    </button>

    <ComicLoader v-if="state === 'loading'" :label="translate('loading.post')" />

    <PostCard v-else-if="state === 'ready' && post" :post="post" />

    <ErrorLayout
      v-else-if="state === 'not-found'"
      code="404"
      :title="translate('err.postNotFoundTitle')"
      :description="translate('err.postNotFoundDesc')"
      accent="var(--yel)"
    />
    <ErrorLayout
      v-else-if="state === 'forbidden'"
      code="403"
      :title="translate('err.postPrivateTitle')"
      :description="translate('err.postPrivateDesc')"
      accent="var(--red)"
    />
    <ErrorLayout
      v-else-if="state === 'unavailable'"
      code="503"
      :title="translate('err.503Title')"
      :description="translate('err.503Desc')"
      accent="var(--yel)"
    />
    <ErrorLayout
      v-else
      code="500"
      :title="translate('err.postLoadFailedTitle')"
      :description="translate('err.postLoadFailedDesc')"
      accent="var(--red)"
    />
  </section>
</template>
