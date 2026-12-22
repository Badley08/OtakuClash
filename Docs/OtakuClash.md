
# OtakuClash

> Le réseau social dédié aux passionnés d'anime et de manga.

**Type de projet :** Réseau social communautaire, plateforme de discussion et de progression.  
**Fondateur :** Karlito  
**Version du document :** 1.0  
**Statut :** Spécifications générales de réimplémentation.

---

# 1. Présentation du projet

## 1.1. Concept

OtakuClash est un réseau social consacré aux passionnés d'anime et de manga.

La plateforme combine les fonctionnalités d'un réseau social moderne, d'un forum communautaire et d'un système de progression inspiré des RPG.

Elle permet aux utilisateurs de :
- Créer et personnaliser leur profil.
- Publier des contenus et interagir avec la communauté.
- Suivre d'autres utilisateurs.
- Découvrir des anime, mangas et créateurs.
- Gérer leur bibliothèque personnelle.
- Rejoindre des groupes et clubs.
- Participer à des quiz et événements.
- Gagner de l'expérience, monter de niveau et obtenir des rangs.
- Construire une réputation au sein de la communauté.

OtakuClash ne doit pas être une simple copie d'Instagram avec un thème anime. La plateforme doit posséder sa propre identité, ses propres mécaniques communautaires et son propre système de progression.

## 1.2. Vision du projet

Construire une plateforme évolutive, moderne et accessible, dans laquelle les passionnés peuvent partager leur univers, découvrir de nouvelles œuvres et développer leur identité communautaire.

Les priorités sont :
1. Une expérience utilisateur agréable.
2. Une communauté active et organisée.
3. Une progression motivante, mais équilibrée.
4. Une confidentialité réellement maîtrisée.
5. Une modération efficace.
6. Une architecture légère et économique.

---

# 2. Référence visuelle et UI/UX

## 2.1. Ancienne version

L'ancienne version constitue la référence principale pour la réimplémentation.

**URL :** https://otaku-clash.pages.dev/

La nouvelle version doit conserver l'identité visuelle de l'ancienne application, notamment :
- La palette de couleurs.
- Les couleurs d'accentuation.
- Les arrière-plans.
- Les contrastes.
- Les bordures et arrondis.
- Les composants.
- Les cartes.
- Les boutons.
- Les menus.
- La navigation.
- L'ambiance générale.

L'objectif est de réimplémenter l'application avec une architecture plus propre et de nouvelles fonctionnalités, sans abandonner son identité graphique.

Il ne faut pas simplement reprendre l'ancien code ou inventer une nouvelle direction artistique.

## 2.2. Principes UI/UX

- Design moderne et cohérent.
- Interface responsive.
- Navigation intuitive.
- Composants réutilisables.
- Animations discrètes.
- Transitions fluides.
- États de chargement et d'erreur.
- Retours visuels après les actions.
- Gestion des pages vides.
- Contrastes et lisibilité adaptés.
- Optimisation des performances.

## 2.3. Adaptation aux appareils

L'application doit être pensée mobile-first.

| Interface | Priorité |
|---|---|
| Mobile | Très élevée |
| Desktop | Élevée |
| Tablette | Élevée |
| Administration | Desktop et tablette |

Les utilisateurs doivent bénéficier d'une expérience confortable sur téléphone.

Les interfaces de modération et d'administration doivent être optimisées pour les écrans plus grands.

---

# 3. Technologies et architecture

## 3.1. Stack technique

| Domaine | Technologie |
|---|---|
| Frontend | Vue.js 3 |
| Interface | DaisyUI |
| Structure | HTML Living Standard |
| Icônes | Lucide |
| Authentification | Firebase Authentication |
| Base de données | Cloud Firestore |
| Stockage des médias | Cloudinary |
| Données anime/manga | AniList API |
| Hébergement initial | Cloudflare Pages |

## 3.2. Architecture générale

Le frontend sera développé avec Vue.js 3.

L'application devra être organisée autour de composants réutilisables, de services séparés et d'une logique métier indépendante des composants visuels.

Organisation conceptuelle :

```text
src/
├── assets/
├── components/
├── composables/
├── layouts/
├── pages/
├── router/
├── services/
│   ├── firebase/
│   ├── anilist/
│   ├── cloudinary/
│   ├── feed/
│   ├── xp/
│   └── notifications/
├── stores/
├── utils/
├── styles/
└── App.vue
```

Cette organisation constitue une base de départ et pourra évoluer selon la taille du projet.

## 3.3. Base de données

Cloud Firestore sera utilisé pour les données principales.

Collections envisagées :

