import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useSettingsStore } from '@/stores/settings.js'

const STORAGE_KEY = 'otakuclash_section_tips_v1'
const TIPS_BY_ROUTE = {
  home: [
    { id: 'feed-filter-format', selector: '[data-tip="feed-filter-format"]', titleKey: 'tips.feedFormatTitle', descriptionKey: 'tips.feedFormatDesc' },
    { id: 'feed-filter-languages', selector: '[data-tip="feed-filter-languages"]', titleKey: 'tips.feedLanguageTitle', descriptionKey: 'tips.feedLanguageDesc' },
    { id: 'feed-following', selector: '[data-tip="feed-following"]', titleKey: 'tips.feedFollowingTitle', descriptionKey: 'tips.feedFollowingDesc' },
  ],
  explore: [
    { id: 'explore-anilist', selector: '[data-tip="explore-anilist"]', titleKey: 'tips.exploreAniListTitle', descriptionKey: 'tips.exploreAniListDesc' },
    { id: 'explore-tabs', selector: '[data-tip="explore-tabs"]', titleKey: 'tips.exploreTabsTitle', descriptionKey: 'tips.exploreTabsDesc' },
  ],
  chats: [
    { id: 'chats-separate', selector: '[data-tip="chats-separate"]', titleKey: 'tips.chatsSeparateTitle', descriptionKey: 'tips.chatsSeparateDesc' },
    { id: 'groups-filter', selector: '[data-tip="groups-filter"]', titleKey: 'tips.groupsFilterTitle', descriptionKey: 'tips.groupsFilterDesc' },
    { id: 'groups-search', selector: '[data-tip="groups-search"]', titleKey: 'tips.groupsSearchTitle', descriptionKey: 'tips.groupsSearchDesc' },
  ],
  profile: [
    { id: 'profile-xp', selector: '[data-tip="profile-xp"]', titleKey: 'tips.profileXpTitle', descriptionKey: 'tips.profileXpDesc' },
    { id: 'profile-checkin', selector: '[data-tip="profile-checkin"]', titleKey: 'tips.profileCheckinTitle', descriptionKey: 'tips.profileCheckinDesc' },
  ],
  library: [
    { id: 'library-search', selector: '[data-tip="library-search"]', titleKey: 'tips.librarySearchTitle', descriptionKey: 'tips.librarySearchDesc' },
    { id: 'library-progress', selector: '[data-tip="library-progress"]', titleKey: 'tips.libraryProgressTitle', descriptionKey: 'tips.libraryProgressDesc' },
  ],
  settings: [
    { id: 'settings-language', selector: '[data-tip="settings-ui-language"]', titleKey: 'tips.settingsLanguageTitle', descriptionKey: 'tips.settingsLanguageDesc' },
    { id: 'settings-theme', selector: '[data-tip="settings-theme"]', titleKey: 'tips.settingsThemeTitle', descriptionKey: 'tips.settingsThemeDesc' },
    { id: 'settings-sounds', selector: '[data-tip="settings-sounds"]', titleKey: 'tips.settingsSoundsTitle', descriptionKey: 'tips.settingsSoundsDesc' },
  ],
  notifications: [
    { id: 'notifications-system', selector: '[data-tip="notifications-system"]', titleKey: 'tips.notificationsTitle', descriptionKey: 'tips.notificationsDesc' },
  ],
  admin: [
    { id: 'admin-tabs', selector: '[data-tip="admin-tabs"]', titleKey: 'tips.adminTabsTitle', descriptionKey: 'tips.adminTabsDesc' },
  ],
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    return {
      seen: Array.isArray(saved.seen) ? saved.seen : [],
      routeCursors: saved.routeCursors && typeof saved.routeCursors === 'object' ? saved.routeCursors : {},
    }
  } catch {
    return { seen: [], routeCursors: {} }
  }
}

function persistState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (error) {
    console.warn('[OtakuClash] Impossible de mémoriser les astuces consultées :', error)
  }
}

export const useSectionTipsStore = defineStore('sectionTips', () => {
  const state = readState()
  const currentTip = ref(null)
  const seenTips = ref(state.seen)
  const routeCursors = ref(state.routeCursors)
  const targetRect = ref(null)
  let showTimer = null
  let targetElement = null

  function clearHighlight() {
    targetElement?.classList.remove('oc-tip-target')
    targetElement = null
    targetRect.value = null
  }

  function measureTarget() {
    if (!targetElement?.isConnected) {
      clearHighlight()
      return
    }
    const rect = targetElement.getBoundingClientRect()
    targetRect.value = {
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      centerX: rect.left + rect.width / 2,
    }
  }

  function stop() {
    window.clearTimeout(showTimer)
    clearHighlight()
    currentTip.value = null
    window.removeEventListener('resize', measureTarget)
    window.removeEventListener('scroll', measureTarget, true)
  }

  function rememberSeen(id) {
    if (!seenTips.value.includes(id)) seenTips.value = [...seenTips.value, id]
    persistState({ seen: seenTips.value, routeCursors: routeCursors.value })
  }

  function showForRoute(routeName) {
    stop()
    const routeTips = TIPS_BY_ROUTE[routeName]
    if (!routeTips?.length) return

    const settings = useSettingsStore()
    const always = settings.showTipsAlways
    const startIndex = Number(routeCursors.value[routeName] || 0) % routeTips.length
    showTimer = window.setTimeout(() => {
      let selectedTip = null
      let selectedElement = null
      for (let offset = 0; offset < routeTips.length; offset += 1) {
        const index = (startIndex + offset) % routeTips.length
        const tip = routeTips[index]
        if (!always && seenTips.value.includes(tip.id)) continue
        const element = document.querySelector(tip.selector)
        if (!element) continue
        selectedTip = tip
        selectedElement = element
        routeCursors.value[routeName] = (index + 1) % routeTips.length
        break
      }
      if (!selectedTip || !selectedElement) return

      persistState({ seen: seenTips.value, routeCursors: routeCursors.value })
      targetElement = selectedElement
      targetElement.classList.add('oc-tip-target')
      currentTip.value = selectedTip
      measureTarget()
      window.addEventListener('resize', measureTarget)
      window.addEventListener('scroll', measureTarget, true)
      if (!always) rememberSeen(selectedTip.id)
    }, 650)
  }

  function dismiss() {
    if (currentTip.value && !seenTips.value.includes(currentTip.value.id)) {
      rememberSeen(currentTip.value.id)
    }
    stop()
  }

  return { currentTip, targetRect, showForRoute, dismiss }
})
