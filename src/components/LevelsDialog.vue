<script setup lang="ts">
import { bestFor, loadLevel, startSandbox, state } from '../store.ts'
import { levelNumber, sequences } from '../levels/index.ts'
import Modal from './Modal.vue'

const done = (id: string) => state.progress[id] !== undefined
</script>

<template>
  <Modal title="Levels" wide @close="state.dialog = null">
    <div class="sequences">
      <section v-for="s in sequences" :key="s.id" class="sequence">
        <h3>{{ s.title }}</h3>
        <p class="muted">{{ s.blurb }}</p>
        <ul>
          <li v-for="l in s.levels" :key="l.id">
            <button :class="['level-row', { active: state.level?.id === l.id }]" @click="loadLevel(l.id)">
              <span class="num">{{ levelNumber(l.id) }}</span>
              <span class="name">{{ l.title }}</span>
              <span v-if="done(l.id)" class="score" :title="`Your best: ${state.progress[l.id]}, shortest known: ${bestFor(l)}`">
                <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5l3 3 6-7" /></svg>
                {{ state.progress[l.id] }}/{{ bestFor(l) }}
              </span>
            </button>
          </li>
        </ul>
      </section>
    </div>
    <template #actions>
      <span class="muted grow">{{ Object.keys(state.progress).length }} of {{ sequences.reduce((n, s) => n + s.levels.length, 0) }} solved</span>
      <button class="btn" @click="startSandbox()">Open sandbox</button>
    </template>
  </Modal>
</template>