```text
users
posts
comments
likes
follows
friendships
hashtags
groups
group_members
conversations
messages
notifications
reports
events
quizzes
user_library
xp_transactions
badges
mod_stats
```

Les données devront être structurées pour limiter les lectures inutiles, les écritures répétitives et les documents trop volumineux.

## 3.4. Optimisation des coûts

Le projet doit privilégier une architecture compatible avec les ressources disponibles, notamment le plan Firebase Spark lorsque ses limites le permettent.

Principes :
- Pagination des publications.
- Limitation des requêtes répétitives.
- Mise en cache des informations publiques.
- Chargement différé des médias.
- Compression des images et vidéos.
- Index Firestore adaptés.
- Réduction des écouteurs temps réel inutiles.
- Surveillance des quotas.
- Évaluation des coûts Cloudinary.
- Traitements privilégiés côté serveur lorsque nécessaires.

Les fonctionnalités qui exigent des opérations fiables côté serveur devront être étudiées selon les services Firebase disponibles et leurs éventuelles exigences de facturation.

---

# 4. Comptes et authentification

## 4.1. Authentification

Firebase Authentication sera utilisé pour gérer les comptes et les sessions.

Chaque utilisateur devra disposer d'un compte personnel.

## 4.2. Données du compte

Un compte pourra contenir :
- Identifiant unique.
- Nom d'utilisateur.
- Nom d'affichage.
- Adresse électronique.
- Photo de profil.
- Date de création.
- Rôle.
- Niveau.
- XP.
- Rangs.
- Préférences linguistiques.
- Paramètres de confidentialité.

## 4.3. Gestion des rôles

Les rôles de la plateforme sont :
- Utilisateur.
- Modérateur.
- Administrateur.
- Administrateur principal.

Les permissions doivent être vérifiées côté serveur.

Un utilisateur ne doit jamais pouvoir s'attribuer un rôle privilégié en modifiant simplement son profil ou une requête frontend.

---

# 5. Profils utilisateurs et personnalisation

## 5.1. Contenu du profil

Chaque utilisateur possède un profil personnalisable contenant :

- Photo de profil.
- Image de couverture.
- Nom d'utilisateur.
- Nom d'affichage.
- Biographie.
- Niveau.
- XP.
- Rang.
- Badges obtenus.
- Badges favoris.
- Anime favoris.
- Manga favoris.
- Statistiques personnelles.
- Publications.
- Commentaires et réponses.
- Médias publiés.
- Liens vers les réseaux sociaux.
- Thème et couleurs personnalisables.
- Statut en ligne.
- Dernière activité.

## 5.2. Confidentialité des informations

L'utilisateur doit pouvoir choisir quelles informations sont visibles.

Les options comprennent :
- Public.
- Privé.
- Visible uniquement par les abonnés ou les personnes autorisées, lorsque cette option est disponible.

La confidentialité doit pouvoir s'appliquer aux informations du profil, à la bibliothèque et aux publications.

Les paramètres privés doivent être réellement protégés par les règles d'accès, et pas simplement masqués visuellement.

## 5.3. Modes spéciaux

OtakuClash proposera des modes spéciaux de profil.

Ces modes appliquent une identité visuelle cohérente avec leur esthétique.

Exemples :

**Hikikomori**

Mode orienté vers l'isolement numérique et la confidentialité maximale.

Lorsqu'il est activé :
- Profil privé.
- Publications privées.
- Informations personnelles masquées.
- Activité fortement limitée en visibilité.
- Réduction des interactions publiques selon les paramètres du mode.

**Yandere**

Mode visuel inspiré de l'esthétique Yandere :
- Couleurs et accents correspondants.
- Présentation particulière du profil.
- Décorations et éléments graphiques spécifiques.
- Apparence personnalisée des composants du profil.

D'autres modes pourront être ajoutés.

Ces modes sont des préréglages activés volontairement par l'utilisateur. Ils ne doivent pas être attribués automatiquement en fonction de son comportement.

---

# 6. Relations et réseau social

## 6.1. Abonnements

Fonctionnalités :
- Suivre un utilisateur.
- Ne plus suivre un utilisateur.
- Consulter ses abonnés.
- Consulter ses abonnements.
- Profils publics et privés.
- Demandes d'abonnement.
- Acceptation et refus des demandes.

## 6.2. Relations complémentaires

- Ajouter des amis.
- Gérer une liste d'amis.
- Créer des cercles d'amis.
- Créer des listes personnalisées de membres.
- Suivre des hashtags.
- Suivre des anime et mangas.

## 6.3. Blocage

