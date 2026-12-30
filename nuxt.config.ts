import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import song from './song.json'

// A song you may only play for yourself: `pnpm dev` uses it, a build never contains it.
const own = fileURLToPath(new URL('./private', import.meta.url))
const ownSong = existsSync(`${own}/song.json`) && JSON.parse(readFileSync(`${own}/song.json`, 'utf8'))

export default defineNuxtConfig({
  compatibilityDate: '2026-12-31',
  devtools: { enabled: false },
  modules: ['@nuxt/fonts'],
  css: ['~/assets/film.css'],
  // Change the address with NUXT_PUBLIC_SITE_URL. Link previews need the full address.
  runtimeConfig: { public: { song, siteUrl: 'https://2027.limmengty.com' } },
  // The film also draws with these fonts on canvas, so they are always loaded.
  fonts: {
    defaults: { subsets: ['khmer', 'latin'], styles: ['normal'] },
    families: [
      { name: 'Moul', weights: [400], global: true },
      { name: 'Freehand', weights: [400], global: true },
      { name: 'Kantumruy Pro', weights: [600], global: true },
      { name: 'Noto Sans Khmer', weights: [400, 600], global: true },
    ],
  },
  $development: ownSong
    ? {
        runtimeConfig: { public: { song: ownSong } },
        nitro: { publicAssets: [{ dir: own, baseURL: '/private', maxAge: 0 }] },
      }
    : {},
})
