import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { doc, onSnapshot } from 'firebase/firestore'
import { firestoreDb } from '@/services/firebase/config.js'
import { getLevelFromXp, getRanksFromXp } from '@/utils/xp.js'
import { playLevelUpSound, playXpGainSound } from '@/services/audio/sounds.js'
import { useSettingsStore } from './settings.js'
import { useToastStore } from './toast.js'
import { claimXpReward } from '@/services/firebase/xp.js'
import { translate } from '@/i18n/index.js'

// Store XP avec attribution atomique et validation par transaction/règles Firestore
export const useXpStore = defineStore('xp', () => {
  const totalXp = ref(0)

  const levelInfo = computed(() => getLevelFromXp(totalXp.value))
  const ranks = computed(() => getRanksFromXp(totalXp.value))

  function setServerXp(value) {
    totalXp.value = Math.max(0, Number(value) || 0)
  }

  function watchServerXp(uid) {
    return onSnapshot(
      doc(firestoreDb, 'users', uid),
      (snapshot) => setServerXp(snapshot.exists() ? snapshot.get('xp') : 0),
      (error) => console.error('[OtakuClash] Erreur synchronisation XP :', error)
    )
  }

  async function awardXp(action, details = {}, label = '') {
    const settings = useSettingsStore()
    const toast = useToastStore()
    const previousLevel = getLevelFromXp(totalXp.value).level

    let result
    try {
      result = await claimXpReward(action, details)
    } catch (error) {
      console.error('[OtakuClash] Erreur attribution XP :', error)
      toast.error(translate('xp.rewardFailed'))
      return { awarded: false, error: true }
    }

    setServerXp(result.totalXp)
    if (!result.awarded) return result

    const nextLevel = getLevelFromXp(totalXp.value).level

    if (nextLevel > previousLevel) {
      playLevelUpSound(settings.levelSoundsEnabled)
      toast.success(`${translate('toast.levelUp')} (Nv. ${nextLevel})`, 4200)
    } else {
      playXpGainSound(settings.levelSoundsEnabled)
      if (label) {
        toast.success(`+${result.amount} XP · ${label}`, 2400)
      }
    }
    return result
  }

  return {
    totalXp,
    levelInfo,
    ranks,
    setServerXp,
    watchServerXp,
    awardXp,
  }
})
