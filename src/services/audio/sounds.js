// Synthèse de sons légers via Web Audio API (aucun fichier audio lourd à charger)

let sharedContext = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!sharedContext) {
    sharedContext = new Ctx()
  }
  if (sharedContext.state === 'suspended') {
    sharedContext.resume().catch(() => {})
  }
  return sharedContext
}

function playTone(frequency, startOffset, duration, gainLevel = 0.08, type = 'triangle') {
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime + startOffset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(frequency, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration + 0.02)
}

// Son de montée de niveau (arpège ascendant discret)
export function playLevelUpSound(enabled = true) {
  if (!enabled) return
  playTone(523.25, 0, 0.16, 0.09, 'triangle')
  playTone(659.25, 0.09, 0.18, 0.09, 'triangle')
  playTone(783.99, 0.18, 0.22, 0.1, 'sine')
  playTone(1046.5, 0.28, 0.36, 0.11, 'sine')
}

// Petit retour sonore de gain d'XP ou de quiz réussi
export function playXpGainSound(enabled = true) {
  if (!enabled) return
  playTone(587.33, 0, 0.11, 0.05, 'sine')
  playTone(880, 0.07, 0.16, 0.06, 'sine')
}
