<script setup>
import { computed, ref } from 'vue'
import { BookOpen, Tv, Star, ExternalLink } from 'lucide-vue-next'
import { getStatusLabel } from '@/stores/library.js'

// Vitrine modulaire des œuvres Lus (mangas/manhwas/webtoons/light novels) et Vus (anime)
const props = defineProps({
  items: { type: Array, default: () => [] },
  title: { type: String, default: 'Œuvres' },
})

const tab = ref('read') // 'read' | 'watched'

const readItems = computed(() =>
  props.items.filter((item) => item.type === 'MANGA')
)

const watchedItems = computed(() =>
  props.items.filter((item) => item.type !== 'MANGA')
)

const visibleItems = computed(() =>
  tab.value === 'read' ? readItems.value : watchedItems.value
)

function progressLabel(item) {
  const value = Number(item.progress) || 0
  if (item.type === 'MANGA') {
    return `Arrêté au chap. ${value}`
  }
  return `Arrêté à l’ép. ${value}`
}
</script>

<template>
  <div class="grid gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
        <BookOpen :size="16" style="color: var(--cyan);" />
        <span>{{ title }} ({{ items.length }})</span>
      </h3>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="oc-chip py-1 px-3 text-xs"
          :class="{ 'oc-chip-active': tab === 'read' }"
          @click="tab = 'read'"
        >
          <BookOpen :size="12" />
          <span>Lus ({{ readItems.length }})</span>
        </button>

        <button
          type="button"
          class="oc-chip py-1 px-3 text-xs"
          :class="{ 'oc-chip-active': tab === 'watched' }"
          @click="tab = 'watched'"
        >
          <Tv :size="12" />
          <span>Vus ({{ watchedItems.length }})</span>
        </button>
      </div>
    </div>

    <div v-if="visibleItems.length" class="grid sm:grid-cols-2 gap-2.5">
      <article
        v-for="item in visibleItems"
        :key="item.mediaId || item.id"
        class="rounded-xl p-2.5 border flex gap-2.5 items-center"
        style="background: var(--bg); border-color: var(--bd);"
      >
        <img
          v-if="item.coverUrl"
          :src="item.coverUrl"
          :alt="item.title"
          class="w-12 h-16 object-cover rounded-lg shrink-0"
          loading="lazy"
        />
        <div class="min-w-0 flex-1 grid gap-0.5">
          <div class="flex items-center gap-1.5">
            <h4 class="text-xs font-extrabold text-white truncate">{{ item.title }}</h4>
            <Star v-if="item.favorite" :size="11" fill="#FFC21A" color="#FFC21A" class="shrink-0" />
          </div>
          <p class="text-[11px] font-bold" style="color: var(--cyan);">
            {{ getStatusLabel(item.status, item.type) }}
          </p>
          <p class="text-[11px] font-semibold" style="color: var(--mu);">
            {{ progressLabel(item) }}
          </p>
        </div>
        <a
          v-if="item.siteUrl"
          :href="item.siteUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="p-1.5 rounded-lg shrink-0"
          style="color: var(--mu);"
          title="Voir sur AniList"
        >
          <ExternalLink :size="13" />
        </a>
      </article>
    </div>

    <p
      v-else
      class="rounded-xl p-4 text-center text-xs font-semibold border"
      style="background: var(--bg); border-color: var(--bd); color: var(--mu);"
    >
      {{
        tab === 'read'
          ? 'Aucun manga, manhua, webtoon ou light novel ajouté pour le moment.'
          : 'Aucun anime ajouté pour le moment.'
      }}
    </p>
  </div>
</template>
