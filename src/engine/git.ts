import type { Repo, RebaseRequest, RunResult, World } from './types.ts'

export class GitError extends Error {}

function fail(message: string): never {
  throw new GitError(message)
}

export const REMOTE = 'o/'
export const isRemoteRef = (name: string) => name.startsWith(REMOTE)

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

export function emptyRepo(): Repo {
  return { commits: {}, branches: {}, tags: {}, head: { kind: 'branch', name: 'main' }, upstream: {} }
}

/** A fresh repository: C0 <- C1 on main. */
export function initialWorld(): World {
  const local = emptyRepo()
  local.commits.C0 = { id: 'C0', parents: [], seq: 0, message: 'Initial commit' }
  local.commits.C1 = { id: 'C1', parents: ['C0'], seq: 1, message: 'Add readme' }
  local.branches.main = 'C1'
  return { local, origin: null, counter: 2, seq: 2 }
}

// ---------------------------------------------------------------- graph helpers

export function headId(repo: Repo): string {
  return repo.head.kind === 'branch' ? repo.branches[repo.head.name] : repo.head.id
}

export const baseId = (id: string) => id.replace(/'+$/, '')

function findCommit(repo: Repo, name: string): string | undefined {
  if (repo.commits[name]) return name
  const upper = name.replace(/^c/, 'C')
  if (repo.commits[upper]) return upper
  return undefined
}

/** Resolve names like main, o/main, v1, C3', HEAD~2, main^2~1 to a commit id. */
export function resolve(repo: Repo, ref: string): string {
  const m = /^([^~^]+)((?:[~^]\d*)*)$/.exec(ref)
  if (!m) fail(`fatal: bad revision '${ref}'`)
  const name = m[1]
  let id: string | undefined
  if (name === 'HEAD' || name === '@') id = headId(repo)
  else if (repo.branches[name] !== undefined) id = repo.branches[name]
  else if (repo.tags[name] !== undefined) id = repo.tags[name]
  else id = findCommit(repo, name)
  if (!id) fail(`fatal: '${name}' is not a branch, tag or commit`)
  let cur: string = id
  const step = /([~^])(\d*)/g
  let s: RegExpExecArray | null
  while ((s = step.exec(m[2]))) {
    const n = s[2] === '' ? 1 : Number(s[2])
    if (s[1] === '^') {
      if (n === 0) continue
      const p: string | undefined = repo.commits[cur].parents[n - 1]
      if (!p) fail(`fatal: ${cur} has no parent number ${n}`)
      cur = p
    } else {
      for (let i = 0; i < n; i++) {
        const p: string | undefined = repo.commits[cur].parents[0]
        if (!p) fail(`fatal: '${ref}' goes past the first commit`)
        cur = p
      }
    }
  }
  return cur
}

export function ancestors(repo: Repo, id: string): Set<string> {
  const seen = new Set<string>()
  const stack = [id]
  while (stack.length) {
    const c = stack.pop()!
    if (seen.has(c)) continue
    seen.add(c)
    const commit = repo.commits[c]
    if (commit) stack.push(...commit.parents)
  }
  return seen
}

/** True when a is b or an ancestor of b. */
export const isAncestor = (repo: Repo, a: string, b: string) => ancestors(repo, b).has(a)

/** Commits reachable from `to` but not from `from`, oldest first, merge commits left out. */
function between(repo: Repo, from: string, to: string): string[] {
  const exclude = ancestors(repo, from)
  const seen = new Set<string>()
  const out: string[] = []
  const visit = (id: string) => {
    if (seen.has(id) || exclude.has(id)) return
    seen.add(id)
    const c = repo.commits[id]
    for (const p of c.parents) visit(p)
    if (c.parents.length <= 1) out.push(id)
  }
  visit(to)
  return out
}

/** Copy every commit reachable from tip that `to` does not have yet. */
function transfer(from: Repo, to: Repo, tip: string) {
  for (const id of ancestors(from, tip)) {
    if (!to.commits[id]) to.commits[id] = clone(from.commits[id])
  }
}

function setHeadTarget(repo: Repo, id: string) {
  if (repo.head.kind === 'branch') repo.branches[repo.head.name] = id
  else repo.head = { kind: 'detached', id }
}

const where = (repo: Repo) => (repo.head.kind === 'branch' ? repo.head.name : 'detached HEAD')

function newId(w: World) {
  return `C${w.counter++}`
}

/** C3 -> C3', C3' -> C3'', skipping ids that already exist anywhere. */
function copyId(w: World, id: string) {
  const base = baseId(id)
  let n = id.length - base.length + 1
  for (;;) {
    const candidate = base + "'".repeat(n)
    if (!w.local.commits[candidate] && !w.origin?.commits[candidate]) return candidate
    n++
  }
}

function addCommit(w: World, repo: Repo, id: string, parents: string[], message: string, amends = 0) {
  repo.commits[id] = { id, parents, seq: w.seq++, message }
  if (amends) repo.commits[id].amends = amends
}

function checkName(name: string) {
  if (
    !/^[A-Za-z0-9][A-Za-z0-9._\-/]*$/.test(name) ||
    /^C\d+'*$/i.test(name) ||
    name === 'HEAD' ||
    isRemoteRef(name) ||
    name.endsWith('/')
  ) {
    fail(`fatal: '${name}' is not a valid name here`)
  }
}

// ---------------------------------------------------------------- argument parsing

export function tokenize(line: string): string[] {
  const out: string[] = []
  const re = /"([^"]*)"|(?<=^|\s)'([^']*)'(?=\s|$)|(\S+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3])
  return out
}

