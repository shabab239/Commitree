import { ancestors, headId, isRemoteRef } from './git.ts'
import type { Repo } from './types.ts'

export type LabelKind = 'current' | 'branch' | 'remote' | 'tag' | 'head'

export interface NodeLayout {
  id: string
  /** Generation (distance from the root): grows to the right. */
  col: number
  /** Lane: grows downwards. */
  row: number
  faded: boolean
  isHead: boolean
  message: string
  parent: string | null
}

export interface EdgeLayout {
  from: string
  to: string
  merge: boolean
}

export interface RefLabel {
  text: string
  kind: LabelKind
}

export interface TreeLayout {
  nodes: NodeLayout[]
  edges: EdgeLayout[]
  labels: Record<string, RefLabel[]>
}

const ORDER: Record<LabelKind, number> = { head: 0, current: 1, branch: 2, remote: 3, tag: 4 }

/**
 * Lay the commit graph out left to right. Each commit sits one column after its furthest
 * parent; lanes follow the first-parent tree, so the oldest child of a commit stays on its
 * parent's lane and newer siblings open lanes below it.
 */
export interface LayoutOptions {
  /** Remote repository: no HEAD highlight, every branch drawn the same. */
  remote?: boolean
  /** Leave out commits no ref can reach (the faded leftovers of rebases and resets). */
  hideOrphans?: boolean
}

export function layoutRepo(repo: Repo, opts: LayoutOptions = {}): TreeLayout {
  const reachable = new Set<string>()
  const tips = [...Object.values(repo.branches), ...Object.values(repo.tags), headId(repo)]
  for (const tip of tips) for (const id of ancestors(repo, tip)) reachable.add(id)

  const commits = Object.values(repo.commits)
    .filter((c) => !opts.hideOrphans || reachable.has(c.id))
    .sort((a, b) => a.seq - b.seq)
  const shown = new Set(commits.map((c) => c.id))
  const children: Record<string, string[]> = {}
  const roots: string[] = []
  const col: Record<string, number> = {}
  for (const c of commits) {
    const first = c.parents.find((p) => shown.has(p))
    if (first) (children[first] ??= []).push(c.id)
    else roots.push(c.id)
    col[c.id] = Math.max(-1, ...c.parents.filter((p) => col[p] !== undefined).map((p) => col[p])) + 1
  }
  // Live commits claim the upper lanes; leftovers go below them.
  const live = (id: string) => (reachable.has(id) ? 0 : 1)
  for (const list of Object.values(children)) list.sort((a, b) => live(a) - live(b) || repo.commits[a].seq - repo.commits[b].seq)

  const width: Record<string, number> = {}
  const measure = (id: string): number => {
    const kids = children[id] ?? []
    return (width[id] = Math.max(1, kids.reduce((sum, k) => sum + measure(k), 0)))
  }
  const row: Record<string, number> = {}
  const place = (id: string, lane: number) => {
    row[id] = lane
    let next = lane
    for (const k of children[id] ?? []) {
      place(k, next)
      next += width[k]
    }
  }
  let lane = 0
  for (const r of roots) {
    measure(r)
    place(r, lane)
    lane += width[r]
  }

  const head = opts.remote ? null : headId(repo)
  const nodes: NodeLayout[] = commits.map((c) => ({
    id: c.id,
    col: col[c.id],
    row: row[c.id],
    faded: !reachable.has(c.id),
    isHead: c.id === head,
    message: c.message,
    parent: c.parents.find((p) => shown.has(p)) ?? null,
  }))
  const edges: EdgeLayout[] = []
  for (const c of commits) {
    c.parents.forEach((p, i) => {
      if (shown.has(p)) edges.push({ from: p, to: c.id, merge: i > 0 })
    })
  }

  const labels: Record<string, RefLabel[]> = {}
  const add = (id: string, l: RefLabel) => (labels[id] ??= []).push(l)
  for (const [name, id] of Object.entries(repo.branches)) {
    const current = !opts.remote && repo.head.kind === 'branch' && repo.head.name === name
    add(id, { text: name, kind: isRemoteRef(name) ? 'remote' : current ? 'current' : 'branch' })
  }
  for (const [name, id] of Object.entries(repo.tags)) add(id, { text: name, kind: 'tag' })
  if (!opts.remote && repo.head.kind === 'detached') add(repo.head.id, { text: 'HEAD', kind: 'head' })
  for (const list of Object.values(labels)) list.sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.text.localeCompare(b.text))

  return { nodes, edges, labels }
}
