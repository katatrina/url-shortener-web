// The parts of the Cloudflare Turnstile script API this app uses.
interface TurnstileRenderOptions {
  sitekey: string
  action?: string
  theme?: 'auto' | 'light' | 'dark'
  /** Widget text language, e.g. 'vi'; defaults to the browser's. */
  language?: string
  /** 'flexible' fills the container's width (300px minimum). */
  size?: 'normal' | 'flexible' | 'compact'
  callback?: (token: string) => void
  'expired-callback'?: () => void
  'error-callback'?: () => void
}

interface Turnstile {
  render(container: HTMLElement | string, options: TurnstileRenderOptions): string | undefined
  reset(widgetId?: string): void
  remove(widgetId?: string): void
}

interface Window {
  turnstile?: Turnstile
}