Le blocage doit être strict.

Lorsqu'un utilisateur bloque une personne :

- La personne bloquée ne peut plus contacter l'utilisateur.
- Elle ne peut plus consulter ses publications.
- Elle ne peut plus consulter son profil normalement.
- Elle ne peut plus interagir avec son contenu.
- Les interactions entre les deux comptes sont interrompues.

La personne bloquée doit voir un message explicite :

**« Vous avez été bloqué par cet utilisateur. »**

L'interface doit également indiquer qu'il est impossible de contacter cet utilisateur ou de consulter ses publications.

Le blocage doit être appliqué côté serveur et ne pas dépendre uniquement du frontend.

## 6.4. Signalements

Les utilisateurs peuvent signaler :
- Un compte.
- Une publication.
- Un commentaire.
- Un message.
- Un message vocal.
- Un groupe.
- Un contenu inapproprié.

Les signalements restent confidentiels.

Aucun courrier électronique automatique ne doit être envoyé au signalant ou à la personne signalée.

Les signalements sont transmis à l'équipe de modération et apparaissent dans son espace interne.

---

# 7. Publications et contenus

## 7.1. Types de publications

Les utilisateurs pourront publier :

1. Textes et discussions.
2. Images et fanarts.
3. Vidéos et edits.
4. Sondages.
5. Publications associées à une œuvre.
6. Liens externes.
7. Stories temporaires.

Les fonctionnalités d'Instagram Instants ne sont pas prévues.

## 7.2. Interactions

- Likes.
- Commentaires.
- Réponses.
- Mentions.
- Partage de publications.
- Enregistrement de publications.
- Signalement.

## 7.3. Hashtags

Les hashtags jouent un rôle essentiel dans l'organisation du contenu.

Fonctionnalités :
- Ajouter des hashtags.
- Rechercher des hashtags.
- Suivre des hashtags.
- Afficher les publications associées.
- Découvrir les hashtags populaires.
- Consulter les tendances.

Chaque publication doit posséder une langue déclarée.

## 7.4. Langues

Les utilisateurs choisissent les langues qu'ils souhaitent voir dans leur fil.

Règles :
- Trois langues maximum.
- Aucune langue sélectionnée par défaut.
- Modification possible à tout moment.

Exemples de codes :
- `fr`
- `en`
- `es`

La langue déclarée sert de filtre de contenu, mais ne garantit pas que la déclaration soit toujours exacte.

## 7.5. Médias

| Type | Taille maximale |
|---|---:|
| Images | 5 Mo |
| Vidéos | 20 Mo |

Les exécutables et archives sont interdits, notamment :
- `.exe`
- `.zip`
- `.rar`

Les fichiers doivent être contrôlés côté serveur, avec validation du type réel du contenu et de sa taille.

## 7.6. Droits d'auteur

OtakuClash ne doit pas servir à distribuer des œuvres protégées sans autorisation.

Il est interdit de publier des épisodes complets d'anime ou des chapitres complets de manga sans autorisation.

Les clips, edits, images et fanarts doivent respecter les règles applicables aux droits d'auteur.

Une procédure de signalement et de traitement des contenus litigieux doit être disponible.

---

# 8. Fil d'actualité

## 8.1. Fonctionnement

Le fil d'actualité fonctionne selon un principe similaire à Instagram.

L'utilisateur voit principalement les publications des personnes qu'il suit.

Le fil doit respecter :
- Les abonnements.
- Les langues sélectionnées.
- Les paramètres de confidentialité.
- Les blocages.
- Les contenus supprimés ou signalés selon leur état de traitement.

Le contenu doit être chargé progressivement afin de limiter les lectures Firestore.

## 8.2. Classement des publications

Le fil doit privilégier les publications récentes des comptes suivis.

Un minimum d'algorithme est nécessaire pour améliorer la pertinence du contenu, mais il ne doit pas transformer le fil en système complexe ou lourd.

Le classement peut prendre en compte :
- La date de publication.
- Les interactions de l'utilisateur.
- Les comptes avec lesquels il échange régulièrement.
- Les hashtags suivis.
- Les anime et mangas suivis.
- Les préférences linguistiques.

La récence reste un signal important.

## 8.3. Recommandations et analyse des goûts

OtakuClash intégrera un moteur de recommandation léger.

Il pourra analyser :
- Les anime et mangas consultés.
- Les genres appréciés.
- Les œuvres ajoutées à la bibliothèque.
- Les hashtags suivis.
- Les publications aimées ou enregistrées.
- Les comptes suivis.
- Les recherches effectuées.
- Les interactions avec les contenus.