type Spec = Record<string, 'bool' | 'value'>
interface Parsed {
  flags: Record<string, string | true>
  rest: string[]
}

function parse(args: string[], spec: Spec): Parsed {
  const flags: Record<string, string | true> = {}
  const rest: string[] = []
  for (let i = 0; i < args.length; i++) {
    let a = args[i]
    if (a.startsWith('-') && a.length > 1 && !/^-\d/.test(a)) {
      let value: string | undefined
      const eq = a.indexOf('=')
      if (a.startsWith('--') && eq > 0) {
        value = a.slice(eq + 1)
        a = a.slice(0, eq)
      }
      const kind = spec[a]
      if (!kind) fail(`error: unknown option '${a}'`)
      if (kind === 'value') {
        if (value === undefined) {
          value = args[++i]
          if (value === undefined) fail(`error: option '${a}' needs a value`)
        }
        flags[a] = value
      } else flags[a] = true
    } else rest.push(a)
  }
  return { flags, rest }
}

function maxArgs(rest: string[], n: number, usage: string) {
  if (rest.length > n) fail(`usage: ${usage}`)
}

// ---------------------------------------------------------------- commands

type Out = string[]
type Command = (w: World, args: string[], out: Out) => RebaseRequest | void

function checkout(w: World, target: string, out: Out, detachOnly = false) {
  const r = w.local
  if (!detachOnly && !isRemoteRef(target) && r.branches[target] !== undefined) {
    r.head = { kind: 'branch', name: target }
    out.push(`Switched to branch '${target}'`)
    return
  }
  if (!detachOnly && w.origin && r.branches[REMOTE + target] !== undefined && !findCommit(r, target)) {
    checkName(target)
    r.branches[target] = r.branches[REMOTE + target]
    r.upstream[target] = REMOTE + target
    r.head = { kind: 'branch', name: target }
    out.push(`Branch '${target}' set up to track '${REMOTE + target}'.`, `Switched to a new branch '${target}'`)
    return
  }
  const id = resolve(r, target)
  r.head = { kind: 'detached', id }
  out.push(`HEAD is now at ${id} (detached)`)
}

function createBranch(w: World, name: string, start: string, force: boolean) {
  const r = w.local
  checkName(name)
  if (r.branches[name] !== undefined && !force) fail(`fatal: a branch named '${name}' already exists`)
  r.branches[name] = resolve(r, start)
  if (isRemoteRef(start) && r.branches[start] !== undefined) r.upstream[name] = start
}

const commit: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '-m': 'value', '--message': 'value', '--amend': 'bool', '-a': 'bool', '-am': 'value' })
  maxArgs(rest, 0, 'git commit [-m "message"] [--amend]')
  const r = w.local
  const head = headId(r)
  const msg = (flags['-m'] ?? flags['--message'] ?? flags['-am']) as string | undefined
  let id: string
  if (flags['--amend']) {
    const old = r.commits[head]
    id = copyId(w, head)
    addCommit(w, r, id, [...old.parents], msg ?? old.message, (old.amends ?? 0) + 1)
  } else {
    id = newId(w)
    addCommit(w, r, id, [head], msg ?? `Work in ${id}`)
  }
  setHeadTarget(r, id)
  out.push(`[${where(r)} ${id}] ${r.commits[id].message}`)
}

