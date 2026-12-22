<script setup>
import { ref } from 'vue'
import { X, HelpCircle, Image as ImageIcon, Video, Quote } from 'lucide-vue-next'
import { usePostsStore } from '@/stores/posts.js'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { extractHashtags, validateMediaFile } from '@/utils/validation.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Modale de création de publication (quiz, vidéo, image, citation avec bannière)
const postsStore = usePostsStore()
const auth = useAuthStore()
const xpStore = useXpStore()
const settings = useSettingsStore()
const toast = useToastStore()

const postType = ref('citation')
const language = ref(settings.uiLocale || 'fr')
const title = ref('')
const description = ref('')
const hashtagsText = ref('')
const uploading = ref(false)

// Champs citation
const citationText = ref('')
const citationSpeaker = ref('')
const citationSource = ref('')
const citationTheme = ref('cobalt')

// Champs média
const mediaUrl = ref('')
const mediaCaption = ref('')
const localFile = ref(null)

// Champs quiz
const quizQuestion = ref('')
const quizOptions = ref(['', '', '', ''])
const quizCorrectIndex = ref(0)

const POST_TYPES = [
  { id: 'citation', icon: Quote, label: 'post.citation' },
  { id: 'quiz', icon: HelpCircle, label: 'post.quiz' },
  { id: 'image', icon: ImageIcon, label: 'post.image' },
  { id: 'video', icon: Video, label: 'post.video' },
]

function closeModal() {
  postsStore.createModalOpen = false
}

function handleFileSelect(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const check = validateMediaFile(file, postType.value === 'video' ? 'video' : 'image')
  if (!check.ok) {
    toast.error('Fichier refusé : vérifie le type et la taille maximale (5 Mo image, 20 Mo vidéo).')
    event.target.value = ''
    return
  }
  localFile.value = file
}

async function handleSubmit() {
  if (!title.value.trim()) {
    toast.warning('Ajoute un titre à ta publication.')
    return
  }

  const tags = extractHashtags(`${hashtagsText.value} ${description.value}`)
  const payload = {
    type: postType.value,
    language: language.value,
    title: title.value.trim(),
    description: description.value.trim(),
    hashtags: tags,
    author: {
      uid: auth.user?.uid || 'local-user',
      pseudo: auth.displayName,
      email: auth.user?.email || '',
      avatarUrl: auth.profile?.avatarUrl || '',
      level: xpStore.levelInfo.level,
      isFounder: auth.isFounder,
    },
  }

  uploading.value = true
  try {
    if (postType.value === 'citation') {
      if (!citationText.value.trim() || !citationSpeaker.value.trim()) {
        toast.warning('Renseigne la citation et son auteur.')
        return
      }
      payload.citation = {
        text: citationText.value.trim(),
        speaker: citationSpeaker.value.trim(),
        source: citationSource.value.trim(),
        bannerTheme: citationTheme.value,
      }
    } else if (postType.value === 'quiz') {
      const cleanedOptions = quizOptions.value.map((opt) => opt.trim())
      if (!quizQuestion.value.trim() || cleanedOptions.some((opt) => !opt)) {
        toast.warning('Complète la question et les 4 réponses du quiz.')
        return
      }
      payload.quiz = {
        question: quizQuestion.value.trim(),
        options: cleanedOptions,
        correctIndex: Number(quizCorrectIndex.value) || 0,
        xpReward: 10,
      }
    } else {
      let finalUrl = mediaUrl.value.trim()
      if (localFile.value) {
        const uploaded = await uploadMediaToCloudinary(
          localFile.value,
          postType.value === 'video' ? 'video' : 'image'
        )
        finalUrl = uploaded.url
      }
      if (!finalUrl) {
        toast.warning('Ajoute un lien média ou un fichier valide.')
        return
      }
      payload.media = {
        url: finalUrl,
        caption: mediaCaption.value.trim(),
      }
    }

    postsStore.addPost(payload)
    xpStore.awardXp(10, 'Publication')
    toast.success(translate('toast.postCreated'))
    resetForm()
    closeModal()
  } catch (error) {
    toast.error(error?.message || 'Publication impossible.')
  } finally {
    uploading.value = false
  }
}

function resetForm() {
  title.value = ''
  description.value = ''
  hashtagsText.value = ''
  citationText.value = ''
  citationSpeaker.value = ''
  citationSource.value = ''
  mediaUrl.value = ''
  mediaCaption.value = ''
  localFile.value = null
  quizQuestion.value = ''
  quizOptions.value = ['', '', '', '']
  quizCorrectIndex.value = 0
}
</script>

