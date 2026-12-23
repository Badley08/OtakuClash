import { ref } from 'vue'

// Gestes tactiles mobiles façon WhatsApp : swipe à droite pour répondre + appui long pour le menu
export function useMessageGestures({ onReply, onLongPress }) {
  const dragX = ref(0)
  let startX = 0
  let startY = 0
  let tracking = false
  let longPressTimer = null
  let longPressTriggered = false

  const LONG_PRESS_MS = 440
  const SWIPE_REPLY_THRESHOLD = 62
  const MAX_DRAG_PX = 84

  function clearTimer() {
    if (longPressTimer) {
      clearTimeout(longPressTimer)
      longPressTimer = null
    }
  }

  function triggerHaptic() {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(14)
    }
  }

  function onTouchStart(event) {
    const touch = event.touches?.[0]
    if (!touch) return
    startX = touch.clientX
    startY = touch.clientY
    tracking = true
    longPressTriggered = false

    clearTimer()
    longPressTimer = setTimeout(() => {
      if (!tracking) return
      longPressTriggered = true
      triggerHaptic()
      if (typeof onLongPress === 'function') onLongPress()
    }, LONG_PRESS_MS)
  }

  function onTouchMove(event) {
    if (!tracking) return
    const touch = event.touches?.[0]
    if (!touch) return

    const dx = touch.clientX - startX
    const dy = touch.clientY - startY

    // Annule l'appui long si l'utilisateur fait défiler ou glisse
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      clearTimer()
    }

    // Ignore le geste si c'est un scroll vertical
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
      dragX.value = 0
      tracking = false
      return
    }

    if (dx > 0 && !longPressTriggered) {
      dragX.value = Math.min(MAX_DRAG_PX, dx * 0.85)
    }
  }

  function onTouchEnd() {
    clearTimer()
    if (tracking && dragX.value >= SWIPE_REPLY_THRESHOLD) {
      triggerHaptic()
      if (typeof onReply === 'function') onReply()
    }
    dragX.value = 0
    tracking = false
  }

  function onTouchCancel() {
    clearTimer()
    dragX.value = 0
    tracking = false
  }

  return {
    dragX,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel,
  }
}
