import { reactive, shallowRef } from 'vue'
import { matchesGoal } from './engine/compare.ts'
import { clone, execute, GIT_COMMANDS, initialWorld, splitCommands } from './engine/git.ts'
import type { RebaseRequest, World } from './engine/types.ts'
import { allLevels, buildLevel, levelNumber, sequences } from './levels/index.ts'
import type { Level } from './levels/index.ts'

export type EntryKind = 'cmd' | 'out' | 'err' | 'ok' | 'info'
export interface Entry {
  id: number
  kind: EntryKind
  text: string
}
export type Dialog = 'tour' | 'intro' | 'levels' | 'done' | 'goal' | null
export type Theme = 'dark' | 'light'

const PROGRESS_KEY = 'commitree:progress'
const LEVEL_KEY = 'commitree:level'
const THEME_KEY = 'commitree:theme'
const TOUR_KEY = 'commitree:toured'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function initialTheme(): Theme {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'dark' || saved === 'light') return saved
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

export const world = shallowRef<World>(initialWorld())
export const goal = shallowRef<World | null>(null)
let history: World[] = []
let entryId = 0

export const state = reactive({
  level: null as Level | null,
  log: [] as Entry[],
  commands: 0,
  solved: false,
  dialog: null as Dialog,
  rebase: null as RebaseRequest | null,
  /** Level id -> fewest commands used to solve it. */
  progress: readJson<Record<string, number>>(PROGRESS_KEY, {}),
  theme: initialTheme(),
  canUndo: false,
  /** Text in the command box; suggestion chips write here. */
  draft: '',
  /** Show the hint and its clickable commands. Always on in the first lessons. */
  hintOpen: false,
})

/** Commands quoted in the current level's hint, e.g. ['git commit']. */
export function hintCommands(): string[] {
  const hint = state.level?.hint ?? ''
  return hint
    .split('`')
    .filter((_, i) => i % 2 === 1)
    .flatMap((part) => part.split(';'))
    .map((c) => c.trim())
    .filter((c, i, all) => c.startsWith('git ') && all.indexOf(c) === i)
}

export function suggest(cmd: string) {
  state.draft = cmd
}

export function openTour() {
  state.dialog = 'tour'
}

export function finishTour() {
  localStorage.setItem(TOUR_KEY, '1')
  state.dialog = state.level ? 'intro' : null
}

export function applyTheme() {
  document.documentElement.dataset.theme = state.theme
}

export function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark'
  localStorage.setItem(THEME_KEY, state.theme)
  applyTheme()
}

function print(kind: EntryKind, ...lines: string[]) {
  for (const text of lines) state.log.push({ id: entryId++, kind, text })
  if (state.log.length > 400) state.log.splice(0, state.log.length - 400)
}

export function bestFor(level: Level) {
  return buildLevel(level).best
}

export function loadLevel(id: string) {
  const level = allLevels.find((l) => l.id === id)
  if (!level) return
  const built = buildLevel(level)
  state.level = level
  world.value = clone(built.start)
  goal.value = built.goal
  history = []
  state.canUndo = false
  state.commands = 0
  state.solved = false
  state.rebase = null
  state.log = []
  state.draft = ''
  state.hintOpen = sequences[0].levels.some((l) => l.id === id)
  print('info', `Level ${levelNumber(id)}: ${level.title}`, `Task: ${level.task}`, 'Type a git command in the box below and press Enter.')
  state.dialog = 'intro'
  localStorage.setItem(LEVEL_KEY, id)
}

export function startSandbox() {
  state.level = null
  world.value = initialWorld()
  goal.value = null
  history = []
  state.canUndo = false
  state.commands = 0
  state.solved = false
  state.rebase = null
  state.log = []
  print('info', 'Sandbox: no goal, just play. Try git clone to get a remote.', "Type 'levels' to go back to the lessons.")
  state.dialog = null
  localStorage.setItem(LEVEL_KEY, 'sandbox')
}

export function boot() {
  applyTheme()
  const saved = localStorage.getItem(LEVEL_KEY)
  if (saved === 'sandbox') return startSandbox()
  const level = allLevels.find((l) => l.id === saved) ?? allLevels[0]
  loadLevel(level.id)
  if (!localStorage.getItem(TOUR_KEY)) state.dialog = 'tour'
}

export function nextLevel() {
  if (!state.level) return loadLevel(allLevels[0].id)
  const i = allLevels.findIndex((l) => l.id === state.level!.id)
  const next = allLevels[i + 1]
  if (next) loadLevel(next.id)
  else startSandbox()
}