const branch: Command = (w, args, out) => {
  const { flags, rest } = parse(args, {
    '-d': 'bool', '-D': 'bool', '--delete': 'bool', '-f': 'bool', '--force': 'bool',
    '-a': 'bool', '--all': 'bool', '-u': 'value', '--set-upstream-to': 'value',
  })
  const r = w.local
  if (flags['-d'] || flags['-D'] || flags['--delete']) {
    if (!rest.length) fail('fatal: branch name required')
    for (const name of rest) {
      if (isRemoteRef(name) || r.branches[name] === undefined) fail(`error: branch '${name}' not found`)
      if (r.head.kind === 'branch' && r.head.name === name) fail(`error: cannot delete branch '${name}': HEAD is on it`)
      delete r.branches[name]
      delete r.upstream[name]
      out.push(`Deleted branch ${name}.`)
    }
    return
  }
  const up = (flags['-u'] ?? flags['--set-upstream-to']) as string | undefined
  if (up !== undefined) {
    maxArgs(rest, 1, 'git branch -u o/<branch> [<branch>]')
    if (!isRemoteRef(up) || r.branches[up] === undefined) fail(`error: '${up}' is not a remote-tracking branch`)
    const name = rest[0] ?? (r.head.kind === 'branch' ? r.head.name : fail('fatal: HEAD is detached, name a branch'))
    if (r.branches[name] === undefined || isRemoteRef(name)) fail(`error: branch '${name}' not found`)
    r.upstream[name] = up
    out.push(`branch '${name}' set up to track '${up}'.`)
    return
  }
  if (flags['-f'] || flags['--force']) {
    maxArgs(rest, 2, 'git branch -f <branch> [<target>]')
    const name = rest[0] ?? fail('usage: git branch -f <branch> [<target>]')
    if (r.head.kind === 'branch' && r.head.name === name) fail(`fatal: cannot force update the branch '${name}' while HEAD is on it`)
    createBranch(w, name, rest[1] ?? 'HEAD', true)
    out.push(`Moved ${name} to ${r.branches[name]}`)
    return
  }
  if (!rest.length) {
    const all = !!(flags['-a'] || flags['--all'])
    for (const name of Object.keys(r.branches).sort()) {
      if (isRemoteRef(name) && !all) continue
      const cur = r.head.kind === 'branch' && r.head.name === name
      out.push(`${cur ? '*' : ' '} ${name}  ${r.branches[name]}`)
    }
    return
  }
  maxArgs(rest, 2, 'git branch <name> [<start>]')
  createBranch(w, rest[0], rest[1] ?? 'HEAD', false)
  out.push(`Created ${rest[0]} at ${r.branches[rest[0]]}`)
}

const checkoutCmd: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '-b': 'value', '-B': 'value', '--detach': 'bool' })
  const name = (flags['-b'] ?? flags['-B']) as string | undefined
  if (name !== undefined) {
    maxArgs(rest, 1, 'git checkout -b <name> [<start>]')
    createBranch(w, name, rest[0] ?? 'HEAD', !!flags['-B'])
    w.local.head = { kind: 'branch', name }
    out.push(`Switched to a new branch '${name}'`)
    return
  }
  maxArgs(rest, 1, 'git checkout <branch | commit>')
  checkout(w, rest[0] ?? fail('usage: git checkout <branch | commit>'), out, !!flags['--detach'])
}

const switchCmd: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '-c': 'value', '-C': 'value', '--detach': 'bool', '-d': 'bool' })
  const name = (flags['-c'] ?? flags['-C']) as string | undefined
  if (name !== undefined) {
    maxArgs(rest, 1, 'git switch -c <name> [<start>]')
    createBranch(w, name, rest[0] ?? 'HEAD', !!flags['-C'])
    w.local.head = { kind: 'branch', name }
    out.push(`Switched to a new branch '${name}'`)
    return
  }
  maxArgs(rest, 1, 'git switch <branch>')
  const target = rest[0] ?? fail('usage: git switch <branch>')
  const detach = !!(flags['--detach'] || flags['-d'])
  const r = w.local
  const isBranch = !isRemoteRef(target) && r.branches[target] !== undefined
  const tracks = !!w.origin && r.branches[REMOTE + target] !== undefined
  if (!detach && !isBranch && !tracks) fail(`fatal: a branch is expected, got '${target}'. Use 'git switch --detach ${target}' to look at a commit.`)
  checkout(w, target, out, detach)
}

