export interface Level {
  id: string
  title: string
  /** Lesson text shown before the level. Wrap commands in backticks. */
  intro: string[]
  /** One-line task. */
  task: string
  hint: string
  /** Commands run from the starting repo (C0 <- C1 on main) to build the level. */
  setup: string
  /** A shortest known solution. The goal tree is built by running it after the setup. */
  solution: string
  /** Also require HEAD to end up in the same place as in the goal. */
  compareHead?: boolean
}

export interface Sequence {
  id: string
  title: string
  blurb: string
  levels: Level[]
}

export const sequences: Sequence[] = [
  {
    id: 'basics',
    title: 'Basics',
    blurb: 'Commits, branches and the two ways to bring work together.',
    levels: [
      {
        id: 'commit',
        title: 'Making commits',
        intro: [
          'A commit is a saved snapshot of your project, like a save point in a game. Each circle in the tree is one commit, and the line to its left joins it to its parent: the commit it was built on.',
          'Right now the project has two commits, C0 and C1. The label `main` is the branch you are on.',
          'Type `git commit` in the box at the bottom of the terminal and press Enter. A new circle appears after C1 and `main` moves onto it. Do it twice.',
        ],
        task: 'Make two commits.',
        hint: 'Type `git commit` and press Enter, then do it once more.',
        setup: '',
        solution: 'git commit; git commit',
      },
      {
        id: 'branch',
        title: 'Branches',
        intro: [
          'A branch is just a name pointing at a commit. It does not copy anything, so making one costs nothing.',
          '`git branch bugFix` creates the name. `git checkout bugFix` (or `git switch bugFix`) moves HEAD onto it, so your next commits land there. The highlighted label is the branch HEAD is on.',
          '`git checkout -b bugFix` does both steps at once.',
        ],
        task: 'Create a branch called bugFix and switch to it.',
        hint: '`git checkout -b bugFix`',
        setup: '',
        solution: 'git checkout -b bugFix',
        compareHead: true,
      },
      {
        id: 'merge',
        title: 'Merging',
        intro: [
          'Sooner or later work on two branches has to come back together. `git merge <branch>` makes a merge commit with two parents: your current commit and the tip of the other branch.',
          'Everything reachable from either parent is now part of your branch.',
        ],
        task: 'Make a bugFix branch with one commit, add one commit to main, then merge bugFix into main.',
        hint: '`git checkout -b bugFix; git commit; git checkout main; git commit; git merge bugFix`',
        setup: '',
        solution: 'git checkout -b bugFix; git commit; git checkout main; git commit; git merge bugFix',
      },
      {
        id: 'rebase',
        title: 'Rebasing',
        intro: [
          'Rebasing is the other way to combine work. `git rebase main` takes the commits of your branch and replays them as copies on top of main.',
          "The copies get a mark, so C2 becomes C2'. The old commits are left behind, faded, because no branch points at them anymore.",
          'The result is a straight line of history, as if the work had been done in order.',
        ],
        task: 'Make a bugFix branch with one commit, add one commit to main, then rebase bugFix onto main.',
        hint: '`git checkout -b bugFix; git commit; git checkout main; git commit; git checkout bugFix; git rebase main`',
        setup: '',
        solution: 'git checkout -b bugFix; git commit; git checkout main; git commit; git checkout bugFix; git rebase main',
      },
    ],
  },
  {
    id: 'moving',
    title: 'Moving around',
    blurb: 'HEAD, relative references, and undoing work.',
    levels: [
      {
        id: 'detach',
        title: 'Detaching HEAD',
        intro: [
          'HEAD is the commit you are working on. Normally it points at a branch, and the branch points at a commit.',
          '`git checkout C3` points HEAD straight at a commit instead. That is a detached HEAD: you can look around and even commit, but no branch moves with you.',
        ],
        task: 'Detach HEAD onto C3, the last commit of bugFix.',
        hint: '`git checkout C3`',
        setup: 'git checkout -b bugFix; git commit; git commit; git checkout main; git commit',
        solution: 'git checkout C3',
        compareHead: true,
      },
      {
        id: 'caret',
        title: 'Relative refs: ^',
        intro: [
          'Commit ids are hard to remember, so git lets you move relative to a name.',
          '`main^` means the parent of main. `main^^` is its grandparent. `HEAD^` works too.',
        ],
        task: 'Detach HEAD onto the parent of bugFix, without typing a commit id.',
        hint: '`git checkout bugFix^`',
        setup: 'git checkout -b bugFix; git commit; git commit; git checkout main; git commit',
        solution: 'git checkout bugFix^',
        compareHead: true,
      },
      {
        id: 'tilde',
        title: 'Relative refs: ~ and branch -f',
        intro: [
          '`HEAD~3` goes back three first parents in one go, the same as `HEAD^^^`.',
          'You can also move a branch to any commit: `git branch -f main HEAD~2` points main two commits back. Git refuses to force the branch HEAD is on, so step off it first.',
        ],
        task: 'Detach HEAD onto the parent of bugFix, then move main back two commits.',
        hint: '`git checkout bugFix^; git branch -f main main~2`',
        setup: 'git checkout -b bugFix; git commit; git commit; git checkout main; git commit; git commit',
        solution: 'git checkout bugFix^; git branch -f main main~2',
        compareHead: true,
      },
      {
        id: 'undo',
        title: 'Reset and revert',
        intro: [
          '`git reset HEAD~1` moves your branch back one commit, as if the last commit never happened. Fine for work only you have seen.',
          'Once others have the commit, rewriting history causes trouble. `git revert HEAD` instead adds a new commit that undoes the change, so history only moves forward.',
        ],
        task: 'Undo the last commit on local with reset, and the last commit on pushed with revert.',
        hint: '`git reset HEAD~1; git checkout pushed; git revert HEAD`',
        setup: 'git checkout -b local; git commit; git checkout main; git checkout -b pushed; git commit; git checkout local',
        solution: 'git reset HEAD~1; git checkout pushed; git revert HEAD',
      },
    ],
  },
  {
    id: 'work',
    title: 'Moving work',
    blurb: 'Pick exactly the commits you want, in the order you want.',
    levels: [
      {
        id: 'cherry-pick',
        title: 'Cherry-pick',
        intro: [
          '`git cherry-pick C2 C4` copies those commits, in that order, on top of where you are.',
          'Handy when you know exactly which commits you want and do not want the rest of a branch.',
        ],
        task: 'Copy C2, C4 and C5 onto main, in that order.',
        hint: '`git cherry-pick C2 C4 C5`',
        setup: 'git checkout -b bugFix; git commit; git checkout main; git checkout -b side; git commit; git commit; git checkout main; git checkout -b another; git commit; git checkout main',
        solution: 'git cherry-pick C2 C4 C5',
      },
      {
        id: 'interactive',
        title: 'Interactive rebase',
        intro: [
          'When you do not know the ids by heart, `git rebase -i HEAD~4` lists the last four commits and lets you reorder them or drop some.',
          'A dialog opens: move commits up and down, untick the ones to drop, then apply.',
        ],
        task: 'Rewrite the last four commits on main so the order is C5, C2, C4, and C3 is dropped.',
        hint: '`git rebase -i HEAD~4`, then drop C3 and move C5 to the top.',
        setup: 'git commit; git commit; git commit; git commit',
        solution: 'git rebase -i HEAD~4 --pick C5,C2,C4',
      },
    ],
  },
  {
    id: 'mixed',
    title: 'Mixed bag',
    blurb: 'Everyday problems that combine what you know.',
    levels: [
      {
        id: 'one-commit',
        title: 'Shipping one commit',
        intro: [
          'You debugged on bugFix and left a trail of debug commits. Only the final fix, C4, should go to main.',
          'Switch to main and cherry-pick just that commit.',
        ],
        task: 'Get only C4 onto main.',
        hint: '`git checkout main; git cherry-pick C4`',
        setup: 'git checkout -b bugFix; git commit -m "Add debug logging"; git commit -m "More logging"; git commit -m "Fix the bug"',
        solution: 'git checkout main; git cherry-pick C4',
      },
      {
        id: 'amend',
        title: 'Juggling commits',
        intro: [
          'You need a small change in C2, but C3 is already on top of it. `git commit --amend` only changes the commit HEAD is on.',
          'One way: cherry-pick C2 onto main, amend it, then cherry-pick C3 on top. Another: reorder with `git rebase -i`, amend, and reorder back.',
          'The marks on copies do not matter, only which work ends up where.',
        ],
        task: 'Build main as C2 (amended) followed by C3.',
        hint: '`git checkout main; git cherry-pick C2; git commit --amend; git cherry-pick C3`',
        setup: 'git checkout -b newImage; git commit; git checkout -b caption; git commit',
        solution: 'git checkout main; git cherry-pick C2; git commit --amend; git cherry-pick C3',
      },
      {
        id: 'tags',
        title: 'Tags',
        intro: [
          'Branches move. Tags do not: `git tag v1 C3` pins the name v1 to C3 for good, which is how releases are marked.',
          'You can check out a tag, which detaches HEAD on that commit.',
        ],
        task: 'Tag C1 as v0 and C3 as v1, then check out v1.',
        hint: '`git tag v0 C1; git tag v1 C3; git checkout v1`',
        setup: 'git commit; git commit; git checkout -b side; git commit; git checkout main',
        solution: 'git tag v0 C1; git tag v1 C3; git checkout v1',
        compareHead: true,
      },
    ],
  },
  {
    id: 'advanced',
    title: 'Advanced',
    blurb: 'Bigger rebases and walking merge history.',
    levels: [
      {
        id: 'stack',
        title: 'Rebasing several branches',
        intro: [
          '`git rebase <upstream> <branch>` checks out the branch first, then rebases it. Chaining these lines up a set of branches one after another.',
          'If main is already behind the result, rebasing main onto it just moves main forward.',
        ],
        task: 'Line up bugFix, side and another on top of main in that order, then move main to the end.',
        hint: '`git rebase main bugFix; git rebase bugFix side; git rebase side another; git rebase another main`',
        setup: 'git checkout -b bugFix; git commit; git checkout main; git checkout -b side; git commit; git commit; git checkout main; git checkout -b another; git commit; git checkout main; git commit',
        solution: 'git rebase main bugFix; git rebase bugFix side; git rebase side another; git rebase another main',
      },
      {
        id: 'parents',
        title: 'Multiple parents',
        intro: [
          'A merge commit has two parents. `^` alone follows the first one; `^2` follows the second, the branch that was merged in.',
          'Modifiers chain: `HEAD~^2~` means one back, then the second parent, then one back again.',
        ],
        task: 'Create a branch bugWork at C2, using only relative refs from HEAD.',
        hint: '`git branch bugWork HEAD~^2~`',
        setup: 'git checkout -b side; git commit; git commit; git checkout main; git commit; git merge side; git commit',
        solution: 'git branch bugWork HEAD~^2~',
      },
    ],
  },
  {
    id: 'remote',
    title: 'Remotes',
    blurb: 'Sharing work with a server: clone, fetch, pull and push.',
    levels: [
      {
        id: 'clone',
        title: 'Cloning',
        intro: [
          'A remote is a copy of the repository somewhere else, usually a server your team shares. Here it is called origin and drawn above your own repository.',
          '`git clone` makes that copy. Run it and watch both trees appear.',
        ],
        task: 'Clone the repository.',
        hint: '`git clone`',
        setup: '',
        solution: 'git clone',
      },
      {
        id: 'tracking',
        title: 'Remote-tracking branches',
        intro: [
          'After a clone you get o/main: your record of where main was on origin the last time you talked to it.',
          'It only moves when you fetch, pull or push. Checking it out detaches HEAD, and committing there leaves o/main where it was.',
        ],
        task: 'Commit on main, then check out o/main and commit there too.',
        hint: '`git commit; git checkout o/main; git commit`',
        setup: 'git clone',
        solution: 'git commit; git checkout o/main; git commit',
        compareHead: true,
      },
      {
        id: 'fetch',
        title: 'Fetch',
        intro: [
          'Your teammates pushed to origin. `git fetch` downloads their commits and moves o/main to match origin, without touching your own branches.',
          '(`git fakeTeamwork` is how these levels simulate a teammate pushing.)',
        ],
        task: 'Download the new commits from origin.',
        hint: '`git fetch`',
        setup: 'git clone; git fakeTeamwork 2',
        solution: 'git fetch',
      },
      {
        id: 'pull',
        title: 'Pull',
        intro: [
          'Fetching and then merging o/main is so common that `git pull` does both in one step.',
        ],
        task: 'Bring the teammate commit into your main with one command.',
        hint: '`git pull`',
        setup: 'git clone; git commit; git fakeTeamwork',
        solution: 'git pull',
      },
      {
        id: 'push',
        title: 'Push',
        intro: [
          '`git push` uploads your commits to origin and moves the branch there. o/main follows, since you now know where origin is.',
        ],
        task: 'Send your two new commits to origin.',
        hint: '`git push`',
        setup: 'git clone; git commit; git commit',
        solution: 'git push',
      },
      {
        id: 'diverged',
        title: 'Diverged history',
        intro: [
          'You committed while a teammate pushed. Git rejects your push because it would throw their work away.',
          'Bring their commit in first. `git pull --rebase` fetches and replays your commit on top of theirs, giving a straight line; then push.',
        ],
        task: 'Get your commit onto origin on top of the teammate commit, with no merge commit.',
        hint: '`git pull --rebase; git push`',
        setup: 'git clone; git fakeTeamwork; git commit',
        solution: 'git pull --rebase; git push',
      },
      {
        id: 'locked',
        title: 'Locked main',
        intro: [
          'Many teams block pushes to main: changes must arrive through a feature branch and a pull request.',
          'You committed to main by mistake. Move that work to a feature branch, push the branch, and put your main back where origin has it.',
        ],
        task: 'Push your commit as a branch called feature, and move main back to o/main.',
        hint: '`git checkout -b feature; git push origin feature; git branch -f main o/main`',
        setup: 'git clone; git commit',
        solution: 'git checkout -b feature; git push origin feature; git branch -f main o/main',
      },
      {
        id: 'push-args',
        title: 'Push arguments',
        intro: [
          '`git push origin <source>:<destination>` sends any commit to any branch on origin. The source can be a relative ref like `foo^`.',
          'If the destination branch does not exist on origin, it is created.',
        ],
        task: "Push foo's parent to main on origin, and foo itself to a new branch side.",
        hint: '`git push origin foo^:main; git push origin foo:side`',
        setup: 'git clone; git checkout -b foo; git commit; git commit; git checkout main',
        solution: 'git push origin foo^:main; git push origin foo:side',
      },
      {
        id: 'fetch-args',
        title: 'Fetch arguments',
        intro: [
          'Fetch takes the same form the other way round: `git fetch origin <source>:<destination>` downloads a commit from origin straight into a local branch.',
          'The source is read on origin, so `main~1` means the parent of origin\'s main.',
        ],
        task: "Fetch the parent of origin's main into a new local branch bugFix.",
        hint: '`git fetch origin main~1:bugFix`',
        setup: 'git clone; git fakeTeamwork 2',
        solution: 'git fetch origin main~1:bugFix',
      },
    ],
  },
]

export const allLevels: Level[] = sequences.flatMap((s) => s.levels)

export function levelNumber(id: string): string {
  for (const [si, s] of sequences.entries()) {
    const li = s.levels.findIndex((l) => l.id === id)
    if (li >= 0) return `${si + 1}.${li + 1}`
  }
  return ''
}
