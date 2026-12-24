import { createRouter, createWebHistory } from 'vue-router'

import HomePage from '@/pages/HomePage.vue'
import PostPage from '@/pages/PostPage.vue'
import ExplorePage from '@/pages/ExplorePage.vue'
import ChatsPage from '@/pages/ChatsPage.vue'
import ProfilePage from '@/pages/ProfilePage.vue'
import UserProfilePage from '@/pages/UserProfilePage.vue'
import LibraryPage from '@/pages/LibraryPage.vue'
import NotificationsPage from '@/pages/NotificationsPage.vue'
import ForumsPage from '@/pages/ForumsPage.vue'
import AdminPage from '@/pages/AdminPage.vue'
import SettingsPage from '@/pages/SettingsPage.vue'
import PrivacyPolicyPage from '@/pages/legal/PrivacyPolicyPage.vue'
import DmcaPage from '@/pages/legal/DmcaPage.vue'
import NotFoundPage from '@/pages/errors/NotFoundPage.vue'
import ForbiddenPage from '@/pages/errors/ForbiddenPage.vue'
import InternalServerErrorPage from '@/pages/errors/InternalServerErrorPage.vue'
import ServiceUnavailablePage from '@/pages/errors/ServiceUnavailablePage.vue'
import TooManyRequestsPage from '@/pages/errors/TooManyRequestsPage.vue'
import BadGatewayPage from '@/pages/errors/BadGatewayPage.vue'

// Routage principal (navigation ouverte en lecture, pages d'erreur 404/403/429/502 et légales)
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/post/:postId', name: 'post', component: PostPage },
    { path: '/explore', name: 'explore', component: ExplorePage },
    { path: '/chats', name: 'chats', component: ChatsPage },
    { path: '/profile', name: 'profile', component: ProfilePage },
    { path: '/library', name: 'library', component: LibraryPage },
    { path: '/notifications', name: 'notifications', component: NotificationsPage },
    { path: '/forums', name: 'forums', component: ForumsPage },
    {
      path: '/messages',
      name: 'messages',
      redirect: (to) => ({ name: 'chats', query: { ...to.query, view: 'private' } }),
    },
    { path: '/sudo', name: 'admin', component: AdminPage },
    { path: '/u/:pseudo', name: 'user-profile', component: UserProfilePage },
    { path: '/settings', name: 'settings', component: SettingsPage },
    { path: '/privacy', name: 'privacy', component: PrivacyPolicyPage },
    { path: '/dmca', name: 'dmca', component: DmcaPage },
    { path: '/403', name: 'error-403', component: ForbiddenPage },
    { path: '/429', name: 'error-429', component: TooManyRequestsPage },
    { path: '/500', name: 'error-500', component: InternalServerErrorPage },
    { path: '/502', name: 'error-502', component: BadGatewayPage },
    { path: '/503', name: 'error-503', component: ServiceUnavailablePage },
    { path: '/404', name: 'error-404', component: NotFoundPage },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundPage },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  if (to.name === 'home' && to.query.post) {
    return {
      name: 'post',
      params: { postId: String(to.query.post) },
      query: {},
    }
  }
  return true
})

export default router
