// Build-time check: every level's setup and solution must run, the start must not already
// match the goal, and the solution must reach it. Runs with Node's built-in TypeScript support.
import { matchesGoal } from '../src/engine/compare.ts'
import { allLevels, bnLevels, bnSequences, buildLevel, sequences } from '../src/levels/index.ts'

let failed = 0
const ids = new Set<string>()
for (const level of allLevels) {
  try {
    if (ids.has(level.id)) throw new Error('duplicate level id')
    ids.add(level.id)
    const { start, goal, best } = buildLevel(level)
    const opts = { head: level.compareHead }
    if (matchesGoal(start, goal, opts)) throw new Error('already solved at the start')
    if (!matchesGoal(goal, goal, opts)) throw new Error('goal does not match itself')
    const bn = bnLevels[level.id]
    if (!bn || !bn.title || !bn.task || !bn.intro.length) throw new Error('missing Bangla text')
    console.log(`ok   ${level.id.padEnd(12)} best ${best}`)
  } catch (e) {
    failed++
    console.error(`FAIL ${level.id.padEnd(12)} ${(e as Error).message}`)
  }
}
for (const s of sequences) {
  if (!bnSequences[s.id]) {
    failed++
    console.error(`FAIL sequence ${s.id}: missing Bangla text`)
  }
}
for (const id of Object.keys(bnLevels)) {
  if (!ids.has(id)) {
    failed++
    console.error(`FAIL Bangla text for unknown level '${id}'`)
  }
}
console.log(`${allLevels.length}/${allLevels.length} levels checked, ${failed} problem(s)`)
if (failed) process.exit(1)
