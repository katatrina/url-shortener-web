import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { safeRedirect } from './redirect'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  // New pages open at the top; back and forward restore the position.
  scrollBehavior: (_to, _from, saved) => saved ?? { top: 0 },
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('@/views/SignupView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/links',
      name: 'links',
      component: () => import('@/views/LinksView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/links/:id',
      name: 'link-detail',
      component: () => import('@/views/LinkDetailView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/privacy', name: 'privacy', component: () => import('@/views/PrivacyView.vue') },
    { path: '/terms', name: 'terms', component: () => import('@/views/TermsView.vue') },
    { path: '/contact', name: 'contact', component: () => import('@/views/ContactView.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
})

// Restore the session once, before the first navigation resolves.
let restored: Promise<void> | null = null

router.beforeEach(async (to, from) => {
  const auth = useAuthStore()
  restored ??= auth.restore()
  await restored

  // With a restore error, App shows it in place of the page.
  if (to.meta.requiresAuth && !auth.isAuthenticated && !auth.restoreError) {
    // Leaving a signed-in page without a user: the session ended here (e.g. signed out in another tab).
    if (from.meta.requiresAuth) auth.sessionEnded = true
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return safeRedirect(to.query.redirect) ?? { name: 'links' }
  }
})

export default router
