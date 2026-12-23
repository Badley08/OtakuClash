<script setup>
import { computed, ref, watch } from 'vue'
import {
  X,
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  Image as ImageIcon,
  Video,
  Quote,
} from 'lucide-vue-next'
import CitationBanner from '@/components/posts/CitationBanner.vue'
import { usePostsStore } from '@/stores/posts.js'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { useSettingsStore } from '@/stores/settings.js'
import { useToastStore } from '@/stores/toast.js'
import { extractHashtags, validateMediaFile } from '@/utils/validation.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import { getLanguageLabel } from '@/utils/formatters.js'
import { translate } from '@/i18n/index.js'

// Modale de création progressive en 3 étapes courtes (réduit la charge cognitive)
const postsStore = usePostsStore()
const auth = useAuthStore()
const xpStore = useXpStore()
const settings = useSettingsStore()
const toast = useToastStore()

const step = ref(1) // 1 = Type, 2 = Contenu, 3 = Détails & publication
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
  { id: 'citation', icon: Quote, label: 'post.citation', desc: 'Réplique culte avec bannière' },
  { id: 'quiz', icon: HelpCircle, label: 'post.quiz', desc: 'Question à 4 choix (+XP)' },
  { id: 'image', icon: ImageIcon, label: 'post.image', desc: 'Fanart, capture ou photo' },
  { id: 'video', icon: Video, label: 'post.video', desc: 'Clip court ou edit anime' },
]

watch(
  () => postsStore.createModalOpen,
  (isOpen) => {
    if (isOpen) {
      step.value = 1
      language.value = settings.uiLocale || 'fr'
    }
  }
)

const progressPercent = computed(() => Math.round((step.value / 3) * 100))

const stepSubtitle = computed(() => {
  if (step.value === 1) return 'Étape 1 / 3 · Choisis le format'
  if (step.value === 2) return 'Étape 2 / 3 · Ajoute ton contenu'
  return 'Étape 3 / 3 · Titre, langue & hashtags'
})

function closeModal() {
  postsStore.createModalOpen = false
}

function chooseType(id) {
  postType.value = id
  step.value = 2
}

function goBack() {
  if (step.value > 1) step.value -= 1
}

function handleFileSelect(event) {
  const file = event.target.files?.[0]
  if (!file) return
  const check = validateMediaFile(file, postType.value === 'video' ? 'video' : 'image')
  if (!check.ok) {
    toast.error('Fichier refusé : vérifie le format et la taille (5 Mo image, 20 Mo vidéo).')
    event.target.value = ''
    return
  }
  localFile.value = file
}

function nextFromContent() {
  if (postType.value === 'citation') {
    if (!citationText.value.trim() || !citationSpeaker.value.trim()) {
      toast.warning('Renseigne la citation et son auteur.')
      return
    }
  } else if (postType.value === 'quiz') {
    const cleaned = quizOptions.value.map((opt) => opt.trim())
    if (!quizQuestion.value.trim() || cleaned.some((opt) => !opt)) {
      toast.warning('Complète la question et les 4 réponses.')
      return
    }
  } else if (!localFile.value && !mediaUrl.value.trim()) {
    toast.warning('Importe un fichier ou ajoute un lien média.')
    return
  }
  step.value = 3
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
    isPrivate: Boolean(auth.profile?.isPrivate),
    title: title.value.trim(),
    description: description.value.trim(),
    hashtags: tags,
    author: {
      uid: auth.user?.uid || '',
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
      payload.citation = {
        text: citationText.value.trim(),
        speaker: citationSpeaker.value.trim(),
        source: citationSource.value.trim(),
        bannerTheme: citationTheme.value,
      }
    } else if (postType.value === 'quiz') {
      payload.quiz = {
        question: quizQuestion.value.trim(),
        options: quizOptions.value.map((opt) => opt.trim()),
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
      payload.media = {
        url: finalUrl,
        caption: mediaCaption.value.trim(),
      }
    }

    await postsStore.addPost(payload)
    xpStore.awardXp(10, 'Publication')
    toast.success(translate('toast.postCreated'))
    resetForm()
    closeModal()
  } catch (error) {
    console.error('[OtakuClash] Erreur publication :', error)
    toast.error(translate('err.502Desc'))
  } finally {
    uploading.value = false
  }
}

