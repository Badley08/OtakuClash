// Chargeur optionnel des données de démonstration.
// Si le fichier src/data/seed.js est supprimé, l'application démarre normalement sans erreur.
const seedModules = import.meta.glob('./seed.js', { eager: true })
const seed = seedModules['./seed.js'] || {}

export const HAS_DEMO_DATA = Boolean(seedModules['./seed.js'])

export function getDemoPosts() {
  if (!Array.isArray(seed.SEED_POSTS)) return []
  return seed.SEED_POSTS.map((post) => ({
    ...post,
    savedByMe: false,
    comments: (post.comments || []).map((comment) => ({
      ...comment,
      likes: comment.likes || 0,
      likedByMe: false,
      replies: comment.replies || [],
    })),
  }))
}

export function getDemoGroups() {
  if (!Array.isArray(seed.SEED_GROUPS)) return []
  return seed.SEED_GROUPS.map((group) => ({
    ...group,
    messages: [...(group.messages || [])],
  }))
}

export function getDemoStories() {
  if (!Array.isArray(seed.SEED_STORIES)) return []
  return seed.SEED_STORIES.map((story) => ({ ...story }))
}

export function getDemoUsers() {
  if (!Array.isArray(seed.SEED_USERS)) return []
  return seed.SEED_USERS.map((user) => ({ ...user }))
}

export function getDemoLeaderboard() {
  if (!Array.isArray(seed.SEED_LEADERBOARD)) return []
  return seed.SEED_LEADERBOARD.map((entry) => ({ ...entry }))
}
