import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getLevelFromXp, getRanksFromXp } from '@/utils/xp.js'
import { playLevelUpSound, playXpGainSound } from '@/services/audio/sounds.js'
import { useSettingsStore } from './settings.js'
import { useToastStore } from './toast.js'
import { translate } from '@/i18n/index.js'

const STORAGE_KEY = 'otakuclash_xp_v1'

// Store local de progression XP (la validation autoritative doit rester côté serveur)
export const useXpStore = defineStore('xp', () => {
  const totalXp = ref(Number(localStorage.getItem(STORAGE_KEY)) || 120)

  const levelInfo = computed(() => getLevelFromXp(totalXp.value))
  const ranks = computed(() => getRanksFromXp(totalXp.value))

  function awardXp(amount, label = '') {
    const safeAmount = Math.max(0, Number(amount) || 0)
    if (!safeAmount) return

    const settings = useSettingsStore()
    const toast = useToastStore()
    const previousLevel = getLevelFromXp(totalXp.value).level

    totalXp.value += safeAmount
    try {
      localStorage.setItem(STORAGE_KEY, String(totalXp.value))
    } catch {
      // Ignore les erreurs de quota local
    }

    const nextLevel = getLevelFromXp(totalXp.value).level
    if (nextLevel > previousLevel) {
      playLevelUpSound(settings.levelSoundsEnabled)
      toast.success(`${translate('toast.levelUp')} (Nv. ${nextLevel})`, 4200)
    } else {
      playXpGainSound(settings.levelSoundsEnabled)
      if (label) {
        toast.success(`+${safeAmount} XP · ${label}`, 2400)
      }
    }
  }

  return {
    totalXp,
    levelInfo,
    ranks,
    awardXp,
  }
})
