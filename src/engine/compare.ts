import { baseId } from './git.ts'
import type { Repo, World } from './types.ts'

/**
 * Two trees match when every branch and tag of the goal points at a commit with the same
 * history shape. Ids are compared without their copy marks, so C2' and C2'' count as the same
 * piece of work (what matters is which work sits where, not how many times it was copied). Amended work counts as different work.
 */
function lineage(repo: Repo, id: string, memo: Map<string, string>): string {
  const hit = memo.get(id)
  if (hit !== undefined) return hit
  const c = repo.commits[id]
  const self = baseId(id) + '+'.repeat(c.amends ?? 0)
  const sig = c.parents.length ? `${self}(${c.parents.map((p) => lineage(repo, p, memo)).join(',')})` : self
  memo.set(id, sig)
  return sig
}

function sameRefs(actual: Repo, goal: Repo): boolean {
  const ma = new Map<string, string>()
  const mg = new Map<string, string>()
  for (const kind of ['branches', 'tags'] as const) {
    for (const [name, id] of Object.entries(goal[kind])) {
      const mine = actual[kind][name]
      if (mine === undefined) return false
      if (lineage(actual, mine, ma) !== lineage(goal, id, mg)) return false
    }
  }
  return true
}

function headSig(repo: Repo): string {
  if (repo.head.kind === 'branch') return `branch:${repo.head.name}`
  return `detached:${lineage(repo, repo.head.id, new Map())}`
}

export interface CompareOptions {
  head?: boolean
}

export function matchesGoal(actual: World, goal: World, opts: CompareOptions = {}): boolean {
  if (!sameRefs(actual.local, goal.local)) return false
  if (goal.origin && (!actual.origin || !sameRefs(actual.origin, goal.origin))) return false
  if (opts.head && headSig(actual.local) !== headSig(goal.local)) return false
  return true
}
