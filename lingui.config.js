import { defineConfig } from '@lingui/vue/config'
import { createVueExtractor } from '@lingui/extractor-vue'

// Configuration des catalogues de langues UI/UX (français, anglais, espagnol)
export default defineConfig({
  sourceLocale: 'fr',
  locales: ['fr', 'en', 'es'],
  catalogs: [
    {
      path: '<rootDir>/src/locales/{locale}/messages',
      include: ['src'],
    },
  ],
  format: 'po',
  extractors: [createVueExtractor()],
})
