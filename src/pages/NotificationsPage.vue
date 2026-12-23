<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Bell, CheckCheck, LogIn } from 'lucide-vue-next'
import NotificationItem from '@/components/notifications/NotificationItem.vue'
import { useNotificationsStore } from '@/stores/notifications.js'
import { useAuthStore } from '@/stores/auth.js'
import { translate } from '@/i18n/index.js'

// Centre de notifications interne d'OtakuClash
const router = useRouter()
const notifications = useNotificationsStore()
const auth = useAuthStore()

onMounted(() => {
  if (auth.user?.uid) {
    notifications.loadNotifications(auth.user.uid)
  }
})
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
        <h1 class="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
          <Bell :size="20" style="color: var(--cyan);" />
          <span>Notifications</span>
        </h1>
      </div>

      <button
        v-if="auth.isAuthenticated && notifications.unreadCount > 0"
        type="button"
        class="oc-btn oc-btn-ghost py-2 px-3 text-xs"
        @click="notifications.markAllAsRead()"
      >
        <CheckCheck :size="15" />
        <span>Tout lire</span>
      </button>
    </header>

    <div v-if="!auth.isAuthenticated" class="oc-card p-8 text-center grid gap-4 justify-items-center">
      <Bell :size="32" style="color: var(--cyan);" />
      <p class="font-extrabold text-white">Connecte-toi pour voir tes notifications</p>
      <button type="button" class="oc-btn oc-btn-cyan" @click="auth.openAuthModal('login')">
        <LogIn :size="16" />
        <span>{{ translate('common.login') }}</span>
      </button>
    </div>

    <div v-else-if="notifications.items.length" class="grid gap-2.5">
      <NotificationItem
        v-for="item in notifications.items"
        :key="item.id"
        :item="item"
        @read="notifications.markAsRead"
      />
    </div>

    <div v-else class="oc-card p-8 text-center text-sm font-semibold" style="color: var(--mu);">
      Aucune notification pour le moment.
    </div>
  </section>
</template>
