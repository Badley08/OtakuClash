<script setup>
import { ExternalLink, Play } from 'lucide-vue-next'
import { computed } from 'vue'
import { isDirectVideoUrl, resolveVideoEmbed, getSafeHttpsUrl } from '@/utils/videoEmbeds.js'
import { translate } from '@/i18n/index.js'

const props = defineProps({
  type: { type: String, required: true },
  media: { type: Object, required: true },
  onOpen: { type: Boolean, default: false },
})
const emit = defineEmits(['open'])
const embed = computed(() => props.type === 'video' ? resolveVideoEmbed(props.media.url) : null)
const directVideo = computed(() => props.type === 'video' && isDirectVideoUrl(props.media.url))
const safeMediaUrl = computed(() => getSafeHttpsUrl(props.media.url))
</script>

<template>
  <div class="rounded-2xl overflow-hidden border-2 relative" style="border-color: var(--bd); background: #050918;">
    <template v-if="type === 'image'">
      <img
        :src="media.url"
        :alt="media.alt || media.caption || 'Image communautaire'"
        class="w-full max-h-[420px] object-cover block"
        loading="lazy"
      />
    </template>

    <template v-else-if="type === 'video'">
      <div v-if="embed && onOpen" class="relative aspect-video w-full grid place-items-center bg-black">
        <p class="text-sm font-extrabold text-white">{{ embed.provider }}</p>
        <button
          type="button"
          class="absolute inset-0 grid place-items-center cursor-pointer"
          :aria-label="`${embed.provider} · ${translate('video.openFeed')}`"
          @click="emit('open')"
        >
          <span class="w-14 h-14 rounded-full grid place-items-center" style="background: var(--cyan); color: var(--ink);">
            <Play :size="24" class="ml-0.5" />
          </span>
        </button>
      </div>

      <div v-else-if="embed" class="aspect-video w-full bg-black">
        <iframe
          :src="embed.src"
          :title="translate('video.embeddedTitle', { provider: embed.provider })"
          class="w-full h-full border-0"
          loading="lazy"
          referrerpolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowfullscreen
        ></iframe>
      </div>

      <div v-else-if="directVideo" class="relative">
        <video
          :src="safeMediaUrl"
          :poster="media.posterUrl || undefined"
          :controls="!onOpen"
          :muted="onOpen"
          preload="metadata"
          playsinline
          class="w-full max-h-[420px] block bg-black"
          @click="onOpen && emit('open')"
        ></video>
        <button
          v-if="onOpen"
          type="button"
          class="absolute inset-0 grid place-items-center cursor-pointer"
          :aria-label="translate('video.openFeed')"
          @click="emit('open')"
        >
          <span class="w-14 h-14 rounded-full grid place-items-center" style="background: var(--cyan); color: var(--ink); box-shadow: 0 4px 0 var(--cyanD);">
            <Play :size="24" class="ml-0.5" />
          </span>
        </button>
      </div>

      <div v-else-if="safeMediaUrl" class="relative aspect-video w-full grid place-items-center bg-black">
        <a
          :href="safeMediaUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 text-sm font-bold"
          style="color: var(--cyan);"
        >
          <ExternalLink :size="16" />
          {{ translate('video.openExternal') }}
        </a>
      </div>

      <div v-else class="relative aspect-video w-full">
        <img
          :src="media.posterUrl"
          :alt="media.caption || 'Aperçu vidéo'"
          class="w-full h-full object-cover"
          loading="lazy"
        />
        <div
          class="absolute inset-0 flex flex-col items-center justify-center gap-2"
          style="background: linear-gradient(180deg, rgba(4,10,30,0.2) 0%, rgba(4,10,30,0.68) 100%);"
        >
          <span
            class="w-14 h-14 rounded-full grid place-items-center"
            style="background: var(--cyan); color: var(--ink); box-shadow: 0 4px 0 var(--cyanD);"
          >
            <Play :size="24" class="ml-0.5" />
          </span>
          <button
            v-if="onOpen"
            type="button"
            class="absolute inset-0 cursor-pointer"
            :aria-label="translate('video.openFeed')"
            @click="emit('open')"
          ></button>
          <span
            v-if="media.duration"
            class="px-3 py-1 rounded-full text-xs font-extrabold"
            style="background: rgba(4, 18, 46, 0.85); color: #fff;"
          >
            {{ media.duration }}
          </span>
        </div>
      </div>
    </template>

    <p v-if="media.caption" class="px-3.5 py-2 text-xs font-semibold" style="color: var(--mu); background: var(--s2);">
      {{ media.caption }}
    </p>
  </div>
</template>
