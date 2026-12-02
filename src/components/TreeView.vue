<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { layoutRepo } from '../engine/layout.ts'
import type { RefLabel, TreeLayout } from '../engine/layout.ts'
import type { Repo } from '../engine/types.ts'

const props = defineProps<{ repo: Repo; title?: string; still?: boolean; remote?: boolean }>()

const COL = 84
const ROW = 96
const R = 17
const LABEL_H = 19
const LABEL_GAP = 4
const MAX_SCALE = 1.2
const DURATION = 420

interface Pos {
  x: number
  y: number
  o: number
}

const el = ref<HTMLElement>()
const size = reactive({ w: 600, h: 320 })
// `still` views (the goal preview) skip animation and leftover commits.
const layout = computed(() => layoutRepo(props.repo, { remote: props.remote, hideOrphans: props.still }))
const pos = reactive<Record<string, Pos>>({})
const box = reactive({ x: 0, y: 0, w: 600, h: 320 })
let raf = 0
let drawn = false

const labelWidth = (l: RefLabel) => l.text.length * 7.1 + 16

function targets(l: TreeLayout): Record<string, Pos> {
  const t: Record<string, Pos> = {}
  for (const n of l.nodes) t[n.id] = { x: n.col * COL, y: n.row * ROW, o: n.faded ? 0.3 : 1 }
  return t
}

function bounds(l: TreeLayout, t: Record<string, Pos>) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const n of l.nodes) {
    const p = t[n.id]
    const labels = l.labels[n.id] ?? []
    const half = Math.max(R, ...labels.map((x) => labelWidth(x) / 2))
    minX = Math.min(minX, p.x - half)
    maxX = Math.max(maxX, p.x + half)
    minY = Math.min(minY, p.y - R)
    maxY = Math.max(maxY, p.y + R + (labels.length ? 6 + labels.length * (LABEL_H + LABEL_GAP) : 0))
  }
  const pad = 22
  let x = minX - pad
  let y = minY - pad
  let w = maxX - minX + pad * 2
  let h = maxY - minY + pad * 2
  // Never zoom in past MAX_SCALE: small trees stay a readable size instead of filling the pane.
  const minW = size.w / MAX_SCALE
  const minH = size.h / MAX_SCALE
  if (w < minW) {
    x -= (minW - w) / 2
    w = minW
  }
  if (h < minH) {
    y -= (minH - h) / 2
    h = minH
  }
  return { x, y, w, h }
}

function animate() {
  const l = layout.value
  const to = targets(l)
  const toBox = bounds(l, to)
  const from: Record<string, Pos> = {}
  for (const n of l.nodes) {
    const parent = n.parent ? pos[n.parent] : undefined
    from[n.id] = pos[n.id] ? { ...pos[n.id] } : parent ? { ...parent, o: 0 } : { ...to[n.id], o: 0 }
  }
  for (const id of Object.keys(pos)) if (!to[id]) delete pos[id]
  const fromBox = { ...box }
  cancelAnimationFrame(raf)
  const instant = props.still || !drawn || matchMedia('(prefers-reduced-motion: reduce)').matches
  drawn = true
  if (instant) {
    Object.assign(pos, to)
    Object.assign(box, toBox)
    return
  }
  const t0 = performance.now()
  const tick = (now: number) => {
    const k = Math.min(1, (now - t0) / DURATION)
    const e = 1 - Math.pow(1 - k, 3)
    const mix = (a: number, b: number) => a + (b - a) * e
    for (const id of Object.keys(to)) {
      const a = from[id]
      const b = to[id]
      pos[id] = { x: mix(a.x, b.x), y: mix(a.y, b.y), o: mix(a.o, b.o) }
    }
    box.x = mix(fromBox.x, toBox.x)
    box.y = mix(fromBox.y, toBox.y)
    box.w = mix(fromBox.w, toBox.w)
    box.h = mix(fromBox.h, toBox.h)
    if (k < 1) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

watch(layout, animate)

let observer: ResizeObserver | undefined
onMounted(() => {
  const measure = () => {
    if (!el.value) return
    size.w = Math.max(200, el.value.clientWidth)
    size.h = Math.max(140, el.value.clientHeight)
  }
  measure()
  animate()
  observer = new ResizeObserver(() => {
    measure()
    Object.assign(box, bounds(layout.value, targets(layout.value)))
  })
  if (el.value) observer.observe(el.value)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  observer?.disconnect()
})

const edges = computed(() =>
  layout.value.edges.flatMap((e) => {
    const a = pos[e.from]
    const b = pos[e.to]
    if (!a || !b) return []
    const d =
      Math.abs(a.y - b.y) < 0.5
        ? `M${a.x},${a.y} L${b.x},${b.y}`
        : `M${a.x},${a.y} C${a.x + COL * 0.55},${a.y} ${b.x - COL * 0.55},${b.y} ${b.x},${b.y}`
    return [{ key: `${e.from}-${e.to}`, d, o: Math.min(a.o, b.o), merge: e.merge }]
  }),
)

const nodes = computed(() =>
  layout.value.nodes.flatMap((n) => {
    const p = pos[n.id]
    if (!p) return []
    const labels = (layout.value.labels[n.id] ?? []).map((l, i) => ({
      ...l,
      w: labelWidth(l),
      y: p.y + R + 6 + i * (LABEL_H + LABEL_GAP),
    }))
    return [{ ...n, ...p, labels }]
  }),
)
</script>

<template>
  <div ref="el" class="tree">
    <span v-if="title" class="tree-title">{{ title }}</span>
    <svg :viewBox="`${box.x} ${box.y} ${box.w} ${box.h}`" preserveAspectRatio="xMidYMid meet" role="img" :aria-label="`${title || 'Repository'} commit tree`">
      <g class="edges">
        <path v-for="e in edges" :key="e.key" :d="e.d" :class="{ merge: e.merge }" :opacity="e.o" />
      </g>
      <g v-for="n in nodes" :key="n.id" :opacity="n.o" class="commit">
        <title>{{ n.id }}: {{ n.message }}</title>
        <circle :cx="n.x" :cy="n.y" :r="R" :class="{ head: n.isHead }" />
        <text :x="n.x" :y="n.y" class="commit-id">{{ n.id }}</text>
        <g v-for="l in n.labels" :key="l.kind + l.text" :class="['ref', l.kind]">
          <rect :x="n.x - l.w / 2" :y="l.y" :width="l.w" :height="LABEL_H" rx="5" />
          <text :x="n.x" :y="l.y + LABEL_H / 2">{{ l.kind === 'current' ? l.text + '*' : l.text }}</text>
        </g>
      </g>
    </svg>
  </div>
</template>