const merge: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '--no-ff': 'bool' })
  maxArgs(rest, 1, 'git merge <branch>')
  const ref = rest[0] ?? fail('usage: git merge <branch>')
  const r = w.local
  const target = resolve(r, ref)
  const head = headId(r)
  if (isAncestor(r, target, head)) {
    out.push('Already up to date.')
    return
  }
  if (isAncestor(r, head, target) && !flags['--no-ff']) {
    setHeadTarget(r, target)
    out.push(`Fast-forward: ${where(r)} -> ${target}`)
    return
  }
  const id = newId(w)
  addCommit(w, r, id, [head, target], `Merge ${ref} into ${where(r)}`)
  setHeadTarget(r, id)
  out.push(`Merge made: ${id} joins ${head} and ${target}`)
}

function replay(w: World, onto: string, list: string[], out: Out) {
  const r = w.local
  let base = onto
  for (const id of list) {
    const c = r.commits[id]
    if (c.parents.length === 1 && c.parents[0] === base) {
      base = id
      continue
    }
    const nid = copyId(w, id)
    addCommit(w, r, nid, [base], c.message, c.amends)
    base = nid
  }
  setHeadTarget(r, base)
  out.push(`Successfully rebased ${where(r)} onto ${onto}.`)
}

const rebase: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '-i': 'bool', '--interactive': 'bool', '--pick': 'value' })
  maxArgs(rest, 2, 'git rebase [-i] <upstream> [<branch>]')
  const r = w.local
  if (rest[1] !== undefined) checkout(w, rest[1], out)
  let up = rest[0]
  if (up === undefined) {
    const tracked = r.head.kind === 'branch' ? r.upstream[r.head.name] : undefined
    up = tracked ?? fail('fatal: no upstream set. Use: git rebase <upstream>')
  }
  const head = headId(r)
  const upId = resolve(r, up)
  const interactive = !!(flags['-i'] || flags['--interactive'])
  if (!interactive) {
    if (isAncestor(r, head, upId)) {
      if (head === upId) out.push('Current branch is up to date.')
      else {
        setHeadTarget(r, upId)
        out.push(`Fast-forwarded ${where(r)} to ${up}.`)
      }
      return
    }
    if (isAncestor(r, upId, head)) {
      out.push(`Current branch ${where(r)} is up to date.`)
      return
    }
  }
  let list = between(r, upId, head)
  if (!interactive) {
    const already = new Set([...ancestors(r, upId)].map(baseId))
    list = list.filter((id) => !already.has(baseId(id)))
  } else {
    const pick = flags['--pick']
    if (pick === undefined) {
      if (!list.length) fail('error: nothing to rebase')
      return { upstream: upId, commits: list.map((id) => ({ id, message: r.commits[id].message })) }
    }
    const picks = pick === 'none' ? [] : String(pick).split(',').map((s) => s.trim()).filter(Boolean)
    list = picks.map((p) => {
      const id = findCommit(r, p)
      if (!id || !list.includes(id)) fail(`error: ${p} is not one of the commits being rebased`)
      return id
    })
    if (new Set(list).size !== list.length) fail('error: a commit can only be picked once')
  }
  replay(w, upId, list, out)
}

const cherryPick: Command = (w, args, out) => {
  const { rest } = parse(args, {})
  if (!rest.length) fail('usage: git cherry-pick <commit>...')
  const r = w.local
  for (const ref of rest) {
    const id = resolve(r, ref)
    const c = r.commits[id]
    if (c.parents.length > 1) fail(`error: ${id} is a merge commit and can't be picked here`)
    const head = headId(r)
    if (isAncestor(r, id, head)) fail(`error: ${id} is already in the history of HEAD`)
    const nid = copyId(w, id)
    addCommit(w, r, nid, [head], c.message, c.amends)
    setHeadTarget(r, nid)
    out.push(`[${where(r)} ${nid}] ${c.message}`)
  }
}

const reset: Command = (w, args, out) => {
  const { rest } = parse(args, { '--hard': 'bool', '--soft': 'bool', '--mixed': 'bool' })
  maxArgs(rest, 1, 'git reset [--hard] <commit>')
  const r = w.local
  const id = resolve(r, rest[0] ?? 'HEAD')
  setHeadTarget(r, id)
  out.push(`HEAD is now at ${id}`)
}

