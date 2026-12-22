# OtakuClash — Suivi des tâches (`Task.MD`)

Ce document suit l'avancement de la réimplémentation d'OtakuClash (Vue 3 + Vite + JS pur + Tailwind CSS + DaisyUI + Firebase + Lingui + Fuse.js).

## Règles de projet
- Zéro TypeScript, zéro React : uniquement JavaScript, Vue 3, CSS, Tailwind CSS et DaisyUI.
- Palette et élévations 3D fidèles à `otaku-clash.pages.dev` (`#070B1F`, `#0F1635`, `#172050`, `#2A3580`, `#1F6BFF`, `#00E5FF`).
- Une seule barre de navigation en bas (pas de double navbar haut/bas).
- Aucune alerte native (`alert()`), uniquement des notifications toast fluides.
- Navigation libre sans compte obligatoire ; authentification requise uniquement pour interagir (modèle Facebook).
- Dépendances légères sous licences permissives (MIT / ISC / Apache-2.0). Aucune dépendance GPL.
- Langues UI/UX : Français (`fr`), Anglais (`en`), Espagnol (`es`) via Lingui.
- Commentaires neutres et en français.
- Architecture modulaire (un dossier/fichier par responsabilité).
- `firestore.rules` créé en toute fin de développement, après l'achèvement de tout le code applicatif.

---

## Checklist

### 1. Initialisation & Hygiène
- [x] Configurer `.gitignore` (incluant `cloud.txt` et `.env*`)
- [x] Créer `Task.MD`
- [x] Initialiser le dépôt Git et effectuer les commits après chaque étape majeure

### 2. Configuration Technique & Design System
- [x] Configurer `package.json`, `vite.config.js` et `index.html` (Montserrat + métadonnées)
- [x] Configurer Lingui (`lingui.config.js` et catalogues `fr`, `en`, `es`)
- [x] Créer le système de styles CSS modulaire (`variables.css`, `elevations.css`, `layout.css`, `animations.css`)
- [x] Créer le service de sons de montée de niveau (Web Audio API, désactivable dans les paramètres)

### 3. Services, Utilitaires & Stores (Pinia)
- [x] Configurer Firebase (`src/services/firebase/config.js`, `auth.js`, `firestore.js`)
- [x] Créer le service de recherche floue (`src/services/search/fuzzy.js` avec Fuse.js)
- [x] Créer les utilitaires (`xp.js`, `founders.js`, `validation.js`, `formatters.js`, `cloudinary.js`)
- [x] Créer les données de démonstration locales (`src/data/seed.js`, `src/data/emojis.js`)
- [x] Créer les stores Pinia (`auth.js`, `toast.js`, `settings.js`, `posts.js`, `chats.js`, `xp.js`)

### 4. Composants UI Réutilisables
- [x] Barre de navigation unique en bas (`BottomNav.vue`)
- [x] Système de toasts (`ToastContainer.vue`)
- [x] Modale d'authentification / onboarding (`AuthModal.vue` — Email + Google, pseudo, avatar, langue UI, langues de contenu)
- [x] Sélecteur d'emojis adapté PC/mobile (`EmojiPicker.vue`, zéro dépendance lourde)
- [x] Modale de création de publication (`CreatePostModal.vue` — quiz, vidéo, image, citation avec bannière, hashtags, langue)
- [x] Cartes de publication dédiées par type (`PostCard.vue`, `QuizCard.vue`, `CitationBanner.vue`, `MediaPost.vue`)

### 5. Pages Principales
- [x] Fil d'actualité (`HomePage.vue`) avec filtrage par langue de contenu et hashtags
- [x] Explorer & Recherche (`ExplorePage.vue`) avec Fuse.js et intégration AniList API
- [x] Discussions / Groupes (`ChatsPage.vue`) avec emojis PC, retrait < 15s / suppression locale > 15s
- [x] Profil (`ProfilePage.vue`) avec badge **Fondateur**, rangs (Lettres, Compétitif, RPG), modes spéciaux
- [x] Paramètres (`SettingsPage.vue`) — langue UI, langues de contenu (max 3), sons de niveau, liens légaux et erreurs

### 6. Pages d'Erreur & Pages Légales
- [x] Page `404` (`NotFoundPage.vue`)
- [x] Page `403` (`ForbiddenPage.vue`)
- [x] Page `502` (`BadGatewayPage.vue`)
- [x] Politique de confidentialité complète (`PrivacyPolicyPage.vue`)
- [x] Politique DMCA & droits d'auteur (`DmcaPage.vue`)

### 7. Finalisation & Sécurité
- [x] Rédiger `firestore.rules` (vérification des 2 emails fondateurs, rôles, blocages, XP, confidentialité)
- [x] Ajouter la connexion/inscription étape par étape et le Product Tour interactif (`ProductTour.vue`, `tour.js`, `tourSteps.js`)
- [ ] Terminer `npm install`, lancer `npm run dev` et vérifier `npm run build`
- [x] Effectuer le commit Git final du code source
