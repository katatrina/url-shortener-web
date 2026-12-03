import { api, type RequestOptions } from './client'
import type { LoginRequest, SignupRequest, User } from './types'

// A 401 here means wrong credentials or no session, not an expired one: skip the global handler.

export function signup(body: SignupRequest) {
  return api.post<User>('/auth/signup', body, { skipUnauthorizedHandler: true })
}

export function login(body: LoginRequest) {
  return api.post<User>('/auth/login', body, { skipUnauthorizedHandler: true })
}

export function logout() {
  return api.post<void>('/auth/logout', undefined, { skipUnauthorizedHandler: true })
}

export function getMe(options?: Omit<RequestOptions, 'body'>) {
  return api.get<User>('/me', options)
}
