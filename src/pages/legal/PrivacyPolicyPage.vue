<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, Lock } from 'lucide-vue-next'
import { translate } from '@/i18n/index.js'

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
        <h1 class="text-xl sm:text-2xl font-extrabold text-white">{{ translate('legal.privacyTitle') }}</h1>
      </div>
    </header>

    <article class="oc-card p-6 grid gap-5 text-sm leading-relaxed" style="color: var(--mu);">
      <p class="text-xs font-bold uppercase tracking-wide" style="color: var(--cyan);">
        {{ translate('legal.lastUpdated') }}
      </p>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.dataCollectedTitle') }}</h2>
        <p>
          {{ translate('legal.dataCollectedIntro') }}
        </p>
        <ul class="list-disc pl-5 grid gap-1">
          <li>{{ translate('legal.accountIds') }}</li>
          <li>{{ translate('legal.publicProfile') }}</li>
          <li>{{ translate('legal.preferences') }}</li>
          <li>{{ translate('legal.publishedContent') }}</li>
          <li>{{ translate('legal.technicalData') }}</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.dataUseTitle') }}</h2>
        <ul class="list-disc pl-5 grid gap-1">
          <li>{{ translate('legal.useAuthentication') }}</li>
          <li>{{ translate('legal.useFeed') }}</li>
          <li>{{ translate('legal.useProgress') }}</li>
          <li>{{ translate('legal.useModeration') }}</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.thirdPartiesTitle') }}</h2>
        <ul class="list-disc pl-5 grid gap-1">
          <li>{{ translate('legal.firebase') }}</li>
          <li>{{ translate('legal.cloudinary') }}</li>
          <li>{{ translate('legal.anilist') }}</li>
          <li>{{ translate('legal.localStorage') }}</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.rightsTitle') }}</h2>
        <p>
          {{ translate('legal.rightsDescription') }}
        </p>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.contactTitle') }}</h2>
        <p>
          {{ translate('legal.contactDescription') }}
          <span class="font-bold text-white">karlito2best@gmail.com</span>
        </p>
      </section>
    </article>
  </section>
</template>
