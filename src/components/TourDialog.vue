<script setup lang="ts">
import { computed, ref } from 'vue'
import { lang, setLang } from '../i18n.ts'
import type { Lang } from '../i18n.ts'
import { finishTour, state } from '../store.ts'
import Modal from './Modal.vue'
import RichText from './RichText.vue'

type Art = 'tree' | 'labels' | 'terminal' | 'levels'
interface Step {
  title: string
  body: string[]
  art: Art
}

const content: Record<Lang, { steps: Step[]; ui: Record<string, string> }> = {
  en: {
    steps: [
      {
        title: 'Welcome to Commitree',
        art: 'tree',
        body: [
          'Git is the tool developers use to save the history of a project. Every saved version is called a commit.',
          'You do not need to know git yet. Each level first explains one idea in plain words, then asks you to try it.',
          'A few short steps follow. You can open this again any time from the ? button.',
        ],
      },
      {
        title: 'The tree shows your project history',
        art: 'labels',
        body: [
          'Each circle is a commit. The line to its left joins it to the commit it was built on.',
          'Labels like `main` are branches: names that point at a commit. The filled label (with a *) is the branch you are on right now.',
        ],
      },
      {
        title: 'You change it by typing commands',
        art: 'terminal',
        body: [
          'Type a git command in the box at the bottom of the terminal and press Enter (or tap the arrow). The tree updates straight away.',
          'Do not know what to type? In the first lessons the commands to try are shown right above the box: click one to fill it in, then press Enter.',
          'Made a mistake? Press Undo, or Reset to start the level over.',
        ],
      },
      {
        title: 'Each level is a small puzzle',
        art: 'levels',
        body: [
          'The task sits at the top of the tree. Make your tree look like the Goal (the target button shows it) and the level is solved.',
          'The counter shows how many commands you used against the shortest known answer. Fewer is better, but any answer counts.',
          'Ready? Level 1 starts with the very first command: `git commit`.',
        ],
      },
    ],
    ui: {
      skip: 'Skip', back: 'Back', next: 'Next', startLevel: 'Start level 1', done: 'Done',
      typeHere: 'type here, press Enter', task: 'Task: Make two commits.', match: 'match the Goal',
    },
  },
  bn: {
    steps: [
      {
        title: 'Commitree-তে স্বাগতম',
        art: 'tree',
        body: [
          'গিট (Git) হলো এমন একটা টুল, যেটা দিয়ে ডেভেলপাররা প্রজেক্টের পুরো ইতিহাস সেভ করে রাখে। প্রতিটা সেভ করা ভার্সনকে বলে একটা কমিট।',
          'আগে থেকে গিট জানার দরকার নেই। প্রতিটা লেভেল আগে সহজ ভাষায় একটা আইডিয়া বোঝাবে, তারপর আপনাকে নিজে করে দেখতে বলবে।',
          'সামনে ছোট কয়েকটা ধাপ। পরে আবার দেখতে চাইলে উপরের ? বাটনে চাপুন।',
        ],
      },
      {
        title: 'ট্রি-তে আপনার প্রজেক্টের ইতিহাস',
        art: 'labels',
        body: [
          'প্রতিটা গোল চিহ্ন একটা কমিট। বাঁ দিকের লাইনটা দেখায় কোন কমিটের উপর এটা বানানো হয়েছে।',
          '`main`-এর মতো লেবেলগুলো হলো ব্রাঞ্চ: একটা কমিটের দিকে তাক করা একটা নাম। রঙ করা লেবেলটা (* চিহ্ন দেওয়া) হলো যে ব্রাঞ্চে আপনি এখন আছেন।',
        ],
      },
      {
        title: 'কমান্ড লিখে ট্রি বদলান',
        art: 'terminal',
        body: [
          'টার্মিনালের নিচের বক্সে একটা গিট কমান্ড লিখে Enter চাপুন (বা তীর বাটনে চাপুন)। সাথে সাথে ট্রি বদলে যাবে।',
          'কী লিখবেন বুঝছেন না? প্রথম লেসনগুলোতে বক্সের ঠিক উপরে কমান্ড দেখানো থাকে: চাপলে বক্সে বসে যাবে, তারপর Enter চাপুন।',
          'ভুল হয়ে গেলে আনডু চাপুন, অথবা রিসেট চেপে লেভেলটা আবার শুরু করুন।',
        ],
      },
      {
        title: 'প্রতিটা লেভেল একটা ছোট ধাঁধা',
        art: 'levels',
        body: [
          'টাস্কটা ট্রি-এর উপরে লেখা থাকে। আপনার ট্রি-কে গোলের মতো বানাতে পারলেই লেভেল সলভড। (গোল বাটনে চাপলে টার্গেট দেখা যায়।)',
          'কাউন্টারে দেখায় আপনি কয়টা কমান্ড লাগালেন, আর সবচেয়ে ছোট জানা উত্তরে কয়টা লাগে। কম হলে ভালো, তবে যেকোনো সঠিক উত্তরই চলবে।',
          'রেডি? লেভেল ১ শুরু হবে একদম প্রথম কমান্ড দিয়ে: `git commit`।',
        ],
      },
    ],
    ui: {
      skip: 'এড়িয়ে যান', back: 'পেছনে', next: 'পরের ধাপ', startLevel: 'লেভেল ১ শুরু করুন', done: 'শেষ',
      typeHere: 'এখানে লিখে Enter চাপুন', task: 'টাস্ক: দুটো কমিট করুন।', match: 'গোলের সাথে মেলান',
    },
  },
}

