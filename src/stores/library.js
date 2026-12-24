import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  deleteLibraryEntry,
  fetchUserLibrary,
  saveLibraryEntry,
} from '@/services/firebase/firestore.js'
import { firebaseAuth } from '@/services/firebase/config.js'
import { updateLibraryProgress as updateLibraryProgressRequest } from '@/services/firebase/library.js'
import { fetchAniListMediaById } from '@/services/anilist/client.js'
import { useXpStore } from './xp.js'
import { translate } from '@/i18n/index.js'

// Statuts officiels de la bibliothèque personnelle (Docs/OtakuClash.md section 10.2)
export const LIBRARY_STATUSES = [
  { id: 'planned', labelAnime: 'À regarder', labelManga: 'À lire', label: 'Prévu' },
  { id: 'watching', labelAnime: 'En cours', labelManga: 'En cours', label: 'En cours' },
  { id: 'completed', labelAnime: 'Terminé', labelManga: 'Terminé', label: 'Terminé' },
  { id: 'paused', labelAnime: 'En pause', labelManga: 'En pause', label: 'En pause' },
  { id: 'resume', labelAnime: 'À reprendre', labelManga: 'À reprendre', label: 'À reprendre' },
  { id: 'dropped', labelAnime: 'Abandonné', labelManga: 'Abandonné', label: 'Abandonné' },
]

export function getStatusLabel(statusId, type = 'ANIME') {
  const key = statusId === 'planned'
    ? type === 'MANGA' ? 'library.status.plannedManga' : 'library.status.plannedAnime'
    : `library.status.${statusId}`
  const label = translate(key)
  return label === key ? statusId : label
}

