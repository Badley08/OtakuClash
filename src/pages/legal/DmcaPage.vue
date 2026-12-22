<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, ShieldAlert } from 'lucide-vue-next'

// Politique DMCA et procédure de signalement pour atteinte au droit d'auteur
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
        <ShieldAlert :size="20" style="color: var(--cyan);" />
        <h1 class="text-xl sm:text-2xl font-extrabold text-white">Politique DMCA & Droits d’auteur</h1>
      </div>
    </header>

    <article class="oc-card p-6 grid gap-5 text-sm leading-relaxed" style="color: var(--mu);">
      <p class="text-xs font-bold uppercase tracking-wide" style="color: var(--cyan);">
        Dernière mise à jour : Décembre 2026 — OtakuClash
      </p>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">1. Contenus interdits</h2>
        <p>
          OtakuClash respecte la propriété intellectuelle. Il est strictement interdit de publier ou de
          partager des épisodes complets d’anime, des chapitres complets de manga, des scans non autorisés
          ou toute œuvre protégée sans autorisation de son ayant droit.
        </p>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">2. Déposer une notification DMCA</h2>
        <p>
          Si tu es titulaire de droits d’auteur (ou représentant autorisé) et estimes qu’un contenu publié
          sur OtakuClash enfreint tes droits, transmets un signalement comportant :
        </p>
        <ul class="list-disc pl-5 grid gap-1">
          <li>Ton identité complète et une adresse email de contact vérifiable.</li>
          <li>L’identification précise de l’œuvre protégée concernée.</li>
          <li>L’URL ou l’identifiant exact de la publication litigieuse sur OtakuClash.</li>
          <li>Une déclaration de bonne foi attestant que l’utilisation signalée n’est pas autorisée.</li>
          <li>Une déclaration d’exactitude des informations fournies et ta signature électronique.</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">3. Traitement et retrait</h2>
        <p>
          Après vérification d’une notification complète, le contenu concerné est retiré ou rendu inaccessible
          dans les plus brefs délais. Les comptes auteurs de violations répétées peuvent faire l’objet d’une
          suspension temporaire ou définitive.
        </p>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">4. Contre-notification et contact</h2>
        <p>
          En cas de retrait injustifié, l’auteur de la publication peut soumettre une contre-notification
          motivée auprès de l’équipe de modération à :
          <span class="font-bold text-white">karlito2best@gmail.com</span>
        </p>
      </section>
    </article>
  </section>
</template>
