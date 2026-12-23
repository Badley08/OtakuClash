// Définition des badges communautaires et conditions de déblocage
export const BADGE_DEFINITIONS = [
  {
    id: 'first_post',
    label: 'Premier pas',
    desc: 'Publier sa première création sur le fil.',
    icon: 'sparkles',
    check: (ctx) => ctx.postsCount >= 1,
  },
  {
    id: 'collector',
    label: 'Collectionneur',
    desc: 'Ajouter au moins 3 œuvres dans sa bibliothèque.',
    icon: 'book',
    check: (ctx) => ctx.libraryCount >= 3,
  },
  {
    id: 'rising',
    label: 'Membre actif',
    desc: 'Atteindre au moins 500 XP (Rang D).',
    icon: 'zap',
    check: (ctx) => ctx.totalXp >= 500,
  },
  {
    id: 'founder',
    label: 'Fondateur',
    desc: 'Badge réservé aux comptes fondateurs vérifiés.',
    icon: 'crown',
    check: (ctx) => ctx.isFounder,
  },
]