// Step 0 picks the language; steps 1..n are the tour itself.
const i = ref(0)
const c = computed(() => content[lang.value])
const total = computed(() => c.value.steps.length + 1)
const step = computed(() => (i.value > 0 ? c.value.steps[i.value - 1] : null))
const last = computed(() => i.value === total.value - 1)
const title = computed(() => step.value?.title ?? 'Choose your language · ভাষা বেছে নিন')
const next = () => (last.value ? finishTour() : i.value++)
const pick = (l: Lang) => setLang(l)
</script>

<template>
  <Modal :title="title" @close="finishTour">
    <div v-if="!step" class="lang-pick" role="radiogroup" aria-label="Language">
      <button
        v-for="opt in [{ id: 'en', label: 'English', note: 'Default' }, { id: 'bn', label: 'বাংলা', note: 'Bangla' }] as { id: Lang; label: string; note: string }[]"
        :key="opt.id"
        role="radio"
        :aria-checked="lang === opt.id"
        :lang="opt.id"
        :class="['lang-option', { on: lang === opt.id }]"
        @click="pick(opt.id)"
      >
        <span class="lang-name">{{ opt.label }}</span>
        <span class="lang-note">{{ opt.note }}</span>
      </button>
      <p class="muted small">You can switch any time from the top bar. · উপরের বার থেকে যেকোনো সময় বদলানো যাবে।</p>
    </div>
    <template v-else>
      <div class="tour-art" aria-hidden="true">
        <svg viewBox="0 0 320 110" width="100%" height="110">
          <template v-if="step.art === 'tree' || step.art === 'labels'">
            <path d="M60 45 L140 45 L220 45" class="t-edge" />
            <path d="M140 45 C175 45 185 85 220 85" class="t-edge" />
            <circle cx="60" cy="45" r="15" class="t-node" /><text x="60" y="45" class="t-id">C0</text>
            <circle cx="140" cy="45" r="15" class="t-node" /><text x="140" y="45" class="t-id">C1</text>
            <circle cx="220" cy="45" r="15" class="t-node head" /><text x="220" y="45" class="t-id">C2</text>
            <circle cx="220" cy="85" r="15" class="t-node" /><text x="220" y="85" class="t-id">C3</text>
            <template v-if="step.art === 'labels'">
              <rect x="248" y="35" width="56" height="20" rx="5" class="t-ref current" /><text x="276" y="45" class="t-ref-text on">main*</text>
              <rect x="248" y="75" width="60" height="20" rx="5" class="t-ref" /><text x="278" y="85" class="t-ref-text">bugFix</text>
            </template>
          </template>
          <template v-else-if="step.art === 'terminal'">
            <rect x="20" y="12" width="280" height="86" rx="8" class="t-box" />
            <text x="38" y="38" class="t-mono"><tspan class="t-accent">$</tspan> git commit</text>
            <text x="38" y="58" class="t-mono t-dim">[main C2] Work in C2</text>
            <rect x="34" y="70" width="252" height="20" rx="5" class="t-input" />
            <text x="44" y="80" class="t-mono t-dim" dominant-baseline="central"><tspan class="t-accent">$</tspan> {{ c.ui.typeHere }}</text>
          </template>
          <template v-else>
            <rect x="20" y="16" width="280" height="30" rx="6" class="t-box" />
            <text x="34" y="31" class="t-mono" dominant-baseline="central">{{ c.ui.task }}</text>
            <text x="286" y="31" class="t-mono t-dim" text-anchor="end" dominant-baseline="central">0 / 2</text>
            <circle cx="60" cy="80" r="13" class="t-node" />
            <circle cx="120" cy="80" r="13" class="t-node" />
            <path d="M73 80 L107 80" class="t-edge" />
            <text x="160" y="80" class="t-mono t-dim" dominant-baseline="central">→ {{ c.ui.match }}</text>
          </template>
        </svg>
      </div>
      <p v-for="(p, k) in step.body" :key="k"><RichText :text="p" /></p>
    </template>
    <template #actions>
      <span class="dots grow" aria-hidden="true"><span v-for="k in total" :key="k" :class="{ on: k - 1 === i }" /></span>
      <button v-if="i > 0" class="btn" @click="i--">{{ c.ui.back }}</button>
      <button v-else class="btn" @click="finishTour">{{ c.ui.skip }}</button>
      <button class="btn primary" @click="next">{{ last ? (state.level?.id === 'commit' ? c.ui.startLevel : c.ui.done) : c.ui.next }}</button>
    </template>
  </Modal>
</template>
