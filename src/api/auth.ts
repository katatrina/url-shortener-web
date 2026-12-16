import { api, API_URL, type RequestOptions } from './client'
import type { LoginRequest, ResendSignupCodeRequest, SignupCodeRequest, SignupCodeResponse, SignupRequest, User } from './types'

// A 401 here means wrong credentials or no session, not an expired one: skip the global handler.

/** Mails a signup code; the account is created later by `signup`. */
export function sendSignupCode(body: SignupCodeRequest) {
  return api.post<SignupCodeResponse>('/auth/signup/code', body, { skipUnauthorizedHandler: true })
}

/** Mails a fresh code for the same ticket; the old code stops working. */
export function resendSignupCode(body: ResendSignupCodeRequest) {
  return api.post<void>('/auth/signup/code/resend', body, { skipUnauthorizedHandler: true })
}

export function signup(body: SignupRequest) {
  return api.post<User>('/auth/signup', body, { skipUnauthorizedHandler: true })
}

export function login(body: LoginRequest) {
  return api.post<User>('/auth/login', body, { skipUnauthorizedHandler: true })
}

/** Page to open (not fetch) for Google login. It comes back to /login, which moves on to `redirect`. */
export function googleLoginUrl(redirect: string | null) {
  const query = redirect ? `?${new URLSearchParams({ redirect })}` : ''
  return `${API_URL}/auth/google${query}`
}

export function logout() {
  return api.post<void>('/auth/logout', undefined, { skipUnauthorizedHandler: true })
}

export function getMe(options?: Omit<RequestOptions, 'body'>) {
  return api.get<User>('/me', options)
}
