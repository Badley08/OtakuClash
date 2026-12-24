<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, MessageSquareText, Plus } from 'lucide-vue-next'
import ForumTopicCard from '@/components/forums/ForumTopicCard.vue'
import ComicLoader from '@/components/common/ComicLoader.vue'
import { FORUM_CATEGORIES, useForumsStore } from '@/stores/forums.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { translate } from '@/i18n/index.js'

// Page Forums communautaires structurés par catégories
const router = useRouter()
const forums = useForumsStore()
const auth = useAuthStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const creating = ref(false)
const title = ref('')
const body = ref('')
const category = ref('anime')

onMounted(() => {
  if (!forums.loaded) {
    forums.loadTopics()
  }
})

const filteredTopics = computed(() => {
  if (forums.activeCategory === 'all') return forums.topics
  return forums.topics.filter((t) => t.category === forums.activeCategory)
})

function openCreate() {
  requireAuth(() => {
    creating.value = !creating.value
  })
}

async function submitTopic() {
  if (!title.value.trim() || !body.value.trim()) return
  await forums.createTopic({
    title: title.value,
    body: body.value,
    category: category.value,
    author: auth.displayName,
  })
  title.value = ''
  body.value = ''
  creating.value = false
  toast.success(translate('forums.published'))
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
          @click="router.back()"
        >
          <ArrowLeft :size="18" />
        </button>
        <h1 class="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <MessageSquareText :size="20" style="color: var(--cyan);" />
          <span>{{ translate('forums.title') }}</span>
        </h1>
      </div>

      <button type="button" class="oc-btn oc-btn-cyan py-2 px-3.5 text-xs" @click="openCreate">
        <Plus :size="15" />
        <span>{{ translate('forums.newTopic') }}</span>
      </button>
    </header>

    <form v-if="creating" class="oc-card p-4 grid gap-3" @submit.prevent="submitTopic">
      <div class="grid sm:grid-cols-3 gap-2.5">
        <input v-model="title" type="text" class="oc-input sm:col-span-2 text-sm" :placeholder="translate('forums.titlePlaceholder')" required />
        <select v-model="category" class="oc-input text-sm">
          <option v-for="cat in FORUM_CATEGORIES.slice(1)" :key="cat.id" :value="cat.id">
            {{ translate(`forums.category.${cat.id}`) }}
          </option>
        </select>
      </div>
      <textarea v-model="body" rows="3" class="oc-input resize-none text-sm" :placeholder="translate('forums.bodyPlaceholder')" required />
      <button type="submit" class="oc-btn oc-btn-cyan text-sm w-fit">{{ translate('common.publish') }}</button>
    </form>

    <div class="flex gap-2 overflow-x-auto oc-no-scrollbar pb-1">
      <button
        v-for="cat in FORUM_CATEGORIES"
        :key="cat.id"
        type="button"
        class="oc-chip"
        :class="{ 'oc-chip-active': forums.activeCategory === cat.id }"
        @click="forums.activeCategory = cat.id"
      >
        {{ translate(`forums.category.${cat.id}`) }}
      </button>
    </div>

    <ComicLoader
      v-if="forums.loading && !forums.loaded"
      :label="translate('loading.forums')"
    />

    <div v-else-if="filteredTopics.length" class="grid gap-3">
      <ForumTopicCard v-for="topic in filteredTopics" :key="topic.id" :topic="topic" />
    </div>

    <div v-else class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
      {{ translate('forums.empty') }}
    </div>
  </section>
</template>
