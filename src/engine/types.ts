export interface Commit {
  id: string
  parents: string[]
  /** Creation order across the whole world. Parents always have a lower seq than children. */
  seq: number
  message: string
  /** How many times this piece of work was amended. Copies keep the count. */
  amends?: number
}

export type Head = { kind: 'branch'; name: string } | { kind: 'detached'; id: string }

export interface Repo {
  commits: Record<string, Commit>
  /** Local branches plus remote-tracking branches (names starting with "o/"). */
  branches: Record<string, string>
  tags: Record<string, string>
  head: Head
  /** Local branch name -> remote-tracking branch it follows, e.g. main -> o/main. */
  upstream: Record<string, string>
}

export interface World {
  local: Repo
  origin: Repo | null
  /** Next number for a brand new commit id (C<n>). */
  counter: number
  seq: number
}

export interface RebaseRequest {
  upstream: string
  commits: { id: string; message: string }[]
}

export interface RunResult {
  world: World
  output: string[]
  error?: string
  rebase?: RebaseRequest
  /** True when the command changed the repository. */
  changed: boolean
}
