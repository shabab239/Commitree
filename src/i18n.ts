import { ref } from 'vue'
import { localizeLevel, localizeSequence } from './levels/index.ts'
import type { Level, Sequence } from './levels/index.ts'

export type Lang = 'en' | 'bn'

const LANG_KEY = 'commitree:lang'

export const lang = ref<Lang>(localStorage.getItem(LANG_KEY) === 'bn' ? 'bn' : 'en')

export function setLang(value: Lang) {
  lang.value = value
  localStorage.setItem(LANG_KEY, value)
  document.documentElement.lang = value
}

export function applyLang() {
  document.documentElement.lang = lang.value
}

const en = {
  home: 'Commitree home',
  allLevels: 'All levels',
  lesson: 'Lesson',
  goal: 'Goal',
  undo: 'Undo',
  reset: 'Reset',
  howToPlay: 'How to play',
  lightTheme: 'Light theme',
  darkTheme: 'Dark theme',
  source: 'Source on GitHub',
  switchLang: 'বাংলা',
  switchLangShort: 'বাং',
  sandbox: 'Sandbox',
  task: 'Task',
  solved: 'Solved',
  countTitle: 'Commands used / shortest known',
  yourTask: 'Your task',
  seeGoal: 'See goal',
  start: 'Start',
  headToo: 'HEAD has to end up in the same place too.',
  backToIt: 'Back to it',
  usedCommands: 'You used {n} command{s}; the shortest known solution uses {best}.',
  lastLevel: 'That was the last level. The sandbox is yours.',
  stayHere: 'Stay here',
  openSandbox: 'Open sandbox',
  nextLevel: 'Next level',
  levels: 'Levels',
  bestTitle: 'Your best: {mine}, shortest known: {best}',
  solvedCount: '{n} of {total} solved',
  rebaseTitle: 'Interactive rebase',
  rebaseHelp: 'Oldest commit on top. Reorder with the arrows, untick a commit to drop it.',
  moveUp: 'Move {id} up',
  moveDown: 'Move {id} down',
  cancel: 'Cancel',
  applyRebase: 'Apply rebase',
  chipsLabel: 'Click to fill in, then press Enter:',
  showHint: 'Stuck? Show a hint',
  placeholder: 'Type a git command, then press Enter',
  command: 'Command',
  runCommand: 'Run command',
  close: 'Close',
  logLevel: 'Level {num}: {title}',
  logTask: 'Task: {task}',
  logTypeHere: 'Type a git command in the box below and press Enter.',
  logSandbox: 'Sandbox: no goal, just play. Try git clone to get a remote.',
  logBackToLevels: "Type 'levels' to go back to the lessons.",
  nothingToUndo: 'Nothing to undo.',
  undid: 'Undid the last command.',
  solvedIn: 'Solved in {n} command{s}.',
  noLevel: "No level '{arg}'. Type 'levels' to see them all.",
  noLesson: 'Sandbox has no lesson.',
  noGoal: 'Sandbox has no goal.',
  noHint: 'Sandbox has no hint.',
  noSolution: 'Sandbox has no solution.',
  didYouMean: "Did you mean 'git {line}'?",
  rebaseCancelled: 'Rebase cancelled.',
  helpGit: 'Git commands:',
  helpRefs: 'Refs: C3, main, o/main, HEAD, main^, HEAD~2, HEAD^2. Chain commands with ;',
  helpApp: 'App: tutorial, levels, level <n.n>, next, sandbox, lesson, goal, hint, solution, undo, reset, clear',
}

type Key = keyof typeof en