Les recommandations serviront principalement à améliorer Explorer et la découverte de contenus.

## 8.4. Technologies de recommandation

La première version privilégiera :
- Un système de scores pondérés.
- Des règles de pertinence.
- Des préférences enregistrées.
- Des calculs légers côté client ou backend selon les besoins.

Des bibliothèques open source légères pourront être utilisées si elles apportent une réelle valeur.

Aucun modèle d'IA lourd n'est nécessaire pour la première version.

L'algorithme doit rester explicable, économique et facile à faire évoluer.

---

# 9. Explorer et recherche

La page Explorer constitue le centre de découverte d'OtakuClash.

## 9.1. Recherche

- Recherche d'utilisateurs.
- Recherche de publications.
- Recherche de hashtags.
- Recherche d'anime et mangas via AniList.

## 9.2. Découverte

- Publications populaires.
- Hashtags tendances.
- Anime populaires.
- Mangas populaires.
- Classement des meilleurs créateurs de contenu.
- Suggestions de comptes à suivre.
- Découverte des groupes et clubs.
- Événements à venir.

## 9.3. Filtres

Les utilisateurs pourront filtrer les publications par langue.

Les résultats devront respecter les paramètres de confidentialité et les blocages.

---

# 10. AniList et bibliothèque personnelle

## 10.1. Intégration

AniList sera utilisé pour rechercher des œuvres anime et manga et récupérer leurs informations.

Documentation officielle : https://docs.anilist.co/

L'intégration doit permettre :
- La recherche d'anime.
- La recherche de mangas.
- L'affichage des informations d'une œuvre.
- L'association d'une œuvre à une publication.
- L'ajout d'une œuvre à la bibliothèque personnelle.

## 10.2. Statuts de visionnage et de lecture

Chaque utilisateur pourra organiser ses œuvres avec différents statuts.

| Statut | Utilisation |
|---|---|
| À regarder / À lire | Œuvre prévue |
| En cours | Œuvre actuellement suivie |
| Terminé | Œuvre achevée |
| En pause | Œuvre temporairement interrompue |
| À reprendre | Œuvre à continuer |
| Abandonné | Œuvre que l'utilisateur ne souhaite plus poursuivre |

Les statuts seront adaptés au type d'œuvre.

## 10.3. Informations de bibliothèque

La bibliothèque pourra afficher :
- Les œuvres terminées.
- Les œuvres en cours.
- Les œuvres en pause.
- Les œuvres à reprendre.
- Les œuvres abandonnées.
- Les favoris.
- Les statistiques de lecture et de visionnage.
- La progression personnelle.

## 10.4. Confidentialité

La bibliothèque pourra être publique ou privée.

Les paramètres de confidentialité du profil devront être respectés.

## 10.5. Intégration dans les conversations

Les utilisateurs pourront référencer une œuvre dans un chat avec la syntaxe :

`#nom_de_l_oeuvre`

OtakuClash recherchera l'œuvre dans AniList et affichera une fiche technique minimaliste.

La fiche pourra contenir :
- Titre.
- Couverture.
- Type d'œuvre.
- Année de sortie.
- Genres.
- Statut.
- Lien vers la fiche complète.

---

# 11. Système XP et progression

## 11.1. Objectif

Le système XP récompense les actions et contributions des utilisateurs.

Il s'inspire notamment du système de progression de ManLore, avec des récompenses liées aux œuvres, aux activités, aux habitudes et aux accomplissements.

Référence : https://badley08.github.io/ManLore/www

L'objectif est de donner une progression motivante sans permettre aux utilisateurs de monter trop rapidement en niveau.

## 11.2. Actions récompensées

Toutes les catégories suivantes peuvent rapporter de l'XP :

- Création de publications.
- Likes reçus.
- Commentaires.
- Réponses reçues.
- Participation aux forums.
- Réussite de quiz.
- Participation aux événements.
- Création et gestion de groupes.
- Connexion quotidienne.
- Complétion du profil.
- Publications de créations originales.
- Obtention de badges.
- Ajout d'œuvres à la bibliothèque.
- Progression de lecture et de visionnage.

## 11.3. Barème XP initial

