// Étapes du guide interactif (Product Tour) ciblant des éléments réels de l'interface
export const TOUR_STEPS = [
  {
    id: 'feed',
    selector: '[data-tour="nav-feed"]',
    titleKey: 'tour.feedTitle',
    descKey: 'tour.feedDesc',
    route: 'home',
  },
  {
    id: 'filters',
    selector: '[data-tour="feed-filters"]',
    titleKey: 'tour.filtersTitle',
    descKey: 'tour.filtersDesc',
    route: 'home',
  },
  {
    id: 'explore',
    selector: '[data-tour="nav-explore"]',
    titleKey: 'tour.exploreTitle',
    descKey: 'tour.exploreDesc',
    route: 'home',
  },
  {
    id: 'create',
    selector: '[data-tour="nav-create"]',
    titleKey: 'tour.createTitle',
    descKey: 'tour.createDesc',
    route: 'home',
  },
  {
    id: 'chats',
    selector: '[data-tour="nav-chats"]',
    titleKey: 'tour.chatsTitle',
    descKey: 'tour.chatsDesc',
    route: 'home',
  },
  {
    id: 'profile',
    selector: '[data-tour="nav-profile"]',
    titleKey: 'tour.profileTitle',
    descKey: 'tour.profileDesc',
    route: 'home',
  },
]
