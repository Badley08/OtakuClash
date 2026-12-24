<script setup>
import { ref } from 'vue'
import { Palette, Upload, Check } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { saveUserProfile } from '@/services/firebase/firestore.js'
import { uploadMediaToCloudinary } from '@/services/cloudinary/upload.js'
import { validateMediaFile } from '@/utils/validation.js'
import { translate } from '@/i18n/index.js'

// Personnalisation du profil : bio, bannière compressée et couleur d'accentuation (inspiré d'otaku-clash.pages.dev)
const auth = useAuthStore()
const toast = useToastStore()

const open = ref(false)
const bio = ref(auth.profile?.bio || '')
const accentColor = ref(auth.profile?.accentColor || '#00E5FF')
const busy = ref(false)

const ACCENT_PRESETS = ['#00E5FF', '#1F6BFF', '#FF3B5C', '#1FD18B', '#FFC21A', '#A855F7']

async function uploadBanner(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (!validateMediaFile(file, 'image').ok) {
    toast.error(translate('customize.invalidImage'))
    return
  }
  busy.value = true
  try {
    const res = await uploadMediaToCloudinary(file, 'image', { maxWidth: 1200, maxHeight: 500, quality: 0.82 })
    if (!auth.user?.uid) throw new Error('unauthenticated')
    await saveUserProfile(auth.user.uid, { bannerUrl: res.url })
    if (auth.profile) auth.profile.bannerUrl = res.url
    toast.success(translate('customize.bannerUpdated'))
  } catch (error) {
    console.error('[OtakuClash] Erreur bannière :', error)
    toast.error(error?.message === 'cloudinary_not_configured'
      ? translate('media.hostingUnavailable')
      : translate('customize.bannerUploadFailed'))
  } finally {
    busy.value = false
  }
}

async function saveCustomization() {
  busy.value = true
  try {
    if (auth.profile) {
      auth.profile.bio = bio.value.trim()
      auth.profile.accentColor = accentColor.value
    }
    if (auth.user?.uid) {
      await saveUserProfile(auth.user.uid, {
        bio: bio.value.trim(),
        accentColor: accentColor.value,
      })
    }
    document.documentElement.style.setProperty('--cyan', accentColor.value)
    toast.success(translate('customize.saved'))
    open.value = false
  } catch (error) {
    console.error('[OtakuClash] Erreur personnalisation :', error)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="grid gap-2">
    <button
      type="button"
      class="oc-btn oc-btn-ghost py-2 px-3.5 text-xs w-fit"
      @click="open = !open; bio = auth.profile?.bio || ''"
    >
      <Palette :size="15" style="color: var(--cyan);" />
      <span>{{ translate('customize.profile') }}</span>
    </button>

    <div v-if="open" class="rounded-2xl p-4 border-2 grid gap-3" style="background: var(--bg); border-color: var(--bd);">
      <label class="grid gap-1 text-xs font-bold" style="color: var(--mu);">
        <span>{{ translate('customize.bio') }}</span>
        <textarea v-model="bio" rows="2" maxlength="160" class="oc-input resize-none text-xs" :placeholder="translate('customize.bioPlaceholder')" />
      </label>

      <div class="grid gap-1.5">
        <span class="text-xs font-bold" style="color: var(--mu);">{{ translate('customize.accentColor') }}</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="color in ACCENT_PRESETS"
            :key="color"
            type="button"
            class="w-7 h-7 rounded-full border-2 cursor-pointer transition hover:scale-110"
            :style="{
              background: color,
              borderColor: accentColor === color ? '#FFFFFF' : 'transparent',
            }"
            @click="accentColor = color"
          ></button>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="oc-btn oc-btn-ghost py-1.5 px-3 text-xs cursor-pointer">
          <Upload :size="13" />
          <span>{{ translate('customize.uploadBanner') }}</span>
          <input type="file" accept="image/*" class="hidden" :disabled="busy" @change="uploadBanner" />
        </label>

        <button type="button" class="oc-btn oc-btn-cyan py-1.5 px-3.5 text-xs" :disabled="busy" @click="saveCustomization">
          <Check :size="13" />
          <span>{{ translate('common.save') }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
