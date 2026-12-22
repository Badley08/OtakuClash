<script setup>
import { Play } from 'lucide-vue-next'

// Rendu visuel léger pour les publications de type image ou vidéo
defineProps({
  type: { type: String, required: true },
  media: { type: Object, required: true },
})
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
      <video
        v-if="media.url"
        :src="media.url"
        :poster="media.posterUrl || undefined"
        controls
        preload="metadata"
        class="w-full max-h-[420px] block bg-black"
      ></video>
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
