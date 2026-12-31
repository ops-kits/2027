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
  // happyKey: the SHA-256 of my-key.txt. Only a browser with that key may write names on /happy.
  // Change the address with NUXT_PUBLIC_SITE_URL. Link previews need the full address.
  runtimeConfig: {
    public: {
      song,
      siteUrl: 'https://2027.limmengty.com',
      happyKey: 'd7c2f4c263eadd9aa2f64eb6da3065fc916898a5733c4506f45853c80bc58003',
    },
  },
  // The film also draws with these fonts on canvas, so they are always loaded.
  fonts: {
    defaults: { subsets: ['khmer', 'latin'], styles: ['normal'] },
    families: [
      { name: 'Koulen', weights: [400], global: true },
      { name: 'Moul', weights: [400], global: true },
      { name: 'Freehand', weights: [400], global: true },
      { name: 'Kantumruy Pro', weights: [600, 700], global: true },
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
