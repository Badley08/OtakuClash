# OtakuClash — Suivi des tâches (`Task.MD`)

Ce document suit l'avancement de la réimplémentation d'OtakuClash (Vue 3 + Vite + Firebase + Lingui).

## Règles de projet
- Palette et élévations 3D fidèles à `otaku-clash.pages.dev` (`#070B1F`, `#0F1635`, `#172050`, `#2A3580`, `#1F6BFF`, `#00E5FF`).
- Une seule barre de navigation en bas (pas de double navbar haut/bas).
- Aucune alerte native (`alert()`), uniquement des notifications toast fluides.
- Navigation libre sans compte obligatoire ; authentification requise uniquement pour interagir (modèle Facebook).
- Dépendances légères sous licences permissives (MIT / ISC / Apache-2.0). Aucune dépendance GPL.
- Langues UI/UX : Français (`fr`), Anglais (`en`), Espagnol (`es`) via Lingui.
- Commentaires neutres et en français.
- Architecture modulaire (un dossier/fichier par responsabilité).
- `firestore.rules` est créé uniquement en toute fin de développement, après l'achèvement de tout le code applicatif.

---

## Checklist

### 1. Initialisation & Hygiène
- [x] Configurer `.gitignore` (incluant `cloud.txt` et `.env*`)
- [x] Créer `Task.MD`
- [ ] Initialiser le dépôt Git et effectuer les commits après chaque étape majeure

### 2. Configuration Technique & Design System
- [ ] Configurer `package.json`, `vite.config.js` et `index.html` (Montserrat + métadonnées)
- [ ] Configurer Lingui (`lingui.config.js` et catalogues `fr`, `en`, `es`)
- [ ] Créer le système de styles CSS modulaire (`variables.css`, `elevations.css`, `layout.css`, `animations.css`)
- [ ] Créer le service de sons de montée de niveau (Web Audio API, désactivable dans les paramètres)

### 3. Services, Utilitaires & Stores (Pinia)
- [ ] Configurer Firebase (`src/services/firebase/config.js`, `auth.js`, `firestore.js`)
- [ ] Créer les utilitaires (`xp.js`, `founders.js`, `validation.js`, `cloudinary.js`)
- [ ] Créer les données de démonstration locales (`src/data/seed.js`) pour navigation immédiate en temps réel
- [ ] Créer les stores Pinia (`auth.js`, `toast.js`, `settings.js`, `posts.js`, `chats.js`, `xp.js`)

### 4. Composants UI Réutilisables
- [ ] Barre de navigation unique en bas (`BottomNav.vue`)
- [ ] Système de toasts (`ToastContainer.vue`)
- [ ] Modale d'authentification / onboarding (`AuthModal.vue` — Email + Google, pseudo, avatar, langue UI, langues de contenu)
- [ ] Sélecteur d'emojis adapté PC/mobile (`EmojiPicker.vue`, licence MIT, sans dépendance lourde)
- [ ] Modale de création de publication (`CreatePostModal.vue` — quiz, vidéo, image, citation avec bannière, hashtags, langue)
- [ ] Cartes de publication dédiées par type (`PostCard.vue`, `QuizCard.vue`, `CitationBanner.vue`, `MediaPost.vue`)

### 5. Pages Principales
- [ ] Fil d'actualité (`HomePage.vue`) avec filtrage par langue de contenu et hashtags
- [ ] Explorer & Recherche (`ExplorePage.vue`) avec intégration AniList API (recherche anime/manga)
- [ ] Discussions / Groupes (`ChatsPage.vue`) avec emojis PC, mentions `@utilisateur` / `@all`, références `#œuvre`, retrait < 15s / suppression locale > 15s
- [ ] Profil (`ProfilePage.vue`) avec badge **Fondateur**, rangs (Lettres, Compétitif, RPG), modes spéciaux (Standard, Hikikomori, Yandere) et paramètres de confidentialité
- [ ] Paramètres (`SettingsPage.vue`) — langue UI, langues de contenu (max 3), sons de niveau, confidentialité, liens légaux

### 6. Pages d'Erreur & Pages Légales
- [ ] Page `404` (`NotFoundPage.vue`)
- [ ] Page `403` (`ForbiddenPage.vue`)
- [ ] Page `502` (`BadGatewayPage.vue`)
- [ ] Politique de confidentialité complète (`PrivacyPolicyPage.vue`)
- [ ] Politique DMCA & droits d'auteur (`DmcaPage.vue`)

### 7. Finalisation & Sécurité
- [ ] Rédiger `firestore.rules` (vérification des 2 emails fondateurs, rôles, blocages, XP, confidentialité) — en dernier uniquement
- [ ] Vérifier la compilation `npm run build` et tester l'application
- [ ] Effectuer le commit Git final
