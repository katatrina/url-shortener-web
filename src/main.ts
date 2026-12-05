// Theme (Tailwind + Nuxt UI) first.
import './assets/css/main.css'
// Legacy Cloudscape styles: only for screens not yet migrated. Delete with src/components/cs/.
import './styles/tokens.css'
import './styles/cs.css'
import './styles/global.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'
import router from './router'
import { configureApiClient } from './api/client'
import { queryClient } from './api/queryClient'
import { useAuthStore } from './stores/auth'

const app = createApp(App)

app.use(createPinia())
app.use(VueQueryPlugin, { queryClient })

const auth = useAuthStore()

configureApiClient({
  onUnauthorized: () => {
    // `user` may already be gone (another tab signed out), so redirect from any signed-in page.
    // Several requests can fail at once; redirecting again to the same place is harmless.
    if (auth.user) auth.clear()
    const current = router.currentRoute.value
    if (!current.meta.requiresAuth) return
    // The login page tells the user why they are there.
    auth.sessionEnded = true
    router.replace({ name: 'login', query: { redirect: current.fullPath } })
  },
})

app.use(router)
app.use(ui)
// Mount after the first navigation so the first paint is the final layout.
router.isReady().finally(() => app.mount('#app'))