| Action | Récompense | Limite récompensée |
|---|---:|---:|
| Publication valide | +10 XP | 2 par jour |
| Like reçu éligible | +2 XP | 5 par jour |
| Commentaire valide | +3 XP | 5 par jour |
| Réponse reçue éligible | +2 XP | 5 par jour |
| Participation à un forum | +5 XP | 3 par jour |
| Quiz réussi | +10 XP | 3 par jour |
| Participation à un événement | +20 XP | 1 par jour |
| Création d'un groupe | +20 XP | Une fois |
| Contribution à la gestion d'un groupe | +5 XP | 2 par semaine |
| Connexion quotidienne | +5 XP | 1 par jour |
| Profil complété | +30 XP | Une fois |
| Création originale publiée | +15 XP | 1 par jour |
| Ajout d'une œuvre | +5 XP | 10 par jour |
| Badge éligible obtenu | +20 XP | Une fois par badge |

Les limites concernent les récompenses, pas le nombre d'actions autorisées sur la plateforme.

## 11.4. Progression de lecture et de visionnage

Le système peut s'inspirer de ManLore pour récompenser la progression réelle dans les œuvres.

Barème envisagé :
- +5 XP par chapitre réellement lu.
- +5 XP par jalon de progression éligible.
- Récompenses de fidélité pour une progression régulière.

Pour les anime, les récompenses pourront être associées aux épisodes suivis.

Les récompenses de progression doivent être limitées et ne peuvent pas être attribuées simplement en modifiant plusieurs fois un statut.

L'ajout d'une œuvre et sa progression de lecture/visionnage sont deux actions distinctes.

## 11.5. Quêtes

Le système pourra intégrer des quêtes :

- Quotidiennes.
- Hebdomadaires.
- Mensuelles.
- Annuelles.

Exemples :
- Consulter le fil d'actualité.
- Participer à une discussion.
- Ajouter une œuvre.
- Compléter son profil.
- Réussir un quiz.
- Publier une création.
- Participer à un événement.

Les récompenses devront être adaptées à la difficulté.

Les quêtes importantes pourront rapporter davantage d'XP que les actions simples.

Les quêtes ne doivent pas pouvoir être répétées artificiellement pour obtenir des récompenses illimitées.

## 11.6. Plafonds et anti-abus

Les limites quotidiennes sont obligatoires.

Règles :
- Maximum 5 likes récompensés par jour.
- Maximum 5 commentaires récompensés par jour.
- Maximum 10 ajouts ou changements de statut d'œuvres récompensés par jour.
- Une action identique ne peut pas être récompensée plusieurs fois.
- Les interactions artificielles ne rapportent pas d'XP.
- Les commentaires répétitifs ne sont pas récompensés.
- Les récompenses frauduleuses peuvent être annulées.
- Les récompenses uniques ne peuvent pas être obtenues plusieurs fois.

Les compteurs et transactions XP doivent être contrôlés par une logique fiable côté serveur.

## 11.7. Niveaux

La formule initiale de progression est :

`XP requis pour le niveau suivant = 100 + (niveau actuel - 1) × 50`

Cette formule augmente progressivement la difficulté.

L'utilisateur doit pouvoir consulter :
- Son niveau actuel.
- Son XP total.
- L'XP nécessaire pour le niveau suivant.
- Son historique de progression.

## 11.8. Rangs

OtakuClash combine trois familles de rangs.

**Rangs par lettres**

`E → D → C → B → A → S → SS → SSS`

**Rangs compétitifs**

`Bronze → Argent → Or → Platine → Diamant → Maître → Grand Maître`

**Rangs RPG**

`Novice → Apprenti → Combattant → Élite → Légende → Monarque`

Les seuils initiaux :

| XP total | Rang lettres | Rang compétitif | Rang RPG |
|---:|---|---|---|
| 0 | E | Bronze | Novice |
| 500 | D | Argent | Apprenti |
| 1 500 | C | Or | Combattant |
| 3 500 | B | Platine | Élite |
| 7 000 | A | Diamant | Légende |
| 12 000 | S | Maître | Monarque |
| 20 000 | SS | Grand Maître | Monarque |
| 35 000 | SSS | Grand Maître | Monarque |

Les trois familles de rangs doivent être visibles sur le profil.

Le rang par lettres possède huit paliers, le rang compétitif sept et le rang RPG six. Les rangs dont la progression est terminée restent au dernier palier disponible.

Ces seuils constituent une base de lancement et pourront être équilibrés après observation des résultats réels.

---

# 12. Badges et distinctions

Les badges servent à reconnaître les accomplissements des utilisateurs.

Exemples :
- Fanatique de Naruto.
- Créateur de contenu.
- Membre actif.
- Contributeur communautaire.
- Participant à un événement.
- Vainqueur d'un quiz.
- Administrateur de la semaine.

Les utilisateurs pourront :
- Consulter leurs badges.
- Afficher leurs badges sur leur profil.
- Choisir leurs badges favoris.

Les badges administratifs doivent être attribués uniquement par les personnes autorisées.

