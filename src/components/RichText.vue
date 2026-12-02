<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ text: string }>()
// Backtick spans become <code>; everything else stays plain text (no HTML is ever injected).
const parts = computed(() => props.text.split('`').map((t, i) => ({ t, code: i % 2 === 1 })))
</script>

<template>
  <span><template v-for="(p, i) in parts" :key="i"><code v-if="p.code">{{ p.t }}</code><template v-else>{{ p.t }}</template></template></span>
</template>
