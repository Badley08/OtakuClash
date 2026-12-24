<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Calendar, Plus, Users, Check } from 'lucide-vue-next'
import { useEventsStore } from '@/stores/events.js'
import { useAuthStore } from '@/stores/auth.js'
import { useXpStore } from '@/stores/xp.js'
import { useToastStore } from '@/stores/toast.js'
import { useAuthGuard } from '@/composables/useAuthGuard.js'
import { translate } from '@/i18n/index.js'

// Page des événements communautaires (cosplay, quiz communautaires, activités clubs)
const router = useRouter()
const eventsStore = useEventsStore()
const auth = useAuthStore()
const xpStore = useXpStore()
const toast = useToastStore()
const { requireAuth } = useAuthGuard()

const creating = ref(false)
const title = ref('')
const description = ref('')
const date = ref('')
const category = ref('quiz')

onMounted(() => {
  if (!eventsStore.loaded) {
    eventsStore.loadEvents()
  }
})

function isJoined(evt) {
  const uid = auth.user?.uid
  return Boolean(uid && Array.isArray(evt.participants) && evt.participants.includes(uid))
}

function handleToggle(evt) {
  requireAuth(async () => {
    try {
      const joined = await eventsStore.toggleParticipation(evt.id)
      if (joined) {
        await xpStore.awardXp('event_join', { resourceId: evt.id }, translate('events.xp'))
        toast.success(translate('events.joined', { title: evt.title }))
      } else {
        toast.info(translate('events.left', { title: evt.title }))
      }
    } catch (error) {
      console.error('[OtakuClash] Erreur participation événement :', error)
      toast.error(translate('err.502Desc'))
    }
  })
}

async function submitEvent() {
  if (!title.value.trim() || !date.value) return
  try {
    await eventsStore.createEvent({
      title: title.value,
      description: description.value,
      date: date.value,
      category: category.value,
      creatorName: auth.displayName,
    })
    title.value = ''
    description.value = ''
    date.value = ''
    creating.value = false
    toast.success(translate('events.published'))
  } catch (error) {
    console.error('[OtakuClash] Erreur publication événement :', error)
    toast.error(translate('err.502Desc'))
  }
}
</script>

<template>
  <section class="oc-container oc-container-wide grid gap-5">
    <header class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="w-10 h-10 rounded-xl grid place-items-center cursor-pointer border-2"
          style="background: var(--s2); border-color: var(--bd);"
          @click="router.back()"
        >
          <ArrowLeft :size="18" />
        </button>
        <h1 class="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <Calendar :size="20" style="color: var(--cyan);" />
          <span>{{ translate('events.title') }}</span>
        </h1>
      </div>

      <button type="button" class="oc-btn oc-btn-cyan py-2 px-3.5 text-xs" @click="requireAuth(() => (creating = !creating))">
        <Plus :size="15" />
        <span>{{ translate('events.create') }}</span>
      </button>
    </header>

    <form v-if="creating" class="oc-card p-4 grid gap-3" @submit.prevent="submitEvent">
      <div class="grid sm:grid-cols-3 gap-2.5">
        <input v-model="title" type="text" class="oc-input sm:col-span-2 text-sm" :placeholder="translate('events.titlePlaceholder')" required />
        <input v-model="date" type="date" class="oc-input text-sm" :aria-label="translate('events.date')" required />
      </div>
      <select v-model="category" class="oc-input text-sm w-auto">
        <option value="quiz">{{ translate('events.category.quiz') }}</option>
        <option value="cosplay">{{ translate('events.category.cosplay') }}</option>
        <option value="serie">{{ translate('events.category.series') }}</option>
        <option value="club">{{ translate('events.category.club') }}</option>
      </select>
      <textarea v-model="description" rows="2" class="oc-input resize-none text-sm" :placeholder="translate('events.descriptionPlaceholder')" />
      <button type="submit" class="oc-btn oc-btn-cyan text-sm w-fit">{{ translate('common.publish') }}</button>
    </form>

    <div v-if="eventsStore.events.length" class="grid sm:grid-cols-2 gap-3">
      <article v-for="evt in eventsStore.events" :key="evt.id" class="oc-card p-4 grid gap-3">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0 grid gap-1">
            <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full w-fit" style="background: var(--s2); color: var(--cyan);">
              {{ translate(`events.category.${evt.category}`) }} · {{ evt.date }}
            </span>
            <h3 class="font-extrabold text-base text-white truncate">{{ evt.title }}</h3>
            <p class="text-xs" style="color: var(--mu);">{{ evt.description }}</p>
          </div>
        </div>
        <div class="flex items-center justify-between gap-2 pt-2 border-t" style="border-color: var(--bd);">
          <span class="inline-flex items-center gap-1.5 text-xs font-bold" style="color: var(--mu);">
            <Users :size="14" />
            {{ evt.participants?.length || 0 }}
            {{ evt.participants?.length === 1 ? translate('events.participant') : translate('events.participants') }}
          </span>
          <button
            type="button"
            class="oc-btn py-1.5 px-3 text-xs"
            :class="isJoined(evt) ? 'oc-btn-ghost' : 'oc-btn-cyan'"
            @click="handleToggle(evt)"
          >
            <Check v-if="isJoined(evt)" :size="13" />
            <span>{{ isJoined(evt) ? translate('events.joinedButton') : translate('events.join') }}</span>
          </button>
        </div>
      </article>
    </div>

    <div v-else class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
      {{ translate('events.empty') }}
    </div>
  </section>
</template>