---

# 13. Forums, groupes et clubs

## 13.1. Forums

Les forums seront organisés autour des anime, mangas, personnages, genres et sujets communautaires.

Fonctionnalités :
- Créer des discussions.
- Répondre aux discussions.
- Consulter les sujets.
- Organiser les catégories.
- Participer aux débats.
- Signaler les contenus.
- Modérer les discussions.

## 13.2. Groupes et clubs

Les groupes fonctionnent sur un modèle proche des groupes WhatsApp.

Fonctionnalités :
- Créer un groupe.
- Modifier son nom.
- Modifier sa description.
- Ajouter une image.
- Inviter des membres.
- Accepter les demandes d'adhésion.
- Retirer des membres.
- Nommer des administrateurs.
- Gérer les permissions.
- Envoyer des messages.
- Partager des images et des liens.
- Envoyer des messages vocaux.
- Répondre à un message.
- Épingler des messages.
- Mentionner un membre.
- Mentionner tous les membres.
- Consulter les informations du groupe.
- Quitter le groupe.
- Signaler un groupe ou un message.

## 13.3. Mentions dans les groupes

`@nom_utilisateur` permet de mentionner un membre précis.

`@all` permet de mentionner tous les membres du groupe.

Les mentions doivent pouvoir générer des notifications, avec une protection contre les abus et les notifications répétitives.

## 13.4. Références d'œuvres

`#nom_de_l_oeuvre` permet de rechercher une œuvre AniList et d'afficher sa fiche technique minimaliste directement dans le chat.

Cette fonction évite aux membres de quitter leur conversation pour identifier une œuvre.

---

# 14. Messagerie privée

## 14.1. Fonctionnalités

La messagerie comprend :
- Messages textuels.
- Images.
- Liens.
- Messages vocaux.
- Conversations individuelles.
- Conversations de groupe.
- Épinglage de messages.
- Suppression de conversations.
- Signalement de messages.
- Signalement de messages vocaux.

Les appels audio et vidéo ne sont pas prévus.

## 14.2. Retrait et suppression des messages

Deux comportements sont obligatoires.

**Moins de 15 secondes après l'envoi**

L'auteur peut annuler l'envoi.

Le message est retiré pour tous les participants, comme avec Instagram.

**Après 15 secondes**

L'auteur peut supprimer le message de sa propre conversation.

Cette suppression ne retire pas le message chez les autres participants.

## 14.3. Expérience mobile

La messagerie doit être conçue prioritairement pour les téléphones :
- Contrôles tactiles.
- Saisie confortable.
- Enregistrement des messages vocaux.
- Aperçu des images.
- Chargement progressif.
- Navigation simple.

---

# 15. Notifications

OtakuClash possédera un centre de notifications interne.

Catégories :
1. Nouveaux abonnés.
2. Demandes d'abonnement.
3. Likes et réactions.
4. Commentaires.
5. Réponses.
6. Mentions.
7. Nouveaux messages privés.
8. Invitations aux groupes.
9. Activité des événements.
10. Récompenses et badges.
11. Montées de niveau.
12. Résultats des quiz.
13. Classements.
14. Signalements et décisions de modération.
15. Nouvelles publications des hashtags suivis.
16. Nouvelles publications des anime et mangas suivis.

Les notifications doivent respecter les paramètres de confidentialité.

Les signalements ne doivent pas déclencher d'e-mails automatiques.

---

# 16. Événements et quiz

Les événements et les quiz constituent les principales activités organisées de la plateforme.

Les tournois ne font pas partie du projet.

## 16.1. Événements

Exemples :
- Événements cosplay.
- Quiz communautaires.
- Activités autour d'une série.
- Événements spéciaux.
- Activités organisées par les groupes et clubs.

## 16.2. Quiz

Les quiz permettent aux utilisateurs de tester leurs connaissances sur les anime et mangas.

Fonctionnalités :
- Participer à un quiz.
- Consulter les résultats.
- Consulter l'historique.
- Afficher les classements.
- Obtenir des récompenses XP.
- Débloquer des badges.

---

# 17. Classements et statistiques

Les classements permettent de mettre en valeur les membres et leurs contributions.

Classements prévus :
- Classement général.
- Classement XP.
- Classement des niveaux.
- Classement des quiz.
- Classement des créateurs de contenu.

Statistiques personnelles :
- Publications.
- Commentaires.
- Participation aux forums.
- Quiz réalisés.
- Œuvres suivies.
- Œuvres terminées.
- Récompenses obtenues.
- Progression XP.
- Historique des niveaux.
- Activité communautaire.

