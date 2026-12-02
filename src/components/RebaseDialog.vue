<script setup lang="ts">
import { reactive } from 'vue'
import { finishRebase, state } from '../store.ts'
import Modal from './Modal.vue'
import { t } from '../i18n.ts'

const rows = reactive((state.rebase?.commits ?? []).map((c) => ({ ...c, keep: true })))

function move(i: number, by: number) {
  const j = i + by
  if (j < 0 || j >= rows.length) return
  const [row] = rows.splice(i, 1)
  rows.splice(j, 0, row)
}

const apply = () => finishRebase(rows.filter((r) => r.keep).map((r) => r.id))
const cancel = () => finishRebase(null)
</script>

<template>
  <Modal :title="t('rebaseTitle')" @close="cancel">
    <p class="muted">{{ t('rebaseHelp') }}</p>
    <ol class="rebase-list">
      <li v-for="(r, i) in rows" :key="r.id" :class="{ dropped: !r.keep }">
        <label class="pick">
          <input v-model="r.keep" type="checkbox" />
          <code>{{ r.id }}</code>
          <span class="msg">{{ r.message }}</span>
        </label>
        <span class="move">
          <button class="icon-btn" :disabled="i === 0" :aria-label="t('moveUp', { id: r.id })" @click="move(i, -1)">
            <svg viewBox="0 0 16 16" width="14" height="14"><path d="M8 12V4M4 8l4-4 4 4" /></svg>
          </button>
          <button class="icon-btn" :disabled="i === rows.length - 1" :aria-label="t('moveDown', { id: r.id })" @click="move(i, 1)">
            <svg viewBox="0 0 16 16" width="14" height="14"><path d="M8 4v8M4 8l4 4 4-4" /></svg>
          </button>
        </span>
      </li>
    </ol>
    <template #actions>
      <button class="btn" @click="cancel">{{ t('cancel') }}</button>
      <button class="btn primary" @click="apply">{{ t('applyRebase') }}</button>
    </template>
  </Modal>
</template>
