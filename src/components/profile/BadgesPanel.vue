<script setup>
import { computed } from 'vue'
import { Sparkles, BookOpen, Zap, Crown, Award, Users, CalendarDays } from 'lucide-vue-next'
import { BADGE_DEFINITIONS } from '@/data/badges.js'
import { translate } from '@/i18n/index.js'

// Grille modulaire des badges obtenus / à débloquer sur le profil
const props = defineProps({
  postsCount: { type: Number, default: 0 },
  libraryCount: { type: Number, default: 0 },
  totalXp: { type: Number, default: 0 },
  isFounder: { type: Boolean, default: false },
  groupsCreated: { type: Number, default: 0 },
  eventsJoined: { type: Number, default: 0 },
})

const evaluated = computed(() =>
  BADGE_DEFINITIONS.map((badge) => ({
    ...badge,
    unlocked: badge.check(props),
  }))
)

function iconFor(name) {
  if (name === 'book') return BookOpen
  if (name === 'users') return Users
  if (name === 'calendar') return CalendarDays
  if (name === 'zap') return Zap
  if (name === 'crown') return Crown
  return Sparkles
}
</script>

<template>
  <div class="grid gap-2">
    <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
      <Award :size="16" style="color: var(--cyan);" />
      {{ translate('badge.title') }}
    </h3>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <div
        v-for="badge in evaluated"
        :key="badge.id"
        class="rounded-xl p-3 border text-center grid gap-1 justify-items-center transition"
        :style="
          badge.unlocked
            ? 'background: var(--s2); border-color: var(--cyan);'
            : 'background: var(--bg); border-color: var(--bd); opacity: 0.45;'
        "
        :title="translate(`badge.${badge.id}Desc`)"
      >
        <component
          :is="iconFor(badge.icon)"
          :size="18"
          :style="{ color: badge.unlocked ? 'var(--yel)' : 'var(--mu)' }"
        />
        <span class="text-[11px] font-extrabold text-white">{{ translate(`badge.${badge.id}`) }}</span>
      </div>
    </div>
  </div>
</template>
