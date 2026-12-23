# OtakuClash — Suivi complet des tâches (`Task.MD`)

Aligné sur `Docs/OtakuClash.md` (Vue 3 + Vite + JS pur + CSS + Tailwind CSS + DaisyUI + Firebase + Cloudinary + Lingui + Fuse.js).

## Règles validées
- Zéro TypeScript, zéro React.
- Palette et élévations 3D issues de `otaku-clash.pages.dev`.
- Une seule barre de navigation en bas.
- Aucune alerte native (`alert()`), uniquement des toasts.
- Aucune erreur technique/prod exposée dans l'interface : détails dans `console.error`, vues dédiées `403`, `404`, `429`, `502` via `useFirebaseError`.
- Données de démonstration isolées dans `src/data/seed.js` et chargées via `import.meta.glob` (`src/data/demoLoader.js`) : supprimer `seed.js` n'affecte jamais le fonctionnement de l'app.
- Upload direct des photos de profil et médias avec compression client avant envoi Cloudinary.
- Détection automatique de la langue du navigateur + changement manuel (`fr`, `en`, `es`).

---

## Phase 1 — Fondations & Sécurité UI
- [x] `.gitignore`, Git initialisé, commits réguliers
- [x] Palette 3D `otaku-clash.pages.dev`, Tailwind v4 + DaisyUI 5, une seule navbar en bas
- [x] Authentification Email + Google étape par étape (`AuthModal.vue`)
- [x] Onboarding progressif : pseudo → photo compressée Cloudinary → langue UI → langues de contenu (max 3)
- [x] Product Tour interactif spotlight (`ProductTour.vue`, `tour.js`, `tourSteps.js`)
- [x] Gestion centralisée des erreurs Firebase (`useFirebaseError.js`, `stores/error.js`, `GlobalErrorOverlay.vue`, pages `403`, `404`, `429`, `502`)
- [x] Pages légales complètes (`PrivacyPolicyPage.vue`, `DmcaPage.vue`)
- [x] Badge **Fondateur** vérifié sur les 2 emails autorisés (`founders.js` + `firestore.rules`)
- [x] `firestore.rules` créé en dernier

## Phase 2 — Réseau social façon Instagram Web
- [x] Fil ouvert en lecture sans compte, connexion requise pour interagir
- [x] Stories temporaires (barre horizontale, ajout, visionneuse plein écran)
- [x] Types de publications : `quiz`, `citation` (avec bannières), `image`, `video`
- [x] Hashtags cliquables et filtrage par langue de contenu
- [x] Double-clic Like + cœur animé, Enregistrer/Favoris, Partager, Signaler (toast discret)
- [x] Commentaires avec Likes et Réponses imbriquées
- [x] Profils publics (`/u/:pseudo`) cliquables depuis les posts et le classement
- [x] Suivre / Se désabonner & Blocage strict (`« Vous avez été bloqué par cet utilisateur. »`)
- [x] Upload direct photo de profil avec compression client avant Cloudinary
- [x] Onglets `Publications` / `Enregistrés` sur le profil personnel
- [x] Pagination Firestore temps réel et synchronisation complète des posts/likes/commentaires
- [x] Notifications internes modulaires (`NotificationsPage.vue`, `NotificationItem.vue`, `stores/notifications.js`, `services/firebase/notifications.js`)

## Phase 3 — Explorer & AniList
- [x] Recherche floue avec `fuse.js` (`src/services/search/fuzzy.js`)
- [x] Recherche d'œuvres via AniList API (`src/services/anilist/client.js`)
- [x] Bibliothèque personnelle complète (`LibraryPage.vue`, `stores/library.js`, 6 statuts, favoris, progression ép./chap., stats et ajout direct depuis Explorer)
- [ ] Fiches d'œuvres `#œuvre` intégrées dans les conversations

## Phase 4 — Forums, Groupes & Messagerie
- [x] Discussions de groupe avec sélecteur d'emojis PC léger (`EmojiPicker.vue`)
- [x] Retrait pour tous < 15s / suppression locale > 15s
- [x] Forums structurés par catégories (`ForumsPage.vue`, `ForumTopicCard.vue`, `stores/forums.js`, `services/firebase/forums.js`)
- [x] Groupes temps réel style WhatsApp (admins, promotion/retrait admin, impossible de virer un admin, épinglage, réponses, médias 5/jour)
- [x] Messagerie privée 1-à-1 temps réel (`MessagesPage.vue`, `stores/dm.js`, `services/firebase/dm.js`)
- [ ] Messages vocaux dans les chats

## Phase 5 — XP, Progression & Classements
- [x] Formule de niveau, 3 familles de rangs (Lettres, Compétitif, RPG), sons Web Audio désactivables
- [x] Classement XP dans Explorer
- [x] Badges communautaires sur le profil (`BadgesPanel.vue`, `data/badges.js`)
- [ ] Quêtes (quotidiennes/hebdo/mensuelles/annuelles) et transactions XP côté serveur

## Phase 6 — Administration & Modération
- [x] Espace modération / administration desktop (`AdminPage.vue`, `stores/admin.js`, `services/firebase/admin.js`, `mod_stats`, signalements, gestion des rôles)