Les classements doivent tenir compte des règles anti-abus.

---

# 18. Administration et modération

## 18.1. Hiérarchie administrative

**Karlito**

Fondateur et administrateur principal.

**Karlito2best**

Deuxième compte du propriétaire, chargé notamment de la modération des forums et de la gestion des événements.

Les autres modérateurs et administrateurs seront recrutés ou promus par Karlito en fonction de leur engagement, de leur comportement et de leurs contributions.

## 18.2. Permissions des administrateurs

Les administrateurs autorisés disposent des outils nécessaires à la gestion générale de la plateforme.

Ils peuvent notamment :
- Consulter et gérer les comptes.
- Modifier les rôles et permissions.
- Suspendre et bannir des utilisateurs.
- Examiner les signalements.
- Supprimer les publications et commentaires.
- Gérer les forums.
- Gérer les groupes et clubs.
- Administrer les événements.
- Administrer les quiz.
- Gérer les badges.
- Superviser le système XP.
- Consulter les statistiques.
- Gérer les annonces globales.
- Consulter les journaux d'administration.
- Gérer les paramètres généraux.

Les actions sensibles doivent être enregistrées dans un journal d'audit.

## 18.3. Permissions des modérateurs

Les modérateurs peuvent, selon leur périmètre :
- Examiner les signalements.
- Modérer les publications.
- Modérer les commentaires.
- Gérer les discussions des forums.
- Examiner les contenus signalés.
- Émettre des avertissements.
- Appliquer les sanctions autorisées.
- Consulter l'historique de leurs actions.

Ils ne disposent pas automatiquement des permissions administratives.

## 18.4. Interface d'administration

L'espace d'administration doit être distinct de l'expérience utilisateur classique.

Il doit être optimisé pour PC et tablettes.

Il devra proposer :
- Tableau de bord.
- Gestion des utilisateurs.
- Gestion des rôles.
- Gestion des signalements.
- Gestion des contenus.
- Gestion des forums.
- Gestion des groupes.
- Gestion des événements.
- Gestion des quiz.
- Gestion des badges.
- Statistiques.
- Historique des actions.

## 18.5. Statistiques des modérateurs

Une collection `mod_stats` pourra contenir un document par modérateur.

Champs :
- Identifiant du modérateur.
- Nom d'utilisateur.
- Avatar.
- Rôle.
- Dernière action.
- Total des publications supprimées.
- Total des fiches validées.
- Total des avertissements.
- Compteurs par catégorie.
- Historique mensuel.
- Année et mois.

Les compteurs seront préagrégés afin de limiter les lectures.

Le tableau de bord pourra charger les documents des modérateurs et appliquer les filtres et tris côté client lorsque le volume le permet.

Une inactivité supérieure à sept jours doit être signalée.

Les modérateurs ne doivent pas pouvoir modifier directement leurs propres statistiques.

## 18.6. Comptes administratifs initiaux

Les comptes identifiés pour le provisionnement initial sont :

- `karlito2best@gmail.com`
- `karlluberisse1308@gmail.com`

Les rôles devront être attribués par une procédure sécurisée.

Les adresses électroniques ne doivent pas constituer à elles seules le mécanisme d'autorisation permanent.

---

# 19. Sécurité et confidentialité

La sécurité doit être intégrée dès la conception.

## 19.1. Règles Firestore

Les règles doivent empêcher :
- La modification des rôles par les utilisateurs.
- L'attribution frauduleuse d'XP.
- La modification directe des statistiques de modération.
- L'accès aux informations privées.
- L'accès aux conversations non autorisées.
- La modification des ressources d'autres utilisateurs.
- Le contournement des blocages.
- L'accès aux contenus réservés.

## 19.2. Protection des données

Les données sensibles doivent être protégées par des règles d'accès adaptées.

Les paramètres de confidentialité ne doivent pas être simplement appliqués visuellement.

## 19.3. Journalisation

Les actions administratives et les opérations sensibles devront être journalisées.

Cela comprend notamment :
- Modifications des rôles.
- Sanctions.
- Suppressions administratives.
- Corrections XP.
- Modifications des paramètres importants.

---

# 20. Plan de développement

Le développement doit être progressif.

Toutes les fonctionnalités ne doivent pas être développées simultanément.

## Phase 1 — Fondations

- Initialisation Vue.js 3.
- Configuration Firebase.
- Authentification.
- Structure Firestore.
- Design system.
- Navigation responsive.
- Profils.
- Confidentialité.
- Modes spéciaux.

## Phase 2 — Réseau social

