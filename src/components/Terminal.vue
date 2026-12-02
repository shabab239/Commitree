<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { run, state } from '../store.ts'

const text = ref('')
const input = ref<HTMLInputElement>()
const logEl = ref<HTMLElement>()
const past: string[] = []
let cursor = 0

function submit() {
  const value = text.value.trim()
  if (!value) return
  if (past.at(-1) !== value) past.push(value)
  cursor = past.length
  text.value = ''
  run(value)
}

function older() {
  if (!past.length) return
  cursor = Math.max(0, cursor - 1)
  text.value = past[cursor]
}

function newer() {
  cursor = Math.min(past.length, cursor + 1)
  text.value = past[cursor] ?? ''
}

function focus() {
  if (window.getSelection()?.toString()) return
  input.value?.focus({ preventScroll: true })
}

watch(
  () => state.log.length,
  async () => {
    await nextTick()
    logEl.value?.scrollTo({ top: logEl.value.scrollHeight })
  },
)

watch(
  () => state.dialog || state.rebase,
  (open) => {
    if (!open && matchMedia('(pointer: fine)').matches) nextTick(focus)
  },
)

onMounted(() => {
  if (matchMedia('(pointer: fine)').matches && !state.dialog) focus()
})
</script>

<template>
  <section class="terminal" @click="focus">
    <div ref="logEl" class="log" aria-live="polite">
      <div v-for="e in state.log" :key="e.id" :class="['line', e.kind]">
        <span v-if="e.kind === 'cmd'" class="prompt">$</span>{{ e.text }}
      </div>
    </div>
    <form class="input-row" @submit.prevent="submit">
      <span class="prompt">$</span>
      <input
        ref="input"
        v-model="text"
        aria-label="Command"
        placeholder="git commit"
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
        @keydown.up.prevent="older"
        @keydown.down.prevent="newer"
      />
    </form>
  </section>
</template>
