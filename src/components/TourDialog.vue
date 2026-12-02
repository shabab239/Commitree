<script setup lang="ts">
import { computed, ref } from 'vue'
import { finishTour, state } from '../store.ts'
import Modal from './Modal.vue'
import RichText from './RichText.vue'

interface Step {
  title: string
  body: string[]
  /** Which picture to draw for this step. */
  art: 'tree' | 'labels' | 'terminal' | 'levels'
}

const steps: Step[] = [
  {
    title: 'Welcome to Commitree',
    art: 'tree',
    body: [
      'Git is the tool developers use to save the history of a project. Every saved version is called a commit.',
      'You do not need to know git yet. Each level first explains one idea in plain words, then asks you to try it.',
      'This takes four short steps. You can open it again any time from the ? button.',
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
]

const i = ref(0)
const step = computed(() => steps[i.value])
const last = computed(() => i.value === steps.length - 1)
const next = () => (last.value ? finishTour() : i.value++)
</script>

<template>
  <Modal :title="step.title" @close="finishTour">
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
          <text x="44" y="80" class="t-mono t-dim" dominant-baseline="central"><tspan class="t-accent">$</tspan> type here, press Enter</text>
        </template>
        <template v-else>
          <rect x="20" y="16" width="280" height="30" rx="6" class="t-box" />
          <text x="34" y="31" class="t-mono" dominant-baseline="central">Task: Make two commits.</text>
          <text x="286" y="31" class="t-mono t-dim" text-anchor="end" dominant-baseline="central">0 / 2</text>
          <circle cx="60" cy="80" r="13" class="t-node" />
          <circle cx="120" cy="80" r="13" class="t-node" />
          <path d="M73 80 L107 80" class="t-edge" />
          <text x="160" y="80" class="t-mono t-dim" dominant-baseline="central">→ match the Goal</text>
        </template>
      </svg>
    </div>
    <p v-for="(p, k) in step.body" :key="k"><RichText :text="p" /></p>
    <template #actions>
      <span class="dots grow" aria-hidden="true"><span v-for="(_, k) in steps" :key="k" :class="{ on: k === i }" /></span>
      <button v-if="i > 0" class="btn" @click="i--">Back</button>
      <button v-else class="btn" @click="finishTour">Skip</button>
      <button class="btn primary" @click="next">{{ last ? (state.level?.id === 'commit' ? 'Start level 1' : 'Done') : 'Next' }}</button>
    </template>
  </Modal>
</template>
