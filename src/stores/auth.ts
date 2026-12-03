import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getMe, logout as logoutRequest } from '@/api/auth'
import { ApiError } from '@/api/client'
import { queryClient } from '@/api/queryClient'
import type { User } from '@/api/types'

// The session lives in an HttpOnly cookie the app cannot read; `user` is the only client-side state.
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)

  /** Why the session could not be checked (network or server error). */
  const restoreError = ref<unknown>(null)

  const isAuthenticated = computed(() => user.value !== null)

  function setUser(nextUser: User): void {
    user.value = nextUser
    restoreError.value = null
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

  return { user, restoreError, isAuthenticated, setUser, clear, logout, restore }
})
