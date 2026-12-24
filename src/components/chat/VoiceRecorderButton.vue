<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { Mic, Square } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

// Bouton d'enregistrement de message vocal via MediaRecorder (sans dépendance externe)
const emit = defineEmits(['recorded'])
const toast = useToastStore()

const recording = ref(false)
const seconds = ref(0)
let recorder = null
let chunks = []
let stream = null
let timer = null

function cleanup() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  if (stream) {
    stream.getTracks().forEach((track) => track.stop())
    stream = null
  }
  recording.value = false
  seconds.value = 0
}

async function toggleRecording() {
  if (recording.value && recorder) {
    recorder.stop()
    return
  }
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    toast.warning(translate('chats.voiceUnavailable'))
    return
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    chunks = []
    recorder = new MediaRecorder(stream)

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data)
      }
    }

    recorder.onstop = () => {
      const mimeType = recorder.mimeType || 'audio/webm'
      const blob = new Blob(chunks, { type: mimeType })
      const file = new File([blob], `vocal-${Date.now()}.webm`, { type: mimeType })
      cleanup()
      if (file.size > 0) {
        emit('recorded', file)
      }
    }

    recorder.start()
    recording.value = true
    seconds.value = 0
    timer = setInterval(() => {
      seconds.value += 1
      if (seconds.value >= 120 && recorder && recording.value) {
        recorder.stop()
      }
    }, 1000)
  } catch (error) {
    console.error('[OtakuClash] Erreur micro :', error)
    cleanup()
    toast.warning(translate('chats.microphoneDenied'))
  }
}

onBeforeUnmount(() => {
  cleanup()
})
</script>

<template>
  <button
    type="button"
    class="h-10 rounded-xl px-2.5 inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer border-2 transition"
    :style="
      recording
        ? 'background: var(--red); border-color: var(--red); color: #fff;'
        : 'background: var(--s2); border-color: var(--bd); color: var(--cyan);'
    "
    :title="recording ? translate('chats.stopVoice') : translate('chats.sendVoice')"
    @click="toggleRecording"
  >
    <Square v-if="recording" :size="15" />
    <Mic v-else :size="18" />
    <span v-if="recording" class="text-[11px] font-extrabold">{{ seconds }}s</span>
  </button>
</template>