<template>
  <Transition name="oc-modal">
    <div
      v-if="postsStore.createModalOpen"
      class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style="background: rgba(3, 6, 21, 0.82); backdrop-filter: blur(8px);"
      @click.self="closeModal"
    >
      <div class="oc-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 grid gap-4 oc-animate-pop">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-xl font-extrabold text-white">{{ translate('post.createTitle') }}</h2>
          <button
            type="button"
            class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer"
            style="background: var(--s2); border: 2px solid var(--bd);"
            @click="closeModal"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Sélecteur de type de publication -->
        <div class="grid grid-cols-4 gap-2">
          <button
            v-for="item in POST_TYPES"
            :key="item.id"
            type="button"
            class="py-2.5 px-2 rounded-xl border-2 flex flex-col items-center gap-1 text-xs font-extrabold cursor-pointer transition"
            :style="
              postType === item.id
                ? 'background: var(--cyan); color: var(--ink); border-color: var(--cyan);'
                : 'background: var(--s2); color: var(--mu); border-color: var(--bd);'
            "
            @click="postType = item.id"
          >
            <component :is="item.icon" :size="17" />
            <span>{{ translate(item.label) }}</span>
          </button>
        </div>

        <form class="grid gap-3" @submit.prevent="handleSubmit">
          <div class="grid sm:grid-cols-3 gap-3">
            <label class="grid gap-1 text-xs font-bold sm:col-span-2" style="color: var(--mu);">
              <span>Titre</span>
              <input v-model="title" type="text" class="oc-input" placeholder="Titre de la publication" required />
            </label>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Langue</span>
              <select v-model="language" class="oc-input">
                <option v-for="code in ['fr', 'en', 'es', 'ja']" :key="code" :value="code">
                  {{ getLanguageLabel(code) }}
                </option>
              </select>
            </label>
          </div>

          <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
            <span>Description (optionnelle)</span>
            <textarea v-model="description" rows="2" class="oc-input resize-none" placeholder="Ajoute du contexte…" />
          </label>

          <!-- Champs citation -->
          <template v-if="postType === 'citation'">
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Citation</span>
              <textarea v-model="citationText" rows="2" class="oc-input resize-none" placeholder="Texte de la réplique…" />
            </label>
            <div class="grid sm:grid-cols-2 gap-3">
              <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
                <span>Personnage / Auteur</span>
                <input v-model="citationSpeaker" type="text" class="oc-input" placeholder="Ex: Levi Ackerman" />
              </label>
              <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
                <span>Œuvre</span>
                <input v-model="citationSource" type="text" class="oc-input" placeholder="Ex: Attack on Titan" />
              </label>
            </div>
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold" style="color: var(--mu);">Bannière :</span>
              <button
                v-for="theme in ['cobalt', 'crimson', 'emerald']"
                :key="theme"
                type="button"
                class="oc-chip capitalize"
                :class="{ 'oc-chip-active': citationTheme === theme }"
                @click="citationTheme = theme"
              >
                {{ theme }}
              </button>
            </div>
          </template>

          <!-- Champs quiz -->
          <template v-else-if="postType === 'quiz'">
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Question</span>
              <input v-model="quizQuestion" type="text" class="oc-input" placeholder="Ex: Quel est le nom du titan d'Eren ?" />
            </label>
            <div class="grid sm:grid-cols-2 gap-2">
              <input
                v-for="(_, index) in quizOptions"
                :key="index"
                v-model="quizOptions[index]"
                type="text"
                class="oc-input"
                :placeholder="`Réponse ${index + 1}`"
              />
            </div>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Bonne réponse</span>
              <select v-model="quizCorrectIndex" class="oc-input">
                <option :value="0">Réponse 1</option>
                <option :value="1">Réponse 2</option>
                <option :value="2">Réponse 3</option>
                <option :value="3">Réponse 4</option>
              </select>
            </label>
          </template>

          <!-- Champs image / vidéo -->
          <template v-else>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Lien {{ postType === 'video' ? 'vidéo (mp4/webm)' : 'image' }}</span>
              <input v-model="mediaUrl" type="url" class="oc-input" placeholder="https://..." />
            </label>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Ou importer un fichier ({{ postType === 'video' ? 'max 20 Mo' : 'max 5 Mo' }})</span>
              <input
                type="file"
                class="oc-input text-xs"
                :accept="postType === 'video' ? 'video/*' : 'image/*'"
                @change="handleFileSelect"
              />
            </label>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Légende</span>
              <input v-model="mediaCaption" type="text" class="oc-input" placeholder="Crédit ou contexte du média" />
            </label>
          </template>

          <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
            <span>Hashtags</span>
            <input v-model="hashtagsText" type="text" class="oc-input" placeholder="#naruto #fanart #quiz" />
          </label>

          <button type="submit" class="oc-btn oc-btn-cyan w-full mt-1" :disabled="uploading">
            {{ uploading ? translate('common.loading') : translate('post.publish') }}
          </button>
        </form>
      </div>
    </div>
  </Transition>
</template>
