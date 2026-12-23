import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  deleteLibraryEntry,
  fetchUserLibrary,
  saveLibraryEntry,
} from '@/services/firebase/firestore.js'
import { firebaseAuth } from '@/services/firebase/config.js'
import { useXpStore } from './xp.js'
import { canEarnLibraryXp, recordLibraryXpAction } from '@/utils/libraryXpQuota.js'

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
  const entry = LIBRARY_STATUSES.find((item) => item.id === statusId)
  if (!entry) return statusId
  return type === 'MANGA' ? entry.labelManga : entry.labelAnime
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
    const mediaId = String(media.id || media.mediaId)
    const isNew = !hasMedia(mediaId)

    const entry = {
      id: mediaId,
      mediaId,
      type: media.type || 'ANIME',
      title: media.title?.english || media.title?.romaji || media.title || 'Œuvre',
      coverUrl: media.coverImage?.medium || media.coverImage?.large || media.coverUrl || '',
      seasonYear: media.seasonYear || null,
      genres: Array.isArray(media.genres) ? media.genres.slice(0, 4) : [],
      siteUrl: media.siteUrl || '',
      status,
      progress: Number(media.progress) || 0,
      favorite: Boolean(media.favorite),
      updatedAt: Date.now(),
    }

    const existingIndex = items.value.findIndex((i) => String(i.mediaId) === mediaId)
    if (existingIndex >= 0) {
      items.value[existingIndex] = { ...items.value[existingIndex], ...entry }
    } else {
      items.value.unshift(entry)
    }

    if (uid) {
      try {
        await saveLibraryEntry(uid, mediaId, entry)
      } catch (error) {
        console.error('[OtakuClash] Erreur sauvegarde bibliothèque :', error)
      }
    }

    // Récompense +5 XP lors de l'ajout d'une nouvelle œuvre (limite 10/jour)
    if (isNew && canEarnLibraryXp(uid, 'add')) {
      recordLibraryXpAction(uid, 'add')
      useXpStore().awardXp(5, entry.type === 'MANGA' ? 'Ajout lecture' : 'Ajout anime')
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
    if (!target) return
    const prev = Number(target.progress) || 0
    const next = Math.max(0, Number(nextValue) || 0)
    target.progress = next
    target.updatedAt = Date.now()

    const uid = firebaseAuth.currentUser?.uid
    if (uid) {
      try {
        await saveLibraryEntry(uid, mediaId, { progress: next })
      } catch (error) {
        console.error('[OtakuClash] Erreur progression bibliothèque :', error)
      }
    }

    // Récompense +5 XP à chaque nouveau jalon de chapitre/épisode (sans récompenser les retraits)
    if (next > prev && canEarnLibraryXp(uid, 'progress')) {
      recordLibraryXpAction(uid, 'progress')
      useXpStore().awardXp(5, target.type === 'MANGA' ? 'Chapitre lu' : 'Épisode vu')
    }
  }

  async function incrementProgress(mediaId, delta = 1) {
    const target = items.value.find((i) => String(i.mediaId) === String(mediaId))
    if (!target) return
    await setProgress(mediaId, (Number(target.progress) || 0) + delta)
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
    incrementProgress,
    toggleFavorite,
    removeEntry,
  }
})
