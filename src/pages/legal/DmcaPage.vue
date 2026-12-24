<script setup>
import { useRouter } from 'vue-router'
import { ArrowLeft, ShieldAlert } from 'lucide-vue-next'
import { translate } from '@/i18n/index.js'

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
        <h1 class="text-xl sm:text-2xl font-extrabold text-white">{{ translate('legal.dmcaTitle') }}</h1>
      </div>
    </header>

    <article class="oc-card p-6 grid gap-5 text-sm leading-relaxed" style="color: var(--mu);">
      <p class="text-xs font-bold uppercase tracking-wide" style="color: var(--cyan);">
        {{ translate('legal.lastUpdated') }}
      </p>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.prohibitedTitle') }}</h2>
        <p>
          {{ translate('legal.prohibitedDescription') }}
        </p>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.notificationTitle') }}</h2>
        <p>
          {{ translate('legal.notificationIntro') }}
        </p>
        <ul class="list-disc pl-5 grid gap-1">
          <li>{{ translate('legal.identity') }}</li>
          <li>{{ translate('legal.work') }}</li>
          <li>{{ translate('legal.url') }}</li>
          <li>{{ translate('legal.goodFaith') }}</li>
          <li>{{ translate('legal.accuracy') }}</li>
        </ul>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.processingTitle') }}</h2>
        <p>
          {{ translate('legal.processingDescription') }}
        </p>
      </section>

      <section class="grid gap-2">
        <h2 class="text-base font-extrabold text-white">{{ translate('legal.counterNoticeTitle') }}</h2>
        <p>
          {{ translate('legal.counterNoticeDescription') }}
          <span class="font-bold text-white">karlito2best@gmail.com</span>
        </p>
      </section>
    </article>
  </section>
</template>
