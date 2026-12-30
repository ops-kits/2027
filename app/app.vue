<script setup lang="ts">
import { startFilm } from '~/film/film.js'

const { song, siteUrl } = useRuntimeConfig().public
const message = ref('កំពុងបើក...')

const title = 'ឆ្លងឆ្នាំម្នាក់ឯង 2027'
const description = 'គេមានគូ ខ្ញុំមាន Deadline! ជូតកញ្ចក់ ហើយរាប់ថយក្រោយចូលឆ្នាំថ្មីជាមួយគ្នា 🎆'

useSeoMeta({
  title,
  description,
  themeColor: '#04060f',
  ogType: 'website',
  ogUrl: siteUrl,
  ogLocale: 'km_KH',
  ogSiteName: title,
  ogTitle: title,
  ogDescription: description,
  ogImage: `${siteUrl}/og.jpg`,
  ogImageType: 'image/jpeg',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'អ្នកសរសេរកូដម្នាក់ និងឆ្មាមួយក្បាល មើលកាំជ្រួច 2027 នៅភ្នំពេញ',
  twitterCard: 'summary_large_image',
})

useHead({
  link: [
    { rel: 'canonical', href: siteUrl },
    { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
    { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
  htmlAttrs: { lang: 'km', class: 'shut' },
  bodyAttrs: { class: 'shutb' },
})

onMounted(async () => {
  history.scrollRestoration = 'manual'
  try {
    await startFilm(song)
  } catch (error) {
    console.error(error)
    message.value = 'បើកមិនបាន សូមបើកម្តងទៀត'
  }
})
</script>

<template>
  <div>
    <div id="load">
      <p id="loadmsg">{{ message }}</p>
    </div>
    <main id="track"></main>
    <div id="ui">
      <section id="s0" data-a="-1" data-b=".34">
        <h1>ឆ្លងឆ្នាំម្នាក់ឯង</h1>
        <p id="left"></p>
      </section>
      <section class="high side" data-a="1.12" data-b="1.8">
        <div class="say">គេមានគូ<br />ខ្ញុំមាន Deadline</div>
      </section>
      <section class="low side" data-a="3.42" data-b="3.92">
        <div class="say">Bug នេះ Fix បាន<br />បេះដូងវិញ Fix មិនចេញ</div>
      </section>
      <section class="low side" data-a="4.32" data-b="4.86">
        <div class="say">កៅអីនេះ<br />ទុកឱ្យអ្នកណា?</div>
      </section>
      <section id="end" class="side" data-a="8.35" data-b="99">
        <h2>សួស្តីឆ្នាំថ្មី 2027</h2>
        <p>មានឆ្មានៅជាមួយ ក៏គ្រាន់ដែរ</p>
        <div class="row">
          <button id="save">រក្សាទុករូប</button><button id="again" class="alt">មើលម្តងទៀត</button>
          <a id="by" href="/credits.txt" target="_blank" aria-label="ភ្លេង">♪</a>
        </div>
      </section>
    </div>
    <div id="dim"></div>
    <ChatPhone />
    <canvas id="paw" aria-hidden="true"></canvas>
    <div id="wipe">
      <p>ជួយឆ្មាជូតកញ្ចក់ផង</p>
      <small>ពាក់កាស ស្តាប់ពីរោះជាង</small>
    </div>
    <button id="snd" class="alt" aria-pressed="true" aria-label="បិទសំឡេង">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor" />
        <path class="on" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" />
        <path class="off" d="m16 9.500 5 5m0-5-5 5" />
      </svg>
    </button>
    <div v-if="song.youtube" id="pola">
      <div id="tube"></div>
      <p>Countdownទឹកភ្នែក</p>
    </div>
    <div id="hint">អូសចុះ<i></i></div>
  </div>
</template>
