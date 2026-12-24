<script setup>
import { ref, watch } from 'vue'
import { ExternalLink, BookOpen } from 'lucide-vue-next'
import { searchAniListMedia } from '@/services/anilist/client.js'

// Détecte la syntaxe #nom_de_l_oeuvre dans un message et affiche une fiche AniList minimaliste
const props = defineProps({
  text: { type: String, default: '' },
})

const cache = new Map()
const card = ref(null)

function extractWorkTag(raw) {
  const match = String(raw || '').match(/#([\p{L}\p{N}_-]{2,})/u)
  return match ? match[1].replace(/[_-]+/g, ' ') : ''
}

let searchRequest = 0

watch(
  () => props.text,
  async (nextText) => {
    const requestId = ++searchRequest
    const term = extractWorkTag(nextText)
    if (!term) {
      card.value = null
      return
    }
    const key = term.toLowerCase()
    if (cache.has(key)) {
      card.value = cache.get(key)
      return
    }
    try {
      const results = await searchAniListMedia(term, 1)
      const first = results[0] || null
      cache.set(key, first)
      if (requestId === searchRequest) card.value = first
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement de l’œuvre mentionnée :', error)
      if (requestId === searchRequest) card.value = null
    }
  },
  { immediate: true }
)
</script>

<template>
  <a
    v-if="card"
    :href="card.siteUrl"
    target="_blank"
    rel="noopener noreferrer"
    class="mt-1 rounded-xl p-2 border flex items-center gap-2.5 no-underline transition hover:brightness-110"
    style="background: rgba(4, 18, 46, 0.72); border-color: var(--bd);"
  >
    <img
      v-if="card.coverImage?.medium"
      :src="card.coverImage.medium"
      :alt="card.title?.romaji"
      class="w-10 h-14 object-cover rounded-lg shrink-0"
      loading="lazy"
    />
    <div v-else class="w-10 h-14 rounded-lg grid place-items-center shrink-0" style="background: var(--s2);">
      <BookOpen :size="14" style="color: var(--cyan);" />
    </div>
    <div class="min-w-0 flex-1 grid gap-0.5">
      <p class="text-xs font-extrabold text-white truncate">
        {{ card.title?.english || card.title?.romaji }}
      </p>
      <p class="text-[10px] font-bold" style="color: var(--cyan);">
        {{ card.type }} · {{ card.seasonYear || '—' }}
      </p>
      <p class="text-[10px] truncate" style="color: var(--mu);">
        {{ (card.genres || []).slice(0, 2).join(', ') }}
      </p>
    </div>
    <ExternalLink :size="13" style="color: var(--mu);" class="shrink-0" />
  </a>
</template>
