"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ACHIEVEMENTS, type LabId, missionById, rankFor } from "./data";
import { sfx } from "./lib/sfx";
import * as S from "./state";
import type { VNode } from "./terminal/vfs";

export interface Toast { id: number; text: string; sub?: string; kind: "xp" | "ach" | "err" | "info" }

interface Ctx {
  ready: boolean;
  s: S.GameState;
  rank: ReturnType<typeof rankFor>;
  isDone(id: string): boolean;
  isUnlocked(id: string): boolean;
  complete(id: string): void;
  submitFlag(text: string): S.FlagResult;
  addXp(n: number, reason: string): void;
  setCodename(n: string): void;
  visit(lab: LabId): void;
  markInformed(): void;
  setSound(b: boolean): void;
  setAmbient(b: boolean): void;
  setFs(fs: VNode): void;
  addBuild(name: string): void;
  countCommand(): void;
  solveDaily(key: string, xp: number): void;
  toast(text: string, kind?: Toast["kind"], sub?: string): void;
  toasts: Toast[];
  lastMission: string | null;
  dismissMission(): void;
  reset(): void;
}

const GameCtx = createContext<Ctx | null>(null);

export function useGame(): Ctx {
  const c = useContext(GameCtx);
  if (!c) throw new Error("useGame must be used inside <GameProvider>");
  return c;
}

export default function GameProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<S.GameState>(() => S.defaultState());
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [lastMission, setLastMission] = useState<string | null>(null);
  const sRef = useRef(s);
  sRef.current = s;
  const tid = useRef(0);

  const toast = useCallback((text: string, kind: Toast["kind"] = "info", sub?: string) => {
    const id = ++tid.current;
    setToasts((t) => [...t.slice(-3), { id, text, kind, sub }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  // load once on the client
  useEffect(() => {
    let st = S.defaultState();
    try { st = S.load(localStorage.getItem(S.STORAGE_KEY)); } catch { /* storage blocked: play without saving */ }
    st = S.evaluate(S.touchStreak(st));
    setS(st);
    sfx.setEnabled(st.sound);
    setReady(true);
  }, []);

  // persist
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(S.STORAGE_KEY, JSON.stringify(s)); } catch { /* ignore quota / private mode */ }
  }, [s, ready]);

  /** Applies a pure update and announces any new achievements. */
  const apply = useCallback((fn: (st: S.GameState) => S.GameState) => {
    const prev = sRef.current;
    const next = fn(prev);
    if (next === prev) return prev;
    sRef.current = next;
    setS(next);
    Object.keys(next.achievements).filter((a) => !prev.achievements[a]).forEach((a, i) => {
      setTimeout(() => { toast(`Achievement unlocked: ${ACHIEVEMENTS[a].title}`, "ach", ACHIEVEMENTS[a].desc); sfx.achievement(); }, 500 + i * 700);
    });
    return next;
  }, [toast]);

  const complete = useCallback((id: string) => {
    if (sRef.current.completed[id]) return;
    const m = missionById(id);
    if (!m) return;
    apply((st) => S.completeMission(st, id));
    sfx.success();
    toast(`+${m.xp} XP · ${m.title}`, "xp", m.unlocks ? "New tool unlocked — check `inventory`" : undefined);
    if (m.lab !== "terminal") setLastMission(id);
  }, [apply, toast]);

  const submitFlag = useCallback((text: string) => {
    let res = { status: "bad" } as S.FlagResult;
    apply((st) => { const [n, r] = S.submitFlag(st, text); res = r; return n; });
    if (res.status === "ok") { sfx.success(); toast(`⚑ Flag captured +${res.xp} XP`, "xp"); } else if (res.status === "bad") sfx.error();
    return res;
  }, [apply, toast]);

  const value = useMemo<Ctx>(() => ({
    ready, s, rank: rankFor(s.xp), toasts, lastMission,
    isDone: (id) => S.isDone(s, id),
    isUnlocked: (id) => S.isUnlocked(s, id),
    complete, submitFlag, toast,
    addXp: (n, reason) => { apply((st) => S.addXp(st, n, reason)); toast(`+${n} XP · ${reason}`, "xp"); },
    setCodename: (n) => apply((st) => ({ ...st, codename: n })),
    visit: (lab) => apply((st) => (st.visited.includes(lab) ? st : S.evaluate({ ...st, visited: [...st.visited, lab] }))),
    markInformed: () => apply((st) => S.grant(st, "informed")),
    setSound: (b) => { sfx.setEnabled(b); if (!b) sfx.setAmbient(false); apply((st) => ({ ...st, sound: b, ambient: b ? st.ambient : false })); },
    setAmbient: (b) => { sfx.setAmbient(b); apply((st) => ({ ...st, ambient: b })); },
    setFs: (fs) => apply((st) => ({ ...st, fs })),
    addBuild: (name) => apply((st) => (st.builds.includes(name) ? st : S.evaluate({ ...st, builds: [...st.builds, name] }))),
    countCommand: () => apply((st) => (st.commands > 0 ? { ...st, commands: st.commands + 1 } : S.evaluate({ ...st, commands: 1 }))),
    solveDaily: (key, xp) => { if (sRef.current.daily[key]) return; apply((st) => S.addXp({ ...st, daily: { ...st.daily, [key]: true } }, xp, "Daily challenge")); sfx.success(); toast(`+${xp} XP · Daily challenge`, "xp"); },
    dismissMission: () => setLastMission(null),
    reset: () => { const d = S.defaultState(); sRef.current = d; setS(d); },
  }), [ready, s, toasts, lastMission, complete, submitFlag, toast, apply]);

  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>;
}
