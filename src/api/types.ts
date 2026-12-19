// Types matching the backend responses.
// Timestamps are RFC 3339 strings as serialized by Go's time.Time.

// ---- Envelope ----

export interface SuccessEnvelope<T> {
  data: T
}

export interface ErrorEnvelope {
  error: ErrorBody
}

export interface ErrorBody {
  code: ErrorCode
  message: string
  /** Omitted by the backend when empty. */
  fields?: FieldError[]
}

// ---- Errors ----

export type ErrorCode =
  | 'INVALID_JSON_FORMAT'
  | 'VALIDATION_FAILED'
  | 'EMAIL_ALREADY_EXISTS'
  | 'INTERNAL_SERVER_ERROR'
  | 'INCORRECT_CREDENTIALS'
  | 'UNAUTHORIZED'
  | 'PAYLOAD_TOO_LARGE'
  | 'SLUG_ALREADY_EXISTS'
  | 'LINK_QUOTA_EXCEEDED'
  | 'LINK_NOT_FOUND'
  | 'DESTINATION_URL_NOT_ALLOWED'
  | 'DESTINATION_URL_UNSAFE'
  | 'DESTINATION_CHECK_UNAVAILABLE'
  | 'USER_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'CAPTCHA_REQUIRED'
  | 'CAPTCHA_INVALID'
  | 'CAPTCHA_UNAVAILABLE'
  | 'SIGNUP_VERIFICATION_CODE_INVALID'
  | 'SIGNUP_VERIFICATION_CODE_EXPIRED'
  | 'SIGNUP_VERIFICATION_CODE_EXHAUSTED'
  | 'SIGNUP_TICKET_INVALID'
  | 'MAIL_UNAVAILABLE'

export type FieldErrorCode = 'REQUIRED' | 'INVALID_FORMAT' | 'TOO_SHORT' | 'TOO_LONG' | 'INVALID'

export interface FieldError {
  field: string
  code: FieldErrorCode
  message: string
}

// ---- User ----

export interface SignupCodeRequest {
  email: string
  /** 8–32 characters, at most 72 bytes. */
  password: string
  captchaToken: string
}

/** The ticket stands in for the captcha and stays the same. */
export interface ResendSignupCodeRequest {
  email: string
  ticket: string
}

export interface SignupCodeResponse {
  /** Ties the mailed code to this browser; the signup step must send it back. */
  ticket: string
}

/** Same email and password as the code request, plus the 6-digit code from the mail and its ticket. */
export interface SignupRequest {
  email: string
  password: string
  verificationCode: string
  ticket: string
}

export interface LoginRequest {
  email: string
  password: string
  /** Sent once the backend asks for a captcha. */
  captchaToken?: string
}

export interface User {
  id: string
  email: string
  fullName: string
  createdAt: string
  updatedAt: string
}

// ---- Link ----

export interface CreateLinkRequest {
  destinationUrl: string
  title?: string
  /** 4–30 characters. Omit for a generated slug. */
  slug?: string
}

export interface UpdateLinkRequest {
  destinationUrl?: string
  title?: string
  slug?: string
}

export interface Link {
  id: string
  userId: string
  slug: string
  shortUrl: string
  destinationUrl: string
  title: string
  isCustomSlug: boolean
  /** Set when the destination was found unsafe; the short link then shows a warning page. */
  blockedAt: string | null
  clicks: number
  createdAt: string
  updatedAt: string
}

export interface ListLinksResponse {
  items: Link[]
}

/** Query `range` for GET /links/:id/stats. Defaults to 7d. */
export type StatsRange = '24h' | '7d' | '30d' | '90d'

export interface ClickSummary {
  clicks: number
  previousClicks: number | null
  /** All-time, whatever the range. */
  totalClicks: number
}

export interface TimePoint {
  timestamp: string
  clicks: number
}

export interface CountryCount {
  /** Null when the country is unknown. */
  countryCode: string | null
  clicks: number
}

export interface ReferrerCount {
  /** Null when the click had no usable referrer. */
  referrerHost: string | null
  clicks: number
}

export interface LinkStats {
  id: string
  range: string
  timezone: string
  granularity: string
  from: string
  to: string
  previousFrom: string
  previousTo: string
  summary: ClickSummary
  timeseries: TimePoint[]
  topCountries: CountryCount[]
  topReferrers: ReferrerCount[]
}
