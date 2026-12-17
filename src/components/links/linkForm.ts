// Field copy and checks shared by the create and edit link forms.
import { fieldMessage, type FieldMessageOverrides } from '@/api/errors'
import { SHORT_URL_BASE } from '@/api/links'
import type { FieldErrorCode } from '@/api/types'
import { formatNumber } from '@/utils/format'
import {
  checkDestinationUrl,
  checkSlug,
  checkTitle,
  SLUG_MAX_LENGTH,
  SLUG_MIN_LENGTH,
  TITLE_MAX_LENGTH,
  URL_MAX_LENGTH,
} from '@/utils/validation'

export type LinkField = 'destinationUrl' | 'title' | 'slug'

export const LINK_LABELS: Record<LinkField, string> = { destinationUrl: 'URL đích', title: 'Tiêu đề', slug: 'Slug' }

const SLUG_LENGTH_MESSAGE = `Slug phải có độ dài từ ${SLUG_MIN_LENGTH}-${SLUG_MAX_LENGTH} ký tự`

export const LINK_MESSAGES: FieldMessageOverrides = {
  destinationUrl: {
    REQUIRED: 'Nhập URL',
    INVALID_FORMAT: 'URL không hợp lệ',
    TOO_LONG: `URL tối đa ${formatNumber(URL_MAX_LENGTH)} ký tự`,
  },
  title: { TOO_LONG: `Tiêu đề tối đa ${TITLE_MAX_LENGTH} ký tự` },
  slug: {
    TOO_SHORT: SLUG_LENGTH_MESSAGE,
    TOO_LONG: SLUG_LENGTH_MESSAGE,
    INVALID_FORMAT: 'Slug chỉ gồm chữ cái, số, - và _',
    INVALID: 'Slug không được bắt đầu bằng _',
  },
}

export const LINK_CHECKS: Record<LinkField, (value: string) => FieldErrorCode | null> = {
  destinationUrl: checkDestinationUrl,
  title: checkTitle,
  slug: checkSlug,
}

export const SHORT_DOMAIN = SHORT_URL_BASE.replace(/^https?:\/\//, '')

/** Error message for a field's value, or null when valid. */
export function linkFieldError(field: LinkField, value: string): string | null {
  const code = LINK_CHECKS[field](value)
  return code && (LINK_MESSAGES[field]?.[code] ?? fieldMessage(code, LINK_LABELS[field]))
}