export function undo() {
  const prev = history.pop()
  if (!prev) return print('err', 'Nothing to undo.')
  world.value = prev
  state.commands = Math.max(0, state.commands - 1)
  state.canUndo = history.length > 0
  print('info', 'Undid the last command.')
}

export function resetLevel() {
  if (state.level) loadLevel(state.level.id)
  else startSandbox()
  state.dialog = null
}

function checkSolved() {
  const level = state.level
  if (!level || state.solved || !goal.value) return
  if (!matchesGoal(world.value, goal.value, { head: level.compareHead })) return
  state.solved = true
  const prev = state.progress[level.id]
  if (prev === undefined || state.commands < prev) {
    state.progress[level.id] = state.commands
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(state.progress))
  }
  print('ok', `Solved in ${state.commands} command${state.commands === 1 ? '' : 's'}.`)
  state.dialog = 'done'
}

const HELP = [
  'Git commands:',
  '  commit [-m msg] [--amend]     branch [-f|-d|-u] ...     checkout / switch',
  '  merge <ref>                   rebase [-i] <ref> [<br>]  cherry-pick <ref>...',
  '  reset <ref>   revert <ref>    tag <name> [<ref>]        describe   log   status',
  '  clone   fetch   pull [--rebase]   push [origin <src>[:<dst>]]   fakeTeamwork',
  'Refs: C3, main, o/main, HEAD, main^, HEAD~2, HEAD^2. Chain commands with ;',
  'App: tutorial, levels, level <n.n>, next, sandbox, lesson, goal, hint, solution, undo, reset, clear',
]

function meta(cmd: string, arg: string): boolean {
  switch (cmd) {
    case 'help':
    case '?':
      print('out', ...HELP)
      return true
    case 'levels':
      state.dialog = 'levels'
      return true
    case 'level': {
      const found = allLevels.find((l) => l.id === arg || levelNumber(l.id) === arg)
      if (!found) print('err', `No level '${arg}'. Type 'levels' to see them all.`)
      else loadLevel(found.id)
      return true
    }
    case 'next':
      nextLevel()
      return true
    case 'sandbox':
      startSandbox()
      return true
    case 'lesson':
    case 'objective':
      if (state.level) state.dialog = 'intro'
      else print('info', 'Sandbox has no lesson.')
      return true
    case 'goal':
      if (goal.value) state.dialog = 'goal'
      else print('info', 'Sandbox has no goal.')
      return true
    case 'hint':
      if (state.level) state.hintOpen = true
      print('info', state.level ? state.level.hint.replace(/`/g, '') : 'Sandbox has no hint.')
      return true
    case 'tutorial':
    case 'tour':
      openTour()
      return true
    case 'solution':
      print('info', state.level ? state.level.solution : 'Sandbox has no solution.')
      return true
    case 'undo':
      undo()
      return true
    case 'reset':
      resetLevel()
      return true
    case 'clear':
      state.log = []
      return true
  }
  return false
}

/** Returns false when a ; chain should stop (an error, or the rebase dialog opened). */
function runOne(line: string): boolean {
  const [first, ...rest] = line.split(/\s+/)
  if (first !== 'git') {
    if (meta(first.toLowerCase(), rest.join(' '))) return true
    if (GIT_COMMANDS.includes(first)) {
      print('err', `Did you mean 'git ${line}'?`)
      return false
    }
  }
  const res = execute(world.value, line)
  if (res.error) {
    print('err', ...res.error.split('\n'))
    return false
  }
  if (res.output.length) print('out', ...res.output)
  if (res.rebase) {
    state.rebase = res.rebase
    return false
  }
  if (res.changed) {
    history.push(world.value)
    state.canUndo = true
    world.value = res.world
    state.commands++
    checkSolved()
  }
  return true
}

/** Run what the user typed. Stops at the first failing command in a ; chain. */
export function run(input: string) {
  const parts = splitCommands(input)
  if (!parts.length) return
  for (const line of parts) {
    print('cmd', line)
    if (!runOne(line)) break
  }
}

/** Finish an interactive rebase. `picks` is the commit order to keep; null cancels. */
export function finishRebase(picks: string[] | null) {
  const req = state.rebase
  state.rebase = null
  if (!req) return
  if (!picks) return print('info', 'Rebase cancelled.')
  run(`git rebase -i ${req.upstream} --pick ${picks.length ? picks.join(',') : 'none'}`)
}
