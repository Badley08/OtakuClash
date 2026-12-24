<script setup>
import { computed, inject, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Bell, CheckCheck, LogIn, MessageSquareText, Trash2 } from 'lucide-vue-next'
import NotificationItem from '@/components/notifications/NotificationItem.vue'
import ComicLoader from '@/components/common/ComicLoader.vue'
import { useNotificationsStore } from '@/stores/notifications.js'
import { useAuthStore } from '@/stores/auth.js'
import { useToastStore } from '@/stores/toast.js'
import { translate } from '@/i18n/index.js'

// Centre de notifications interne d'OtakuClash
const router = useRouter()
const notifications = useNotificationsStore()
const auth = useAuthStore()
const toast = useToastStore()
const isNarrowLayout = inject('otakuclash:isNarrowLayout', ref(false))
const selectedIds = ref([])
const allSelected = computed(
  () => notifications.items.length > 0 && selectedIds.value.length === notifications.items.length
)

function toggleSelected(id) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id]
}

function toggleAllSelected() {
  selectedIds.value = allSelected.value
    ? []
    : notifications.items.map((item) => item.id)
}

async function handleMarkAllAsRead() {
  try {
    await notifications.markAllAsRead()
  } catch {
    toast.error(translate('notifications.actionFailed'))
  }
}

async function handleDelete(ids) {
  try {
    await notifications.deleteSelected(ids)
    selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id))
    toast.success(translate(ids.length === 1 ? 'notifications.deletedOne' : 'notifications.deletedMany', { count: ids.length }))
  } catch {
    toast.error(translate('notifications.actionFailed'))
  }
}
</script>

<template>
  <section class="oc-container grid gap-5">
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
        <h1 data-tip="notifications-system" class="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <Bell :size="20" style="color: var(--cyan);" />
          <span>{{ translate('notifications.systemTitle') }}</span>
        </h1>
      </div>

      <div class="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          class="oc-btn oc-btn-ghost py-2 px-3 text-xs"
          :aria-label="translate('notifications.privateMessages')"
          :title="translate('notifications.privateMessages')"
          @click="router.push({ name: 'messages' })"
        >
          <MessageSquareText :size="15" />
          <span v-if="!isNarrowLayout">{{ translate('notifications.privateMessages') }}</span>
        </button>
        <button
          v-if="auth.isAuthenticated && notifications.unreadCount > 0"
          type="button"
          class="oc-btn oc-btn-ghost py-2 px-3 text-xs"
          @click="handleMarkAllAsRead"
        >
          <CheckCheck :size="15" />
          <span>{{ translate('notifications.readAll') }}</span>
        </button>
      </div>
    </header>

    <div v-if="!auth.isAuthenticated" class="oc-card p-8 text-center grid gap-4 justify-items-center">
      <Bell :size="32" style="color: var(--cyan);" />
      <p class="font-extrabold text-white">{{ translate('notifications.loginRequired') }}</p>
      <button type="button" class="oc-btn oc-btn-cyan" @click="auth.openAuthModal('login')">
        <LogIn :size="16" />
        <span>{{ translate('common.login') }}</span>
      </button>
    </div>

    <ComicLoader
      v-else-if="notifications.loading && !notifications.loaded"
      :label="translate('loading.notifications')"
    />

    <div v-else-if="notifications.items.length" class="grid gap-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="flex items-center gap-2 text-xs font-bold" style="color: var(--mu);">
          <input
            type="checkbox"
            class="checkbox checkbox-info checkbox-sm"
            :checked="allSelected"
            @change="toggleAllSelected"
          />
          {{ translate('notifications.selectAll') }}
        </label>
        <button
          v-if="selectedIds.length"
          type="button"
          class="oc-btn oc-btn-danger py-2 px-3 text-xs"
          @click="handleDelete(selectedIds)"
        >
          <Trash2 :size="14" />
          {{ translate('notifications.deleteSelected', { count: selectedIds.length }) }}
        </button>
      </div>
      <NotificationItem
        v-for="item in notifications.items"
        :key="item.id"
        :item="item"
        :selected="selectedIds.includes(item.id)"
        @read="notifications.markAsRead"
        @delete="(id) => handleDelete([id])"
        @toggle="toggleSelected"
      />
    </div>

    <div v-else class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
      {{ translate('notifications.empty') }}
    </div>
  </section>
</template>
