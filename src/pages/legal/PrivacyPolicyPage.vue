<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, Lock } from 'lucide-vue-next'

// Politique de confidentialité complète détaillant les données collectées et leur usage
const router = useRouter()
</script>

<template>
  <section class="oc-container grid gap-5">
    <header class="flex items-center gap-3">
      <button
        type="button"
        class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
        style="background: var(--s2); border-color: var(--bd);"
        @click="router.back()"
      >
        <ArrowLeft :size="18" />
      </button>
      <div class="flex items-center gap-2">
        <Lock :size="20" style="color: var(--cyan);" />
        <h1 class="text-xl sm:text-2xl font-extrabold text-white">Politique de confidentialité</h1>
      </div>
    </header>

    <article class="oc-card p-6 grid gap-5 text-sm leading-relaxed" style="color: var(--mu);">
      <p class="text-xs font-bold uppercase tracking-wide" style="color: var(--cyan);">
        Dernière mise à jour : Décembre 2026 — OtakuClash
      </p>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">1. Données collectées</h2>
        <p>
          La consultation publique d’OtakuClash ne nécessite pas de compte. Lorsque tu crées un compte ou
          interagis avec la plateforme, nous collectons uniquement les données nécessaires au service :
        </p>
        <ul class="list-disc pl-5 grid gap-1">
          <li>Identifiants de compte : adresse email, identifiant unique (UID Firebase), fournisseur (Email ou Google).</li>
          <li>Profil public : pseudo choisi, photo de profil, biographie éventuelle, niveau, XP, rangs et mode de profil.</li>
          <li>Préférences : langue de l’interface (`fr`, `en`, `es`), langues de contenu sélectionnées (max 3), activation des sons de niveau.</li>
          <li>Contenus publiés : quiz, citations, images, vidéos, commentaires, hashtags et messages envoyés dans les groupes.</li>
          <li>Métadonnées techniques minimales : horodatages d’action, signalements de modération et paramètres de confidentialité.</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">2. Utilisation des données</h2>
        <ul class="list-disc pl-5 grid gap-1">
          <li>Authentifier ton compte et appliquer tes paramètres de confidentialité et de blocage.</li>
          <li>Afficher un fil d’actualité pertinent selon tes hashtags et langues de contenu choisies.</li>
          <li>Calculer la progression XP, les niveaux et les rangs communautaires, tout en prévenant les abus.</li>
          <li>Assurer la modération, la sécurité des échanges et le respect des conditions d’utilisation.</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">3. Sous-traitants et services tiers</h2>
        <ul class="list-disc pl-5 grid gap-1">
          <li>Firebase Authentication & Cloud Firestore (Google) pour la gestion sécurisée des comptes et données.</li>
          <li>Cloudinary pour l’hébergement optimisé des médias (images et vidéos autorisées).</li>
          <li>AniList API pour la recherche publique d’informations anime et manga.</li>
          <li>Stockage local du navigateur (`localStorage`) pour conserver tes préférences de langue et de sons.</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">4. Partage, conservation et droits</h2>
        <p>
          OtakuClash ne vend aucune donnée personnelle. Les signalements de modération restent confidentiels
          et ne déclenchent aucun email automatique vers la personne signalée. Tu peux à tout moment modifier
          tes préférences, passer ton profil en mode privé/Hikikomori ou demander la suppression de ton compte
          et de tes données associées.
        </p>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">5. Contact</h2>
        <p>
          Pour toute demande relative à la confidentialité ou à l’accès à tes données :
          <span class="font-bold text-white">contact@otakuclash.app</span>
        </p>
      </section>
    </article>
  </section>
</template>
