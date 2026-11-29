// Pure game-state logic (no React) — easy to test, used by GameProvider.
import { ACHIEVEMENTS, ACHIEVEMENT_XP, FLAGS, MISSIONS, PLAYABLE_LABS, type LabId, missionById, missionsFor } from "./data";
import { sha256 } from "./lib/sha256";
import type { VNode } from "./terminal/vfs";

export interface LogEntry { t: number; text: string; xp: number }

export interface GameState {
  v: 1;
  codename: string;
  xp: number;
  completed: Record<string, number>;
  achievements: Record<string, number>;
  flags: Record<string, number>;
  tools: string[];
  visited: LabId[];
  builds: string[];
  log: LogEntry[];
  streak: { last: string; count: number };
  daily: Record<string, boolean>;
  sound: boolean;
  ambient: boolean;
  fs: VNode | null;
  commands: number;
}

export const STORAGE_KEY = "hackquest:v1";

export function dateKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function defaultState(): GameState {
  const n = Math.floor(Math.random() * 9000 + 1000);
  return {
    v: 1, codename: `operator-${n}`, xp: 0, completed: {}, achievements: {}, flags: {}, tools: [], visited: [],
    builds: [], log: [], streak: { last: "", count: 0 }, daily: {}, sound: true, ambient: false, fs: null, commands: 0,
  };
}

export function load(raw: string | null): GameState {
  const d = defaultState();
  if (!raw) return d;
  try {
    const p = JSON.parse(raw) as Partial<GameState>;
    if (p.v !== 1) return d;
    return { ...d, ...p, streak: { ...d.streak, ...(p.streak || {}) } };
  } catch {
    return d;
  }
}

const log = (s: GameState, text: string, xp: number): LogEntry[] => [{ t: Date.now(), text, xp }, ...s.log].slice(0, 60);

export function touchStreak(s: GameState, today = dateKey()): GameState {
  if (s.streak.last === today) return s;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const count = s.streak.last === dateKey(y) ? s.streak.count + 1 : 1;
  return { ...s, streak: { last: today, count } };
}

export function isDone(s: GameState, id: string) { return !!s.completed[id]; }

export function isUnlocked(s: GameState, id: string) {
  const m = missionById(id);
  return !!m && (m.requires || []).every((r) => s.completed[r]);
}

export function completeMission(s: GameState, id: string, now = new Date()): GameState {
  const m = missionById(id);
  if (!m || s.completed[id]) return s;
  let next: GameState = {
    ...s,
    xp: s.xp + m.xp,
    completed: { ...s.completed, [id]: now.getTime() },
    tools: m.unlocks && !s.tools.includes(m.unlocks) ? [...s.tools, m.unlocks] : s.tools,
    log: log(s, `Mission complete: ${m.title}`, m.xp),
  };
  if (now.getHours() < 5) next = grant(next, "night-owl");
  return evaluate(next);
}

export function grant(s: GameState, id: string): GameState {
  if (s.achievements[id] || !ACHIEVEMENTS[id]) return s;
  return {
    ...s,
    xp: s.xp + ACHIEVEMENT_XP,
    achievements: { ...s.achievements, [id]: Date.now() },
    log: log(s, `Achievement: ${ACHIEVEMENTS[id].title}`, ACHIEVEMENT_XP),
  };
}

/** Grants every achievement whose condition is now met. */
export function evaluate(s: GameState): GameState {
  let n = s;
  const done = Object.keys(n.completed);
  if (done.length >= 1) n = grant(n, "first-mission");
  for (const lab of ["terminal", ...PLAYABLE_LABS.map((l) => l.id)] as LabId[]) {
    if (missionsFor(lab).every((m) => n.completed[m.id])) n = grant(n, `clear-${lab}`);
  }
  if (PLAYABLE_LABS.every((l) => done.some((id) => missionById(id)?.lab === l.id))) n = grant(n, "polymath");
  if (PLAYABLE_LABS.every((l) => n.visited.includes(l.id))) n = grant(n, "explorer");
  const flagCount = Object.keys(n.flags).length;
  if (flagCount >= 1) n = grant(n, "ctf-first");
  if (flagCount >= FLAGS.length) n = grant(n, "ctf-all");
  if (n.streak.count >= 3) n = grant(n, "streak-3");
  if (n.commands >= 1) n = grant(n, "first-command");
  if (n.builds.length >= 3) n = grant(n, "builder");
  if (Object.keys(n.daily).length >= 1) n = grant(n, "daily");
  return n;
}

export type FlagResult = { status: "ok"; xp: number; where: string } | { status: "dup" } | { status: "bad" };

export function submitFlag(s: GameState, text: string): [GameState, FlagResult] {
  const h = sha256(text.trim());
  const f = FLAGS.find((x) => x.hash === h);
  if (!f) return [s, { status: "bad" }];
  if (s.flags[f.id]) return [s, { status: "dup" }];
  const next = evaluate({ ...s, xp: s.xp + f.xp, flags: { ...s.flags, [f.id]: Date.now() }, log: log(s, `Flag captured (${f.where.split(" —")[0]})`, f.xp) });
  return [next, { status: "ok", xp: f.xp, where: f.where }];
}

export function addXp(s: GameState, n: number, reason: string): GameState {
  return evaluate({ ...s, xp: s.xp + n, log: log(s, reason, n) });
}

export const TOTAL_MISSIONS = MISSIONS.length;
