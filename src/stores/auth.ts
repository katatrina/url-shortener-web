import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getMe, logout as logoutRequest } from '@/api/auth'
import { ApiError } from '@/api/client'
import { queryClient } from '@/api/queryClient'
import type { User } from '@/api/types'

type AuthMessage = { type: 'login'; user: User } | { type: 'logout' }

// Tabs share the session cookie but not this store, so sign-in and sign-out are passed on to the others.
// Other tabs only update `user`; they stay on their page, and a later 401 sends them to the login page.
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('auth')

// The session lives in an HttpOnly cookie the app cannot read; `user` is the only client-side state.
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)

  /** Why the session could not be checked (network or server error). */
  const restoreError = ref<unknown>(null)

  /** Set by a 401 so the login page can say why the user is there. In memory only, so a reload clears it. */
  const sessionEnded = ref(false)

  const isAuthenticated = computed(() => user.value !== null)

  function applyUser(nextUser: User): void {
    // Never show one user's cached data to another.
    if (user.value && user.value.id !== nextUser.id) queryClient.clear()
    user.value = nextUser
    restoreError.value = null
  }

  /** Signs in this tab after login or signup, and tells the other tabs. */
  function setUser(nextUser: User): void {
    applyUser(nextUser)
    channel?.postMessage({ type: 'login', user: nextUser } satisfies AuthMessage)
  }

  /** Forgets the user locally, e.g. after a 401. */
  function clear(): void {
    user.value = null
    restoreError.value = null
    // Drop cached data of the previous user.
    queryClient.clear()
  }

  /** Ends the session on the backend. Signs out locally even when that request fails. */
  async function logout(): Promise<void> {
    try {
      await logoutRequest()
    } catch {
      // The cookie expires on its own; the user still ends up signed out here.
    } finally {
      clear()
      channel?.postMessage({ type: 'logout' } satisfies AuthMessage)
    }
  }

  /** Loads the user behind the session cookie, if any. */
  async function restore(): Promise<void> {
    try {
      user.value = await getMe({ skipUnauthorizedHandler: true })
      restoreError.value = null
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.code === 'USER_NOT_FOUND')) {
        clear()
        return
      }
      // Network or server error: let the user retry.
      user.value = null
      restoreError.value = err
    }
  }

  if (channel) {
    channel.onmessage = ({ data }: MessageEvent<AuthMessage>) => {
      if (data.type === 'login') applyUser(data.user)
      else if (user.value) clear()
    }
  }

  return { user, restoreError, sessionEnded, isAuthenticated, setUser, clear, logout, restore }
})
