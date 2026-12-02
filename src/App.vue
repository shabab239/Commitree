<script setup lang="ts">
import { computed } from 'vue'
import LevelsDialog from './components/LevelsDialog.vue'
import Modal from './components/Modal.vue'
import RebaseDialog from './components/RebaseDialog.vue'
import RichText from './components/RichText.vue'
import Terminal from './components/Terminal.vue'
import TourDialog from './components/TourDialog.vue'
import TreeView from './components/TreeView.vue'
import { allLevels, levelNumber } from './levels/index.ts'
import { bestFor, goal, nextLevel, openTour, resetLevel, startSandbox, state, toggleTheme, undo, world } from './store.ts'

const levelLabel = computed(() => (state.level ? `${levelNumber(state.level.id)}  ${state.level.title}` : 'Sandbox'))
const isLast = computed(() => state.level?.id === allLevels.at(-1)?.id)
const close = () => (state.dialog = null)
</script>

<template>
  <div class="app">
    <header class="topbar">
      <a class="brand" href="./" aria-label="Commitree home">
        <svg class="logo" viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
          <rect width="32" height="32" rx="8" class="logo-tile" />
          <path d="M9 22V10M9 16c0 0 0-3 7-3h3" class="logo-line" />
          <circle cx="9" cy="10" r="2.6" class="logo-dot" />
          <circle cx="9" cy="22" r="2.6" class="logo-dot" />
          <circle cx="21.5" cy="13" r="2.6" class="logo-dot" />
        </svg>
        <span>Commitree</span>
      </a>
      <button class="level-pill" title="All levels" @click="state.dialog = 'levels'">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 4h10M3 8h10M3 12h10" /></svg>
        <span>{{ levelLabel }}</span>
      </button>
      <nav class="actions">
        <button v-if="state.level" class="tool" title="Lesson" @click="state.dialog = 'intro'">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 3.5h4a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 0-1.5-1.5h-4zM13.5 3.5h-4A1.5 1.5 0 0 0 8 5v8a1.5 1.5 0 0 1 1.5-1.5h4z" /></svg>
          <span class="label">Lesson</span>
        </button>
        <button v-if="goal" class="tool" title="Goal" @click="state.dialog = 'goal'">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" /><circle cx="8" cy="8" r="2" /></svg>
          <span class="label">Goal</span>
        </button>
        <button class="tool" title="Undo" :disabled="!state.canUndo" @click="undo()">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M5.5 3.5L2.5 6.5l3 3M3 6.5h6.5a3.5 3.5 0 0 1 0 7H7" /></svg>
          <span class="label">Undo</span>
        </button>
        <button class="tool" title="Reset" @click="resetLevel()">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.5h-2.5" /></svg>
          <span class="label">Reset</span>
        </button>
        <span class="sep" />
        <button class="tool" title="How to play" aria-label="How to play" @click="openTour()">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M6.3 6.2a1.8 1.8 0 0 1 3.5.6c0 1.2-1.8 1.5-1.8 2.6M8 11.3v.1" /></svg>
        </button>
        <button class="tool" :title="state.theme === 'dark' ? 'Light theme' : 'Dark theme'" @click="toggleTheme">
          <svg v-if="state.theme === 'dark'" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" /></svg>
          <svg v-else viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M13.5 9.5A5.5 5.5 0 0 1 6.5 2.5a5.5 5.5 0 1 0 7 7z" /></svg>
        </button>
        <a class="tool" href="https://github.com/shabab239/Commitree" target="_blank" rel="noopener" title="Source on GitHub">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" class="filled"><path d="M8 .2a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.5c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.7-3.6 3.9.3.3.5.8.5 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 .2z" /></svg>
        </a>
      </nav>
    </header>

    <main class="workspace">
      <Terminal class="pane-terminal" />
      <section class="pane-graph">
        <div v-if="state.level" :class="['task', { solved: state.solved }]">
          <svg v-if="state.solved" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
          <span class="task-text"><span class="task-tag">{{ state.solved ? 'Solved' : 'Task' }}</span>{{ state.level.task }}</span>
          <span class="count" title="Commands used / shortest known">{{ state.commands }} / {{ bestFor(state.level) }}</span>
        </div>
        <div :class="['trees', { split: !!world.origin }]">
          <TreeView v-if="world.origin" class="tree-remote" :repo="world.origin" title="origin" remote />
          <TreeView :repo="world.local" :title="world.origin ? 'local' : ''" />
        </div>
      </section>
    </main>

    <Modal v-if="state.dialog === 'intro' && state.level" :title="`${levelNumber(state.level.id)}  ${state.level.title}`" @close="close">
      <p v-for="(p, i) in state.level.intro" :key="i"><RichText :text="p" /></p>
      <div class="task-box"><span class="eyebrow">Your task</span>{{ state.level.task }}</div>
      <template #actions>
        <button class="btn" @click="state.dialog = 'goal'">See goal</button>
        <button class="btn primary" @click="close">Start</button>
      </template>
    </Modal>

    <Modal v-if="state.dialog === 'goal' && goal" title="Goal" wide @close="close">
      <p v-if="state.level" class="muted">{{ state.level.task }}</p>
      <div :class="['goal-trees', { split: !!goal.origin }]">
        <TreeView v-if="goal.origin" :repo="goal.origin" title="origin" still remote />
        <TreeView :repo="goal.local" :title="goal.origin ? 'local' : ''" still />
      </div>
      <p v-if="state.level?.compareHead" class="muted small">HEAD has to end up in the same place too.</p>
      <template #actions>
        <button class="btn primary" @click="close">Back to it</button>
      </template>
    </Modal>

    <Modal v-if="state.dialog === 'done' && state.level" title="Solved" @close="close">
      <p>
        You used <strong>{{ state.commands }}</strong> command{{ state.commands === 1 ? '' : 's' }}; the shortest known solution uses
        <strong>{{ bestFor(state.level) }}</strong>.
      </p>
      <p v-if="isLast" class="muted">That was the last level. The sandbox is yours.</p>
      <template #actions>
        <button class="btn" @click="close">Stay here</button>
        <button v-if="isLast" class="btn primary" @click="startSandbox()">Open sandbox</button>
        <button v-else class="btn primary" @click="nextLevel()">Next level</button>
      </template>
    </Modal>

    <TourDialog v-if="state.dialog === 'tour'" />
    <LevelsDialog v-if="state.dialog === 'levels'" />
    <RebaseDialog v-if="state.rebase" />
  </div>
</template>