function resetForm() {
  step.value = 1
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
      style="background: rgba(3, 6, 21, 0.84); backdrop-filter: blur(8px);"
      @click.self="closeModal"
    >
      <div class="oc-card w-full max-w-md max-h-[90vh] overflow-y-auto p-6 grid gap-5 oc-animate-pop">
        <!-- En-tête compact avec retour et fermeture -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              v-if="step > 1"
              type="button"
              class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer shrink-0"
              style="background: var(--s2); border: 2px solid var(--bd);"
              :aria-label="translate('common.back')"
              @click="goBack"
            >
              <ArrowLeft :size="16" />
            </button>
            <div class="min-w-0">
              <h2 class="text-lg font-extrabold text-white truncate">{{ translate('post.createTitle') }}</h2>
              <p class="text-[11px] font-bold" style="color: var(--cyan);">{{ stepSubtitle }}</p>
            </div>
          </div>

          <button
            type="button"
            class="w-9 h-9 rounded-xl grid place-items-center cursor-pointer shrink-0"
            style="background: var(--s2); border: 2px solid var(--bd);"
            :aria-label="translate('common.close')"
            @click="closeModal"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Barre de progression -->
        <div class="w-full h-1.5 rounded-full overflow-hidden" style="background: var(--s2);">
          <div
            class="h-full rounded-full transition-all duration-300 ease-out"
            :style="{
              width: `${progressPercent}%`,
              background: 'linear-gradient(90deg, var(--blue), var(--cyan))',
            }"
          ></div>
        </div>

        <!-- ÉTAPE 1 : Choix du format uniquement -->
        <div v-if="step === 1" class="grid grid-cols-2 gap-3 oc-animate-in">
          <button
            v-for="item in POST_TYPES"
            :key="item.id"
            type="button"
            class="p-4 rounded-2xl border-2 flex flex-col items-start gap-2 text-left cursor-pointer transition hover:scale-[1.02]"
            :style="
              postType === item.id
                ? 'background: var(--s2); border-color: var(--cyan); color: var(--cyan);'
                : 'background: var(--bg); border-color: var(--bd); color: var(--tx);'
            "
            @click="chooseType(item.id)"
          >
            <component :is="item.icon" :size="22" />
            <div>
              <p class="font-extrabold text-sm text-white">{{ translate(item.label) }}</p>
              <p class="text-[11px] font-semibold mt-0.5" style="color: var(--mu);">{{ item.desc }}</p>
            </div>
          </button>
        </div>

        <!-- ÉTAPE 2 : Contenu spécifique uniquement -->
        <form v-else-if="step === 2" class="grid gap-3.5 oc-animate-in" @submit.prevent="nextFromContent">
          <template v-if="postType === 'citation'">
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Citation</span>
              <textarea v-model="citationText" rows="3" class="oc-input resize-none" placeholder="Texte de la réplique…" required />
            </label>
            <div class="grid sm:grid-cols-2 gap-2.5">
              <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
                <span>Personnage / Auteur</span>
                <input v-model="citationSpeaker" type="text" class="oc-input" placeholder="Ex: Levi Ackerman" required />
              </label>
              <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
                <span>Œuvre</span>
                <input v-model="citationSource" type="text" class="oc-input" placeholder="Ex: Attack on Titan" />
              </label>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-bold" style="color: var(--mu);">Bannière :</span>
              <button
                v-for="theme in ['cobalt', 'crimson', 'emerald']"
                :key="theme"
                type="button"
                class="oc-chip capitalize py-1 px-3 text-xs"
                :class="{ 'oc-chip-active': citationTheme === theme }"
                @click="citationTheme = theme"
              >
                {{ theme }}
              </button>
            </div>
            <CitationBanner
              v-if="citationText.trim()"
              :citation="{
                text: citationText,
                speaker: citationSpeaker || 'Auteur',
                source: citationSource,
                bannerTheme: citationTheme,
              }"
            />
          </template>

          <template v-else-if="postType === 'quiz'">
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Question</span>
              <input v-model="quizQuestion" type="text" class="oc-input" placeholder="Ex: Quel est le titan d’Eren ?" required />
            </label>
            <div class="grid sm:grid-cols-2 gap-2">
              <input
                v-for="(_, index) in quizOptions"
                :key="index"
                v-model="quizOptions[index]"
                type="text"
                class="oc-input text-sm"
                :placeholder="`Réponse ${index + 1}`"
                required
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

          <template v-else>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Importer un fichier ({{ postType === 'video' ? 'max 20 Mo' : 'max 5 Mo' }})</span>
              <input
                type="file"
                class="oc-input text-xs"
                :accept="postType === 'video' ? 'video/*' : 'image/*'"
                @change="handleFileSelect"
              />
            </label>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Ou lien direct (optionnel)</span>
              <input v-model="mediaUrl" type="url" class="oc-input" placeholder="https://..." />
            </label>
            <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
              <span>Légende (optionnelle)</span>
              <input v-model="mediaCaption" type="text" class="oc-input" placeholder="Crédit ou contexte" />
            </label>
          </template>

          <button type="submit" class="oc-btn oc-btn-cyan w-full mt-1">
            <span>Continuer</span>
            <ArrowRight :size="16" />
          </button>
        </form>

        <!-- ÉTAPE 3 : Titre, langue, hashtags & publication -->
        <form v-else class="grid gap-3.5 oc-animate-in" @submit.prevent="handleSubmit">
          <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
            <span>Titre</span>
            <input v-model="title" type="text" class="oc-input" placeholder="Titre de la publication" required autofocus />
          </label>

          <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
            <span>Langue du contenu</span>
            <select v-model="language" class="oc-input">
              <option v-for="code in ['fr', 'en', 'es', 'ja']" :key="code" :value="code">
                {{ getLanguageLabel(code) }}
              </option>
            </select>
          </label>

          <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
            <span>Hashtags</span>
            <input v-model="hashtagsText" type="text" class="oc-input" placeholder="#naruto #fanart #quiz" />
          </label>

          <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
            <span>Note (optionnelle)</span>
            <textarea v-model="description" rows="2" class="oc-input resize-none" placeholder="Ajoute un court mot…" />
          </label>

          <button type="submit" class="oc-btn oc-btn-cyan w-full mt-1" :disabled="uploading">
            {{ uploading ? translate('common.loading') : translate('post.publish') }}
          </button>
        </form>
      </div>
    </div>
  </Transition>
</template>
