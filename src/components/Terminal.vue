<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import RichText from './RichText.vue'
import { hintCommands, run, state, suggest } from '../store.ts'
import { lt, t } from '../i18n.ts'

const input = ref<HTMLInputElement>()
const logEl = ref<HTMLElement>()
const past: string[] = []
let cursor = 0

const chips = computed(() => (state.level && state.hintOpen && !state.solved ? hintCommands() : []))

function submit() {
  const value = state.draft.trim()
  if (!value) return
  if (past.at(-1) !== value) past.push(value)
  cursor = past.length
  state.draft = ''
  run(value)
}

function older() {
  if (!past.length) return
  cursor = Math.max(0, cursor - 1)
  state.draft = past[cursor]
}

function newer() {
  cursor = Math.min(past.length, cursor + 1)
  state.draft = past[cursor] ?? ''
}

function focus() {
  if (window.getSelection()?.toString()) return
  input.value?.focus({ preventScroll: true })
}

function pick(cmd: string) {
  suggest(cmd)
  nextTick(() => {
    focus()
    input.value?.setSelectionRange(cmd.length, cmd.length)
  })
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
    <div v-if="state.level && !state.solved" class="assist" @click.stop>
      <template v-if="state.hintOpen">
        <p class="assist-hint"><RichText :text="lt(state.level).hint" /></p>
        <div v-if="chips.length" class="chips">
          <span class="chips-label">{{ t('chipsLabel') }}</span>
          <button v-for="(c, i) in chips" :key="i" class="chip" @click="pick(c)">{{ c }}</button>
        </div>
      </template>
      <button v-else class="link-btn" @click="state.hintOpen = true">{{ t('showHint') }}</button>
    </div>
    <form class="input-row" @submit.prevent="submit">
      <span class="prompt">$</span>
      <input
        ref="input"
        v-model="state.draft"
        :aria-label="t('command')"
        :placeholder="t('placeholder')"
        autocomplete="off"
        autocapitalize="off"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="send"
        @keydown.up.prevent="older"
        @keydown.down.prevent="newer"
      />
      <button class="run-btn" type="submit" :disabled="!state.draft.trim()" :aria-label="t('runCommand')">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
      </button>
    </form>
  </section>
</template>
