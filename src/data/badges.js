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
    id: 'bookworm',
    label: 'Bibliophile',
    desc: 'Ajouter au moins 10 œuvres dans sa bibliothèque.',
    icon: 'book',
    check: (ctx) => ctx.libraryCount >= 10,
  },
  {
    id: 'group_host',
    label: 'Hôte de groupe',
    desc: 'Créer un groupe communautaire.',
    icon: 'users',
    check: (ctx) => ctx.groupsCreated >= 1,
  },
  {
    id: 'event_regular',
    label: 'Régulier',
    desc: 'Participer à au moins 3 événements.',
    icon: 'calendar',
    check: (ctx) => ctx.eventsJoined >= 3,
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
