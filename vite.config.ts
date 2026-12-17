import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@nuxt/ui/vite'

export default defineConfig({
  plugins: [
    vue(),
    ui({
      // Light theme only for now (see Notion 03 — UI/UX Design).
      colorMode: false,
      // Bundle the icons used in src/, so none are fetched from the Iconify API at runtime.
      icon: { clientBundle: { scan: { globInclude: ['src/**/*.{vue,ts}'] }, icons: ['svg-spinners:bars-rotate-fade'] } },
      ui: {
        colors: {
          // `primary` is overridden to near-black in src/assets/css/main.css.
          // Blue stays available as `info` for links and data accents.
          primary: 'blue',
          neutral: 'neutral',
        },
        // Twelve fading bars.
        icons: { loading: 'i-svg-spinners-bars-rotate-fade' },
        // Corners grow with the component: fields 6px, buttons 8px, cards 12px, modals 16px
        // (Nuxt UI's default --ui-radius of 4px; rounded-md is 1.5×, rounded-lg 2×, rounded-xl 3×, rounded-2xl 4×).
        card: { slots: { root: 'rounded-xl' } },
        // Center modals with margins: the default translate can land between pixels,
        // which blurs edges and makes buttons shift while their color changes.
        modal: {
          compoundVariants: [
            {
              scrollable: false,
              fullscreen: false,
              class: { content: 'inset-0 m-auto h-fit translate-x-0 translate-y-0 rounded-2xl' },
            },
          ],
        },
        // Fields: on focus the border turns black (red with an error) and a bit thicker, without the faded 3px outline.
        // Login and signup use the default color (black); dashboard fields use color="neutral" (gray).
        // Placeholders one step lighter than text-dimmed.
        // Fields are size lg everywhere. UFieldGroup still needs size="lg": it passes only an explicit size to its children.
        input: {
          // Clicking just outside a field put the (blinking) caret in this wrapper, right after the input.
          // Text inside the input can still be selected.
          slots: { root: 'select-none' },
          // 14px text like labels; 16px on phones, where iOS zooms in on smaller fields.
          variants: { size: { lg: { base: 'px-3 py-2 text-base/5 sm:text-sm/5 gap-2' } } },
          defaultVariants: { size: 'lg' },
          compoundVariants: [
            { variant: ['outline', 'subtle'], class: 'focus-visible:outline-0 focus-visible:ring-[1.5px] placeholder:text-(--ui-color-neutral-400)' },
            // color="neutral" (dashboard fields): a softer gray instead of black.
            { color: 'neutral', variant: ['outline', 'subtle'], class: 'focus-visible:ring-(--ui-color-neutral-500)' },
          ],
        },
        select: {
          variants: { size: { lg: { base: 'px-3 py-2 text-base/5 sm:text-sm/5 gap-2' } } },
          defaultVariants: { size: 'lg' },
          compoundVariants: [
            { variant: ['outline', 'subtle'], class: 'focus-visible:outline-0 focus-visible:ring-[1.5px]' },
            { color: 'neutral', variant: ['outline', 'subtle'], class: 'focus-visible:ring-(--ui-color-neutral-500)' },
          ],
        },
        // Menu items: the default hover is gray at half strength, barely visible on white.
        dropdownMenu: {
          variants: { active: { false: { item: 'data-highlighted:before:bg-elevated data-[state=open]:before:bg-elevated' } } },
        },
        // Keyboard hints in a light mono font, so they read as keys rather than bold letters.
        kbd: { base: 'font-kbd font-light' },
        // Solid buttons stay opaque on hover: the default fades them to 75%, which looks disabled.
        button: {
          slots: { base: 'rounded-lg' },
          compoundVariants: [
            {
              color: 'primary',
              variant: 'solid',
              class: 'hover:bg-(--ui-color-neutral-700) active:bg-(--ui-color-neutral-700)',
            },
            {
              color: 'error',
              variant: 'solid',
              class: 'hover:bg-(--ui-color-error-600) active:bg-(--ui-color-error-700)',
            },
            // The spinner animates itself; rotating it too would look wrong.
            { loading: true, class: { leadingIcon: 'animate-none', trailingIcon: 'animate-none' } },
          ],
        },
      },
    }),
  ],
  server: {
    // The backend only allows CORS from http://localhost:5173 (ALLOWED_ORIGINS).
    // Fail fast instead of silently moving to 5174.
    port: 5173,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
