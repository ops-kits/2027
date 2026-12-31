<script setup lang="ts">
import { startHappy } from '~/happy/scene.js'

const { siteUrl, happyKey } = useRuntimeConfig().public
const failed = ref(false)

const title = 'ផាវមួយកញ្ចប់ ជូនអ្នក'
const description = 'ហាមអុជម្នាក់ឯង! មានឆ្មាមួយក្បាលចាំអុជជាមួយ 🎆'
const url = `${siteUrl}/happy`

useSeoMeta({
  title,
  description,
  themeColor: '#ffc60b',
  ogType: 'website',
  ogUrl: url,
  ogLocale: 'km_KH',
  ogSiteName: title,
  ogTitle: title,
  ogDescription: description,
  ogImage: `${siteUrl}/og-happy.jpg`,
  ogImageType: 'image/jpeg',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'ឆ្មាមួយក្បាលឱបកាំជ្រួច អង្គុយលើប្រអប់ផាវ',
  twitterCard: 'summary_large_image',
})

useHead({
  link: [
    { rel: 'canonical', href: url },
    { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
    { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
  htmlAttrs: { lang: 'km' },
})

onMounted(async () => {
  // Nuxt hides the part after `?` while the page starts, so read the address the browser opened.
  const { search } = new URL(performance.getEntriesByType('navigation')[0]?.name ?? location.href)
  try {
    await startHappy(happyKey, search)
    if (search.includes('me=')) await navigateTo('/happy', { replace: true }) // never leave the key in the address
  } catch (error) {
    console.error(error)
    failed.value = true
  }
})
</script>

<template>
  <main>
    <h1><span>ហាមអុជ</span><span>ម្នាក់ឯង</span></h1>
    <canvas id="c" role="img" aria-label="ឆ្មាអង្គុយលើប្រអប់ផាវ"></canvas>
    <p v-if="failed" role="alert">បើកមិនបាន សូមបើកម្តងទៀត</p>
    <form id="ask" class="bar off">
      <label for="to">ជូន</label>
      <input id="to" maxlength="12" autocomplete="off" spellcheck="false" placeholder="ឈ្មោះមិត្ត" />
      <button>អុជ</button>
    </form>
    <div id="end" class="bar off">
      <button id="again" type="button"></button>
      <button id="send" type="button"></button>
    </div>
  </main>
</template>

<style src="~/assets/happy.css"></style>