const bn: Record<Key, string> = {
  home: 'Commitree হোম',
  allLevels: 'সব লেভেল',
  lesson: 'লেসন',
  goal: 'গোল',
  undo: 'আনডু',
  reset: 'রিসেট',
  howToPlay: 'কীভাবে খেলবেন',
  lightTheme: 'লাইট থিম',
  darkTheme: 'ডার্ক থিম',
  source: 'GitHub-এ সোর্স কোড',
  switchLang: 'English',
  switchLangShort: 'EN',
  sandbox: 'স্যান্ডবক্স',
  task: 'টাস্ক',
  solved: 'সলভড',
  countTitle: 'আপনার কমান্ড / সবচেয়ে ছোট জানা উত্তর',
  yourTask: 'আপনার টাস্ক',
  seeGoal: 'গোল দেখুন',
  start: 'শুরু করুন',
  headToo: 'HEAD-কেও একই জায়গায় থাকতে হবে।',
  backToIt: 'ফিরে যান',
  usedCommands: 'আপনি {n}টা কমান্ড লাগিয়েছেন; সবচেয়ে ছোট জানা উত্তরে লাগে {best}টা।',
  lastLevel: 'এটাই ছিল শেষ লেভেল। এবার স্যান্ডবক্সে যা খুশি করুন।',
  stayHere: 'এখানেই থাকুন',
  openSandbox: 'স্যান্ডবক্স খুলুন',
  nextLevel: 'পরের লেভেল',
  levels: 'লেভেল',
  bestTitle: 'আপনার সেরা: {mine}, সবচেয়ে ছোট জানা: {best}',
  solvedCount: '{total}টার মধ্যে {n}টা সলভড',
  rebaseTitle: 'ইন্টারঅ্যাক্টিভ রিবেস',
  rebaseHelp: 'সবচেয়ে পুরনো কমিট উপরে। তীর দিয়ে ক্রম বদলান, বাদ দিতে চাইলে টিক তুলে দিন।',
  moveUp: '{id} উপরে সরান',
  moveDown: '{id} নিচে সরান',
  cancel: 'বাতিল',
  applyRebase: 'রিবেস করুন',
  chipsLabel: 'চাপলে বক্সে বসে যাবে, তারপর Enter চাপুন:',
  showHint: 'আটকে গেছেন? হিন্ট দেখুন',
  placeholder: 'গিট কমান্ড লিখে Enter চাপুন',
  command: 'কমান্ড',
  runCommand: 'কমান্ড চালান',
  close: 'বন্ধ করুন',
  logLevel: 'লেভেল {num}: {title}',
  logTask: 'টাস্ক: {task}',
  logTypeHere: 'নিচের বক্সে গিট কমান্ড লিখে Enter চাপুন।',
  logSandbox: 'স্যান্ডবক্স: কোনো গোল নেই, ইচ্ছেমতো খেলুন। রিমোট পেতে git clone চালিয়ে দেখুন।',
  logBackToLevels: "লেসনে ফিরতে 'levels' লিখুন।",
  nothingToUndo: 'আনডু করার কিছু নেই।',
  undid: 'শেষ কমান্ডটা আনডু করা হলো।',
  solvedIn: '{n}টা কমান্ডে সলভড।',
  noLevel: "'{arg}' নামে কোনো লেভেল নেই। সব দেখতে 'levels' লিখুন।",
  noLesson: 'স্যান্ডবক্সে কোনো লেসন নেই।',
  noGoal: 'স্যান্ডবক্সে কোনো গোল নেই।',
  noHint: 'স্যান্ডবক্সে কোনো হিন্ট নেই।',
  noSolution: 'স্যান্ডবক্সে কোনো সলিউশন নেই।',
  didYouMean: "আপনি কি 'git {line}' বোঝাতে চেয়েছেন?",
  rebaseCancelled: 'রিবেস বাতিল করা হলো।',
  helpGit: 'গিট কমান্ড:',
  helpRefs: 'রেফ: C3, main, o/main, HEAD, main^, HEAD~2, HEAD^2। একাধিক কমান্ড ; দিয়ে জোড়া যায়',
  helpApp: 'অ্যাপ: tutorial, levels, level <n.n>, next, sandbox, lesson, goal, hint, solution, undo, reset, clear',
}

export function t(key: Key, params: Record<string, string | number> = {}): string {
  let s = (lang.value === 'bn' ? bn : en)[key]
  for (const [k, v] of Object.entries(params)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

/** English plural "s" for {s} placeholders; Bangla ignores it. */
export const plural = (n: number) => (n === 1 ? '' : 's')

/** Level text (title, intro, task, hint) in the current language. */
export const lt = (level: Level) => localizeLevel(level, lang.value)
export const st = (seq: Sequence) => localizeSequence(seq, lang.value)