- Publications.
- Likes.
- Commentaires.
- Abonnements.
- Blocages.
- Hashtags.
- Fil d'actualité.
- Explorer.
- Recherche.
- Notifications principales.

## Phase 3 — AniList

- Recherche d'anime.
- Recherche de mangas.
- Bibliothèque personnelle.
- Statuts de lecture et visionnage.
- Favoris.
- Fiches d'œuvres.
- Références d'œuvres dans les chats.

## Phase 4 — Communauté

- Forums.
- Groupes et clubs.
- Mentions.
- Messagerie privée.
- Messages vocaux.
- Signalements.
- Stories temporaires.

## Phase 5 — Progression

- XP.
- Niveaux.
- Rangs.
- Badges.
- Quêtes.
- Classements.
- Statistiques personnelles.
- Protection contre le farming.

## Phase 6 — Activités et administration

- Quiz.
- Événements.
- Tableau de bord de modération.
- Statistiques des modérateurs.
- Gestion des utilisateurs.
- Outils administratifs avancés.

Les dépendances techniques peuvent conduire à ajuster cet ordre.

---

# 21. Exigences de qualité

Toute fonctionnalité doit respecter les exigences suivantes :

- Code organisé et maintenable.
- Composants réutilisables.
- Interfaces responsive.
- Expérience mobile prioritaire.
- Sécurité côté serveur.
- Gestion des erreurs.
- Optimisation Firestore.
- Contrôle des coûts.
- Validation des fichiers.
- Respect des paramètres de confidentialité.
- Protection contre les abus.
- Tests des fonctionnalités essentielles.
- Documentation des règles métier.

Aucune fonctionnalité ne doit être considérée comme terminée si elle fonctionne uniquement dans le frontend sans appliquer les règles de sécurité nécessaires.

---

# 22. Références et décisions de conception

## 22.1. Références du projet

| Ressource | Utilisation |
|---|---|
| Ancienne version OtakuClash | Référence UI/UX et couleurs |
| ManLore | Inspiration pour XP, progression et récompenses |
| AniList | Données anime et manga |
| Firebase | Authentification et base de données |
| Cloudinary | Gestion des médias |

Liens :
- Ancienne version : https://otaku-clash.pages.dev/
- ManLore : https://badley08.github.io/ManLore/www
- ManLore — code source : https://github.com/Badley08/ManLore/tree/main/www
- AniList : https://anilist.co
- AniList API : https://docs.anilist.co/

## 22.2. Décisions validées

Les règles suivantes sont considérées comme définies :

- Fil d'actualité similaire à Instagram.
- Publications des comptes suivis.
- Filtrage selon les langues choisies.
- Algorithme léger de recommandation.
- Profils publics et privés.
- Modes spéciaux avec thèmes visuels.
- Confidentialité maximale du mode Hikikomori.
- Blocage empêchant contact et consultation des publications.
- Bibliothèque anime et manga via AniList.
- Groupes similaires à WhatsApp.
- Mentions `@utilisateur` et `@all`.
- Références `#œuvre` dans les conversations.
- Messagerie sans appels vocaux ni vidéo.
- Messages vocaux autorisés.
- Annulation d'envoi avant 15 secondes.
- Suppression locale après 15 secondes.
- Plafonds XP quotidiens.
- Trois familles de rangs.
- Forums, clubs et groupes.
- Quiz et événements.
- Absence de tournois.

## 22.3. Règles de mise à jour du cahier des charges

Toute nouvelle décision doit être intégrée directement dans ce document.

Lorsqu'une règle est modifiée :
- L'ancienne règle contradictoire doit être remplacée.
- Les autres sections concernées doivent être mises à jour.
- Les fonctionnalités supprimées ne doivent pas rester présentes dans le document.
- Les décisions déjà validées ne doivent pas être redemandées inutilement.

---

# 23. Objectif final

OtakuClash doit devenir un réseau social communautaire complet pour les passionnés d'anime et de manga.

Son identité repose sur cinq piliers :

1. **Social :** publications, abonnements, profils et messagerie.
2. **Communauté :** forums, groupes, clubs et événements.
3. **Culture Otaku :** AniList, bibliothèques et découvertes.
4. **Progression :** XP, niveaux, rangs, badges et quêtes.
5. **Personnalisation :** confidentialité, modes spéciaux et identité visuelle.

La priorité est de construire une plateforme stable, sécurisée, performante et évolutive, sans sacrifier l'expérience utilisateur ni l'identité de l'ancienne version.

**OtakuClash doit évoluer progressivement, avec une base technique solide et des fonctionnalités réellement fonctionnelles.**
