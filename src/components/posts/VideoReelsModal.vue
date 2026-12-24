<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { X } from 'lucide-vue-next'
import PostCard from '@/components/posts/PostCard.vue'
import { translate } from '@/i18n/index.js'

const props = defineProps({
  posts: { type: Array, required: true },
  initialPostId: { type: String, required: true },
})
const emit = defineEmits(['close'])
const scrollContainer = ref(null)

function handleKeydown(event) {
  if (event.key === 'Escape') emit('close')
}

onMounted(async () => {
  document.body.classList.add('oc-video-reels-open')
  window.addEventListener('keydown', handleKeydown)
  await nextTick()
  const initialSlide = [...(scrollContainer.value?.querySelectorAll('[data-reel-id]') || [])]
    .find((slide) => slide.dataset.reelId === props.initialPostId)
  if (initialSlide && scrollContainer.value) {
    scrollContainer.value.scrollTop = initialSlide.offsetTop
  }
})

onBeforeUnmount(() => {
  document.body.classList.remove('oc-video-reels-open')
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-[110] bg-black text-white">
      <header class="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 py-3" style="background: linear-gradient(#000b, transparent);">
        <h2 class="text-sm font-extrabold">{{ translate('video.reelsTitle') }}</h2>
        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer"
          style="background: rgba(10, 15, 30, 0.75);"
          :aria-label="translate('video.close')"
          @click="emit('close')"
        >
          <X :size="20" />
        </button>
      </header>

      <div ref="scrollContainer" class="reels-scroll">
        <section
          v-for="post in posts"
          :key="post.id"
          :data-reel-id="post.id"
          class="reel-slide"
        >
          <PostCard
            :post="post"
            reel-mode
            class="reel-post"
          />
        </section>
      </div>
    </div>
  </Teleport>
</template>

<style>
body.oc-video-reels-open {
  overflow: hidden;
}

.reels-scroll {
  width: 100%;
  height: 100dvh;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  scroll-snap-type: y mandatory;
}

.reel-slide {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 58px 12px 12px;
  scroll-snap-align: start;
  scroll-snap-stop: always;
}

.reel-post {
  width: min(680px, 100%);
  max-height: calc(100dvh - 72px);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.reel-post video {
  max-height: 55dvh;
  object-fit: contain;
}
</style>
