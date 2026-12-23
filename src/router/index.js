import { createRouter, createWebHistory } from 'vue-router'

import HomePage from '@/pages/HomePage.vue'
import ExplorePage from '@/pages/ExplorePage.vue'
import ChatsPage from '@/pages/ChatsPage.vue'
import ProfilePage from '@/pages/ProfilePage.vue'
import UserProfilePage from '@/pages/UserProfilePage.vue'
import LibraryPage from '@/pages/LibraryPage.vue'
import NotificationsPage from '@/pages/NotificationsPage.vue'
import ForumsPage from '@/pages/ForumsPage.vue'
import MessagesPage from '@/pages/MessagesPage.vue'
import AdminPage from '@/pages/AdminPage.vue'
import SettingsPage from '@/pages/SettingsPage.vue'
import PrivacyPolicyPage from '@/pages/legal/PrivacyPolicyPage.vue'
import DmcaPage from '@/pages/legal/DmcaPage.vue'
import NotFoundPage from '@/pages/errors/NotFoundPage.vue'
import ForbiddenPage from '@/pages/errors/ForbiddenPage.vue'
import TooManyRequestsPage from '@/pages/errors/TooManyRequestsPage.vue'
import BadGatewayPage from '@/pages/errors/BadGatewayPage.vue'

// Routage principal (navigation ouverte en lecture, pages d'erreur 404/403/429/502 et légales)
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/explore', name: 'explore', component: ExplorePage },
    { path: '/chats', name: 'chats', component: ChatsPage },
    { path: '/profile', name: 'profile', component: ProfilePage },
    { path: '/library', name: 'library', component: LibraryPage },
    { path: '/notifications', name: 'notifications', component: NotificationsPage },
    { path: '/forums', name: 'forums', component: ForumsPage },
    { path: '/messages', name: 'messages', component: MessagesPage },
    { path: '/admin', name: 'admin', component: AdminPage },
    { path: '/u/:pseudo', name: 'user-profile', component: UserProfilePage },
    { path: '/settings', name: 'settings', component: SettingsPage },
    { path: '/privacy', name: 'privacy', component: PrivacyPolicyPage },
    { path: '/dmca', name: 'dmca', component: DmcaPage },
    { path: '/403', name: 'error-403', component: ForbiddenPage },
    { path: '/429', name: 'error-429', component: TooManyRequestsPage },
    { path: '/502', name: 'error-502', component: BadGatewayPage },
    { path: '/404', name: 'error-404', component: NotFoundPage },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