const revert: Command = (w, args, out) => {
  const { rest } = parse(args, {})
  if (!rest.length) fail('usage: git revert <commit>...')
  const r = w.local
  for (const ref of rest) {
    const id = resolve(r, ref)
    const nid = copyId(w, id)
    addCommit(w, r, nid, [headId(r)], `Revert "${r.commits[id].message}"`)
    setHeadTarget(r, nid)
    out.push(`[${where(r)} ${nid}] Revert ${id}`)
  }
}

const tag: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '-d': 'bool', '--delete': 'bool' })
  const r = w.local
  if (flags['-d'] || flags['--delete']) {
    for (const name of rest) {
      if (r.tags[name] === undefined) fail(`error: tag '${name}' not found`)
      delete r.tags[name]
      out.push(`Deleted tag '${name}'`)
    }
    return
  }
  if (!rest.length) {
    for (const name of Object.keys(r.tags).sort()) out.push(`${name}  ${r.tags[name]}`)
    if (!Object.keys(r.tags).length) out.push('(no tags yet)')
    return
  }
  maxArgs(rest, 2, 'git tag <name> [<commit>]')
  checkName(rest[0])
  if (r.tags[rest[0]] !== undefined) fail(`fatal: tag '${rest[0]}' already exists`)
  if (r.branches[rest[0]] !== undefined) fail(`fatal: '${rest[0]}' is already a branch name`)
  r.tags[rest[0]] = resolve(r, rest[1] ?? 'HEAD')
  out.push(`Tagged ${r.tags[rest[0]]} as ${rest[0]}`)
}

const describe: Command = (w, args, out) => {
  const { rest } = parse(args, {})
  maxArgs(rest, 1, 'git describe [<commit>]')
  const r = w.local
  const start = resolve(r, rest[0] ?? 'HEAD')
  const byCommit: Record<string, string[]> = {}
  for (const [name, id] of Object.entries(r.tags)) (byCommit[id] ??= []).push(name)
  const seen = new Set<string>([start])
  let level = [start]
  for (let dist = 0; level.length; dist++) {
    const found = level.flatMap((id) => byCommit[id] ?? []).sort()
    if (found.length) {
      out.push(dist === 0 ? found[0] : `${found[0]}_${dist}_g${start}`)
      return
    }
    const next: string[] = []
    for (const id of level) for (const p of r.commits[id].parents) if (!seen.has(p)) seen.add(p), next.push(p)
    level = next
  }
  fail('fatal: no tags can describe this commit')
}

const log: Command = (w, args, out) => {
  const { rest } = parse(args, { '--oneline': 'bool' })
  maxArgs(rest, 1, 'git log [<commit>]')
  const r = w.local
  const ids = [...ancestors(r, resolve(r, rest[0] ?? 'HEAD'))].sort((a, b) => r.commits[b].seq - r.commits[a].seq)
  const decor: Record<string, string[]> = {}
  for (const [n, id] of Object.entries(r.branches)) (decor[id] ??= []).push(n)
  for (const [n, id] of Object.entries(r.tags)) (decor[id] ??= []).push(`tag: ${n}`)
  for (const id of ids.slice(0, 20)) {
    const d = decor[id] ? ` (${decor[id].join(', ')})` : ''
    out.push(`${id.padEnd(5)} ${r.commits[id].message}${d}`)
  }
  if (ids.length > 20) out.push(`... ${ids.length - 20} older commits`)
}

const status: Command = (w, args, out) => {
  parse(args, { '-s': 'bool', '--short': 'bool' })
  const r = w.local
  if (r.head.kind === 'detached') out.push(`HEAD detached at ${r.head.id}`)
  else {
    const name = r.head.name
    out.push(`On branch ${name}`)
    const up = r.upstream[name]
    if (up && r.branches[up] !== undefined) {
      const mine = between(r, r.branches[up], r.branches[name]).length
      const theirs = between(r, r.branches[name], r.branches[up]).length
      if (!mine && !theirs) out.push(`Your branch is up to date with '${up}'.`)
      else out.push(`Compared with '${up}': ${mine} ahead, ${theirs} behind.`)
    }
  }
  out.push('nothing to commit, working tree clean')
}

// ---------------------------------------------------------------- remote

function needOrigin(w: World) {
  return w.origin ?? fail("fatal: 'origin' does not exist yet. Run `git clone` first.")
}

