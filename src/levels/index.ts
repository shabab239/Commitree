import { execute, initialWorld, splitCommands } from '../engine/git.ts'
import type { World } from '../engine/types.ts'
import { bnLevels, bnSequences } from './bn.ts'
import type { LevelText } from './bn.ts'
import type { Level, Sequence } from './content.ts'

export * from './content.ts'
export { bnLevels, bnSequences }

export function localizeLevel(level: Level, lang: 'en' | 'bn'): Required<LevelText> {
  const bn = lang === 'bn' ? bnLevels[level.id] : undefined
  return {
    title: bn?.title ?? level.title,
    intro: bn?.intro ?? level.intro,
    task: bn?.task ?? level.task,
    hint: bn?.hint ?? level.hint,
  }
}

export function localizeSequence(seq: Sequence, lang: 'en' | 'bn') {
  return (lang === 'bn' && bnSequences[seq.id]) || { title: seq.title, blurb: seq.blurb }
}

/** Run a list of commands; throws on the first error so broken levels fail loudly. */
export function runScript(start: World, script: string): World {
  let world = start
  for (const line of splitCommands(script)) {
    const res = execute(world, line)
    if (res.error) throw new Error(`"${line}" failed: ${res.error}`)
    if (res.rebase) throw new Error(`"${line}" needs --pick in a script`)
    world = res.world
  }
  return world
}

export interface BuiltLevel {
  start: World
  goal: World
  best: number
}

const cache = new Map<string, BuiltLevel>()

export function buildLevel(level: Level): BuiltLevel {
  const hit = cache.get(level.id)
  if (hit) return hit
  const start = runScript(initialWorld(), level.setup)
  const goal = runScript(start, level.solution)
  const built = { start, goal, best: splitCommands(level.solution).length }
  cache.set(level.id, built)
  return built
}
