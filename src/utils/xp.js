// Barème initial de progression XP et des trois familles de rangs

export function xpForNextLevel(level) {
  const current = Math.max(1, Number(level) || 1)
  return 100 + (current - 1) * 50
}

export function getLevelFromXp(totalXp) {
  let remaining = Math.max(0, Number(totalXp) || 0)
  let level = 1
  let required = xpForNextLevel(level)

  while (remaining >= required) {
    remaining -= required
    level += 1
    required = xpForNextLevel(level)
  }

  return {
    level,
    currentXp: remaining,
    requiredXp: required,
    progressPercent: Math.min(100, Math.round((remaining / required) * 100)),
  }
}

const RANK_THRESHOLDS = [
  { min: 0, letter: 'E', competitive: 'Bronze', rpg: 'Novice' },
  { min: 500, letter: 'D', competitive: 'Argent', rpg: 'Apprenti' },
  { min: 1500, letter: 'C', competitive: 'Or', rpg: 'Combattant' },
  { min: 3500, letter: 'B', competitive: 'Platine', rpg: 'Élite' },
  { min: 7000, letter: 'A', competitive: 'Diamant', rpg: 'Légende' },
  { min: 12000, letter: 'S', competitive: 'Maître', rpg: 'Monarque' },
  { min: 20000, letter: 'SS', competitive: 'Grand Maître', rpg: 'Monarque' },
  { min: 35000, letter: 'SSS', competitive: 'Grand Maître', rpg: 'Monarque' },
]

export function getRanksFromXp(totalXp) {
  const xp = Math.max(0, Number(totalXp) || 0)
  let current = RANK_THRESHOLDS[0]
  for (const tier of RANK_THRESHOLDS) {
    if (xp >= tier.min) current = tier
  }
  return current
}

export const XP_DAILY_CAPS = Object.freeze({
  post: { amount: 10, max: 2 },
  like: { amount: 2, max: 5 },
  comment: { amount: 3, max: 5 },
  quiz: { amount: 10, max: 3 },
})