function remoteSpec(rest: string[], usage: string): string | undefined {
  maxArgs(rest, 2, usage)
  if (rest[0] !== undefined && rest[0] !== 'origin') fail(`fatal: '${rest[0]}' is not a known remote. The only remote here is 'origin'.`)
  return rest[1]
}

function splitSpec(spec: string): [string, string | undefined] {
  const i = spec.indexOf(':')
  return i < 0 ? [spec, undefined] : [spec.slice(0, i), spec.slice(i + 1)]
}

const cloneCmd: Command = (w, args, out) => {
  const { rest } = parse(args, {})
  maxArgs(rest, 1, 'git clone')
  if (w.origin) fail('fatal: already cloned, origin exists')
  const r = w.local
  const o = clone(r)
  o.commits = {}
  o.upstream = {}
  o.branches = {}
  for (const [name, id] of Object.entries(r.branches)) {
    if (isRemoteRef(name)) continue
    o.branches[name] = id
    transfer(r, o, id)
  }
  for (const id of Object.values(r.tags)) transfer(r, o, id)
  if (o.head.kind === 'detached') o.head = { kind: 'branch', name: Object.keys(o.branches)[0] ?? 'main' }
  for (const [name, id] of Object.entries(o.branches)) r.branches[REMOTE + name] = id
  if (r.head.kind === 'branch') r.upstream[r.head.name] = REMOTE + r.head.name
  w.origin = o
  out.push("Cloned into 'origin'. Remote branches show up locally as o/<name>.")
}

function fetchInto(w: World, spec: string | undefined, out: Out): string | undefined {
  const o = needOrigin(w)
  const r = w.local
  if (spec === undefined) {
    let moved = 0
    for (const [name, id] of Object.entries(o.branches)) {
      transfer(o, r, id)
      if (r.branches[REMOTE + name] !== id) {
        out.push(` * ${r.branches[REMOTE + name] ?? '(new)'} -> ${id}  ${REMOTE + name}`)
        r.branches[REMOTE + name] = id
        moved++
      }
    }
    if (!moved) out.push('Already up to date.')
    return undefined
  }
  const [src, dst] = splitSpec(spec)
  if (!src) fail('error: fetching into a new branch with an empty source is not supported here')
  const id = resolve(o, src)
  transfer(o, r, id)
  if (dst === undefined) {
    if (o.branches[src] === undefined) fail(`fatal: origin has no branch '${src}'`)
    r.branches[REMOTE + src] = id
    out.push(` * ${id}  ${REMOTE + src}`)
    return REMOTE + src
  }
  checkName(dst)
  if (r.head.kind === 'branch' && r.head.name === dst) fail(`fatal: refusing to fetch into '${dst}' while HEAD is on it`)
  const old = r.branches[dst]
  if (old !== undefined && !isAncestor(r, old, id)) fail(`! [rejected] ${src} -> ${dst} (non-fast-forward)`)
  r.branches[dst] = id
  out.push(` * ${old ?? '(new)'} -> ${id}  ${dst}`)
  return dst
}

const fetch: Command = (w, args, out) => {
  const { rest } = parse(args, {})
  fetchInto(w, remoteSpec(rest, 'git fetch [origin [<src>[:<dst>]]]'), out)
}

const pull: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '--rebase': 'bool', '-r': 'bool' })
  const spec = remoteSpec(rest, 'git pull [--rebase] [origin [<src>[:<dst>]]]')
  const r = w.local
  let into: string
  if (spec === undefined) {
    if (r.head.kind !== 'branch') fail('fatal: HEAD is detached; name what to pull')
    const up = r.upstream[r.head.name] ?? fail(`fatal: '${r.head.name}' tracks nothing. Use: git pull origin <branch>`)
    fetchInto(w, undefined, out)
    into = up
  } else {
    into = fetchInto(w, spec, out) ?? fail('fatal: nothing to merge')
  }
  if (flags['--rebase'] || flags['-r']) return rebase(w, [into], out)
  return merge(w, [into], out)
}

