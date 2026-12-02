# Commitree

Learn git branching by typing real commands and watching the commit tree change.

**Play it:** https://shabab239.github.io/Commitree/

Commitree runs a small git simulator in your browser. You type `git commit`, `git rebase main`
or `git push`, and the tree redraws itself so you can see what the command actually did.
No install, no account, nothing leaves your browser.

## Features

- **24 levels in 6 lessons**: basics, moving around, moving work, mixed problems, advanced
  rebasing and remotes. Each level has a short lesson, a goal tree and a hint.
- **A real model of git's graph**: branches, detached HEAD, relative refs (`HEAD~2`, `main^2`),
  merge, rebase, interactive rebase, cherry-pick, reset, revert, tags and describe.
- **Remotes**: clone, fetch, pull (`--rebase` too), push, refspecs like
  `git push origin foo^:main`, and simulated teammates (`git fakeTeamwork`).
- **Sandbox** to experiment freely, with undo.
- **English and Bangla** (বাংলা): picked on the first visit, switchable from the top bar.
- Progress is saved in your browser. Dark and light themes. Works on phones.

## Commands

| Git | |
|---|---|
| `git commit [-m msg] [--amend]` | `git branch [-f, -d, -u] ...` |
| `git checkout` / `git switch` | `git merge <ref>` |
| `git rebase [-i] <ref> [<branch>]` | `git cherry-pick <ref>...` |
| `git reset <ref>`, `git revert <ref>` | `git tag`, `git describe`, `git log`, `git status` |
| `git clone`, `git fetch`, `git pull`, `git push` | `git fakeTeamwork [<branch>] [<n>]` |

App commands: `levels`, `level 2.3`, `next`, `sandbox`, `lesson`, `goal`, `hint`, `solution`,
`undo`, `reset`, `clear`, `help`. Chain commands with `;`.

## Run it locally

Needs Node 22.18 or newer.

```bash
npm install
npm run dev      # dev server at http://localhost:5173
npm run build    # type check + level self-check + production build into dist/
```

## How it works

```
src/
  engine/     the git simulator (plain TypeScript, no UI)
    git.ts      commands, ref parsing, remotes
    compare.ts  checks your tree against the level goal
    layout.ts   places commits on columns and lanes for drawing
  levels/     lesson text, setup and solution for each level (bn.ts: Bangla text)
  i18n.ts     UI strings in English and Bangla
  components/ Vue components: terminal, SVG tree, dialogs
  store.ts    app state, level loading, undo, progress
scripts/
  check-levels.ts  build-time check that every level is solvable
```

A level is just two scripts of git commands: `setup` builds the starting repository and
`solution` is a shortest known answer. The goal tree is produced by running the solution, so
every goal is solvable by construction, and `npm run build` fails if a level ever breaks.

Your tree matches the goal when every branch and tag points at the same shape of history.
Copies made by rebase or cherry-pick (`C2'`, `C2''`) count as the same work.

## Deploying

Pushes to `main` build and publish to GitHub Pages through
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). In the repository settings,
Pages must use **GitHub Actions** as its source.

## License

[MIT](LICENSE)