// Store de la bibliothèque personnelle AniList + récompenses XP (ajout & chapitres/épisodes)
export const useLibraryStore = defineStore('library', () => {
  const items = ref([])
  const loaded = ref(false)
  const loading = ref(false)

  const stats = computed(() => {
    const total = items.value.length
    const completed = items.value.filter((i) => i.status === 'completed').length
    const active = items.value.filter((i) => i.status === 'watching').length
    const favorites = items.value.filter((i) => i.favorite).length
    const totalProgress = items.value.reduce((sum, i) => sum + (Number(i.progress) || 0), 0)
    return { total, completed, active, favorites, totalProgress }
  })

  function hasMedia(mediaId) {
    return items.value.some((item) => String(item.mediaId) === String(mediaId))
  }

  async function loadLibrary(uid = firebaseAuth.currentUser?.uid) {
    if (!uid) {
      items.value = []
      loaded.value = true
      return
    }
    loading.value = true
    try {
      items.value = await fetchUserLibrary(uid)
      loaded.value = true
    } catch (error) {
      console.error('[OtakuClash] Erreur chargement bibliothèque :', error)
      items.value = []
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  async function fetchPublicLibraryForUser(uid) {
    if (!uid) return []
    try {
      return await fetchUserLibrary(uid)
    } catch (error) {
      console.error('[OtakuClash] Erreur lecture bibliothèque publique :', error)
      return []
    }
  }

  async function addOrUpdateMedia(media, status = 'planned') {
    const uid = firebaseAuth.currentUser?.uid
    if (uid && !loaded.value) await loadLibrary(uid)
    const mediaId = String(media.id || media.mediaId)
    const isNew = !hasMedia(mediaId)
    const verifiedMedia = isNew ? await fetchAniListMediaById(mediaId) : null
    if (verifiedMedia && !verifiedMedia.type) throw new Error('invalid_anilist_media_type')
    const existingIndex = items.value.findIndex((i) => String(i.mediaId) === mediaId)
    const previousEntry = existingIndex >= 0 ? { ...items.value[existingIndex] } : null
    const existingEntry = existingIndex >= 0 ? items.value[existingIndex] : null

    const entry = {
      id: mediaId,
      mediaId,
      type: verifiedMedia?.type || media.type || 'ANIME',
      maxProgress: existingEntry
        ? Number(existingEntry.maxProgress) || 0
        : verifiedMedia.maxProgress,
      title: media.title?.english || media.title?.romaji || media.title || 'Œuvre',
      coverUrl: media.coverImage?.medium || media.coverImage?.large || media.coverUrl || '',
      seasonYear: media.seasonYear || null,
      genres: Array.isArray(media.genres) ? media.genres.slice(0, 4) : [],
      siteUrl: media.siteUrl || '',
      status,
      progress: existingEntry ? Number(existingEntry.progress) || 0 : Number(media.progress) || 0,
      favorite: Boolean(media.favorite),
      updatedAt: Date.now(),
    }

    if (existingIndex >= 0) {
      items.value[existingIndex] = { ...items.value[existingIndex], ...entry }
    } else {
      items.value.unshift(entry)
    }

    if (uid) {
      try {
        const persistedEntry = { ...entry }
        if (existingEntry) {
          delete persistedEntry.progress
          delete persistedEntry.maxProgress
        }
        await saveLibraryEntry(uid, mediaId, persistedEntry)
      } catch (error) {
        console.error('[OtakuClash] Erreur sauvegarde bibliothèque :', error)
        if (previousEntry) items.value[existingIndex] = previousEntry
        else items.value = items.value.filter((item) => String(item.mediaId) !== mediaId)
        throw error
      }
    }

    if (isNew && uid) {
      await useXpStore().awardXp(
        'library_add',
        { resourceId: mediaId },
        entry.type === 'MANGA' ? translate('xp.libraryAddManga') : translate('xp.libraryAddAnime')
      )
    }
    return entry
  }

  async function updateStatus(mediaId, status) {
    const target = items.value.find((i) => String(i.mediaId) === String(mediaId))
    if (!target) return
    target.status = status
    target.updatedAt = Date.now()
    const uid = firebaseAuth.currentUser?.uid
    if (uid) {
      try {
        await saveLibraryEntry(uid, mediaId, { status })
      } catch (error) {
        console.error('[OtakuClash] Erreur statut bibliothèque :', error)
      }
    }
  }

  async function setProgress(mediaId, nextValue) {
    const target = items.value.find((i) => String(i.mediaId) === String(mediaId))
    if (!target) return false
    const uid = firebaseAuth.currentUser?.uid
    if (!uid) throw new Error('authentication_required')
    const next = Math.max(0, Math.floor(Number(nextValue) || 0))
    const knownMaximum = Number(target.maxProgress)
    if (Number.isInteger(knownMaximum) && knownMaximum > 0 && next > knownMaximum) {
      throw new Error('progress_exceeds_total')
    }

    try {
      const result = await updateLibraryProgressRequest(mediaId, next)
      target.progress = result.progress
      target.maxProgress = result.maxProgress
      target.updatedAt = Date.now()
      useXpStore().setServerXp(result.totalXp)
      return result
    } catch (error) {
      console.error('[OtakuClash] Erreur progression AniList :', error)
      throw error
    }
  }

  async function toggleFavorite(mediaId) {
    const target = items.value.find((i) => String(i.mediaId) === String(mediaId))
    if (!target) return false
    target.favorite = !target.favorite
    target.updatedAt = Date.now()
    const uid = firebaseAuth.currentUser?.uid
    if (uid) {
      try {
        await saveLibraryEntry(uid, mediaId, { favorite: target.favorite })
      } catch (error) {
        console.error('[OtakuClash] Erreur favori bibliothèque :', error)
      }
    }
    return target.favorite
  }

  async function removeEntry(mediaId) {
    items.value = items.value.filter((i) => String(i.mediaId) !== String(mediaId))
    const uid = firebaseAuth.currentUser?.uid
    if (uid) {
      try {
        await deleteLibraryEntry(uid, mediaId)
      } catch (error) {
        console.error('[OtakuClash] Erreur suppression bibliothèque :', error)
      }
    }
  }

  return {
    items,
    loaded,
    loading,
    stats,
    hasMedia,
    loadLibrary,
    fetchPublicLibraryForUser,
    addOrUpdateMedia,
    updateStatus,
    setProgress,
    toggleFavorite,
    removeEntry,
  }
})