const push: Command = (w, args, out) => {
  const { flags, rest } = parse(args, { '-u': 'bool', '--set-upstream': 'bool' })
  const spec = remoteSpec(rest, 'git push [origin [<src>[:<dst>]]]')
  const o = needOrigin(w)
  const r = w.local
  let src: string
  let dst: string
  if (spec === undefined) {
    if (r.head.kind !== 'branch') fail('fatal: HEAD is detached; name what to push')
    src = r.head.name
    const up = r.upstream[src] ?? fail(`fatal: '${src}' has no upstream. Use: git push origin ${src}`)
    dst = up.slice(REMOTE.length)
  } else {
    const [s, d] = splitSpec(spec)
    if (!s) {
      const del = d ?? fail('usage: git push origin :<branch>')
      if (o.branches[del] === undefined) fail(`error: origin has no branch '${del}'`)
      delete o.branches[del]
      delete r.branches[REMOTE + del]
      for (const [b, up] of Object.entries(r.upstream)) if (up === REMOTE + del) delete r.upstream[b]
      out.push(` - [deleted] ${del}`)
      return
    }
    src = s
    if (d === undefined && (r.branches[s] === undefined || isRemoteRef(s))) fail(`error: '${s}' is not a local branch. Use: git push origin ${s}:<branch>`)
    dst = d ?? s
    checkName(dst)
  }
  const id = resolve(r, src)
  const old = o.branches[dst]
  if (old === id) {
    out.push('Everything up-to-date')
    return
  }
  if (old !== undefined && (!r.commits[old] || !isAncestor(r, old, id))) {
    fail(`! [rejected] ${src} -> ${dst} (fetch first)\nThe remote has commits you don't have. Run git pull (or git pull --rebase) first.`)
  }
  transfer(r, o, id)
  o.branches[dst] = id
  r.branches[REMOTE + dst] = id
  if ((flags['-u'] || flags['--set-upstream']) && r.branches[src] !== undefined && !isRemoteRef(src)) r.upstream[src] = REMOTE + dst
  out.push(`To origin`, `   ${old ?? '(new branch)'} -> ${id}  ${src} -> ${dst}`)
}

const fakeTeamwork: Command = (w, args, out) => {
  const { rest } = parse(args, {})
  maxArgs(rest, 2, 'git fakeTeamwork [<branch>] [<count>]')
  const o = needOrigin(w)
  let name = 'main'
  let n = 1
  for (const a of rest) {
    if (/^\d+$/.test(a)) n = Math.min(Number(a), 10)
    else name = a
  }
  if (o.branches[name] === undefined) fail(`fatal: origin has no branch '${name}'`)
  for (let i = 0; i < n; i++) {
    const id = newId(w)
    addCommit(w, o, id, [o.branches[name]], `Teammate work ${id}`)
    o.branches[name] = id
  }
  out.push(`A teammate pushed ${n} commit${n > 1 ? 's' : ''} to origin/${name}.`)
}

const COMMANDS: Record<string, Command> = {
  commit, branch, checkout: checkoutCmd, switch: switchCmd, merge, rebase,
  'cherry-pick': cherryPick, reset, revert, tag, describe, log, status,
  clone: cloneCmd, fetch, pull, push, fakeTeamwork,
}

export const GIT_COMMANDS = Object.keys(COMMANDS)

/** Run one `git ...` line against a copy of the world. The input world is never changed. */
export function execute(world: World, line: string): RunResult {
  const w = clone(world)
  const out: string[] = []
  try {
    const parts = tokenize(line.trim())
    if (parts[0] !== 'git') fail(`Unknown command '${parts[0] ?? ''}'. Git commands start with 'git'; type 'help' for the rest.`)
    const [cmd, ...args] = parts.slice(1)
    if (!cmd) fail('usage: git <command>. Type help to see what is supported.')
    const run = COMMANDS[cmd] ?? fail(`git: '${cmd}' is not supported here. Type help to see what is.`)
    const rebaseRequest = run(w, args, out)
    if (rebaseRequest) return { world, output: out, rebase: rebaseRequest, changed: false }
    return { world: w, output: out, changed: JSON.stringify(w) !== JSON.stringify(world) }
  } catch (e) {
    if (e instanceof GitError) return { world, output: [], error: e.message, changed: false }
    throw e
  }
}

/** Split "a; b; c" into commands, ignoring semicolons inside quotes. */
export function splitCommands(input: string): string[] {
  const out: string[] = []
  let cur = ''
  let quote: string | null = null
  for (const ch of input) {
    if (quote) {
      if (ch === quote) quote = null
    } else if (ch === '"') quote = ch
    else if (ch === ';') {
      out.push(cur)
      cur = ''
      continue
    }
    cur += ch
  }
  out.push(cur)
  return out.map((s) => s.trim()).filter(Boolean)
}
