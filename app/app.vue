<script setup lang="ts">
import { startFilm } from '~/film/film.js'

const { song } = useRuntimeConfig().public
const message = ref('កំពុងបើក...')

useHead({
  title: 'ឆ្លងឆ្នាំម្នាក់ឯង 2027',
  meta: [{ name: 'description', content: 'សួស្តីឆ្នាំថ្មី 2027 សម្រាប់អ្នកឆ្លងឆ្នាំម្នាក់ឯង' }],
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
        <div class="row"><button id="save">រក្សាទុករូប</button><button id="again" class="alt">មើលម្តងទៀត</button></div>
        <small id="by"
          >ភ្លេង: <a :href="song.link" target="_blank" rel="noopener">{{ song.credit }}</a></small
        >
      </section>
    </div>
    <div id="dim"></div>
    <ChatPhone />
    <canvas id="paw" aria-hidden="true"></canvas>
    <div id="wipe">
      <p>ជួយឆ្មាជូតកញ្ចក់ផង</p>
      <small>ពាក់កាស ស្តាប់ពីរោះជាង</small>
    </div>
    <button id="snd" class="alt" aria-pressed="true">បិទសំឡេង</button>
    <div id="hint">អូសចុះ<i></i></div>
  </div>
</template>
