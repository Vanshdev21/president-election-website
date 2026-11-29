"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FLAGS, PLAYABLE_LABS, missionsFor } from "../data";
import { useGame } from "../GameProvider";
import { VoteAsk } from "../Chrome";
import { sfx } from "../lib/sfx";
import { type Api, type Line, type Session, complete as tabComplete, newSession, prompt, run } from "./commands";
import { initialFs } from "./vfs";
import MatrixBg from "./MatrixBg";

interface Tab { id: number; lines: (Line & { k: number })[]; sess: Session }

const BOOT: Line[] = [
  { text: "HACKQUEST OS v1.0", cls: "p", delay: 200 },
  { text: "Initializing secure environment...", cls: "m", delay: 260 },
  { text: "Loading cybersecurity modules...       [ OK ]", cls: "g", delay: 220 },
  { text: "Connecting to blockchain network...    [ OK ]", cls: "g", delay: 220 },
  { text: "Initializing development environment... [ OK ]", cls: "g", delay: 220 },
  { text: "Robotics subsystem online...           [ OK ]", cls: "g", delay: 220 },
  { text: "Game engine loaded...                  [ OK ]", cls: "g", delay: 220 },
  { text: "", delay: 120 },
  { text: "ACCESS GRANTED.", cls: "y", delay: 350 },
  { text: "", delay: 60 },
  { text: "Type `help` to see commands, or try one of the buttons below. Every target here is simulated.", cls: "c", delay: 80 },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let K = 0;

export default function TerminalOS() {
  const g = useGame();
  const router = useRouter();
  const [tabs, setTabs] = useState<Tab[]>([{ id: 1, lines: [], sess: newSession() }]);
  const [active, setActive] = useState(1);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(true);
  const [hIdx, setHIdx] = useState<number | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  const gRef = useRef(g);
  gRef.current = g;

  const tab = tabs.find((t) => t.id === active) || tabs[0];
  const fs = g.s.fs || initialFs();

  const push = useCallback((id: number, l: Line) => {
    setTabs((ts) => ts.map((t) => {
      if (t.id !== id) return t;
      const line = { ...l, k: ++K };
      return { ...t, lines: l.replace && t.lines.length ? [...t.lines.slice(0, -1), line] : [...t.lines, line].slice(-600) };
    }));
  }, []);

  const play = useCallback(async (id: number, lines: Line[], instant = false) => {
    for (const l of lines) {
      if (!alive.current) return;
      if (!instant && l.delay) await sleep(l.delay);
      push(id, l);
    }
  }, [push]);

  // boot
  useEffect(() => {
    alive.current = true;
    let seen = false;
    try { seen = sessionStorage.getItem("hq:booted") === "1"; sessionStorage.setItem("hq:booted", "1"); } catch { /* ignore */ }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (async () => {
      if (!seen) sfx.boot();
      await play(1, seen ? BOOT.slice(-1) : BOOT, seen || reduce);
      setBusy(false);
      inputRef.current?.focus({ preventScroll: true });
    })();
    return () => { alive.current = false; };
  }, [play]);

  useEffect(() => { bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight }); }, [tabs, active]);

  const api: Api = useMemo(() => ({
    get game() { return gRef.current.s; },
    get fs() { return gRef.current.s.fs || initialFs(); },
    setFs: (f) => gRef.current.setFs(f),
    complete: (id) => gRef.current.complete(id),
    submitFlag: (t) => gRef.current.submitFlag(t),
    setCodename: (n) => gRef.current.setCodename(n),
    navigate: (p) => setTimeout(() => router.push(p), 500),
    addBuild: (n) => gRef.current.addBuild(n),
    setSound: (b) => gRef.current.setSound(b),
    setAmbient: (b) => gRef.current.setAmbient(b),
  }), [router]);

  const exec = async (raw: string) => {
    if (busy) return;
    const id = tab.id;
    const shown = tab.sess.pending ? "•".repeat(raw.length) : raw;
    push(id, { text: prompt(tab.sess, g.s.codename) + shown, cls: "cmd" });
    setInput("");
    setHIdx(null);
    if (!raw.trim() && !tab.sess.pending) return;
    sfx.exec();
    if (raw.trim() && !tab.sess.pending) g.countCommand();
    const res = run(raw, tab.sess, api);
    setTabs((ts) => ts.map((t) => (t.id === id ? { ...t, sess: res.sess, lines: res.clear ? [] : t.lines } : t)));
    if (res.lines.some((l) => l.cls === "r")) sfx.error();
    setBusy(true);
    await play(id, res.lines);
    setBusy(false);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const hist = tab.sess.history;
    if (e.key === "Enter") { e.preventDefault(); void exec(input); return; }
    if (e.key === "Tab") {
      e.preventDefault();
      if (tab.sess.pending) return;
      const r = tabComplete(input, tab.sess, fs);
      if (r.value !== input) setInput(r.value);
      else if (r.options.length) push(tab.id, { text: r.options.join("   "), cls: "m" });
      return;
    }
    if (e.key === "ArrowUp" && hist.length) {
      e.preventDefault();
      const i = hIdx === null ? hist.length - 1 : Math.max(0, hIdx - 1);
      setHIdx(i); setInput(hist[i]);
      return;
    }
    if (e.key === "ArrowDown" && hIdx !== null) {
      e.preventDefault();
      const i = hIdx + 1;
      if (i >= hist.length) { setHIdx(null); setInput(""); } else { setHIdx(i); setInput(hist[i]); }
      return;
    }
    if (e.key.toLowerCase() === "l" && e.ctrlKey) { e.preventDefault(); setTabs((ts) => ts.map((t) => (t.id === tab.id ? { ...t, lines: [] } : t))); return; }
    if (e.key.toLowerCase() === "c" && e.ctrlKey && tab.sess.pending) {
      e.preventDefault();
      setTabs((ts) => ts.map((t) => (t.id === tab.id ? { ...t, sess: { ...t.sess, pending: null } } : t)));
      push(tab.id, { text: "^C", cls: "m" });
      return;
    }
    if (e.key.length === 1) sfx.key();
  };

  const addTab = () => {
    const id = Math.max(...tabs.map((t) => t.id)) + 1;
    setTabs([...tabs, { id, lines: [{ text: `session ${id} — shared filesystem, separate history. Type help.`, cls: "m", k: ++K }], sess: newSession() }]);
    setActive(id);
    setTimeout(() => inputRef.current?.focus(), 0);
  };
  const closeTab = (id: number) => {
    if (tabs.length === 1) return;
    const rest = tabs.filter((t) => t.id !== id);
    setTabs(rest);
    if (active === id) setActive(rest[rest.length - 1].id);
  };

  const done = g.s.completed;
  const chips = tab.sess.pending
    ? []
    : tab.sess.remote
      ? ["ls", "cat flag.txt", "exit"]
      : !done["t-hello"]
        ? ["help", "ls", "cat README.md", "missions"]
        : !done["t-scan"]
          ? ["scan", "cd security", "ls -a", "profile", "open hacking"]
          : !done["t-breach"]
            ? ["cat ~/security/README.txt", "decode ~/security/notes.b64", "connect 10.13.37.42", "build"]
            : ["profile", "missions", "build", "inventory", "open blockchain", "vansh"];

  const termMissions = missionsFor("terminal");

  return (
    <>
      <MatrixBg />
      <div className="os">
        <section className="term" aria-label="HACKQUEST terminal">
          <div className="term-tabs" role="tablist">
            {tabs.map((t) => (
              <div key={t.id} role="tab" aria-selected={t.id === active} tabIndex={0} className={`term-tab ${t.id === active ? "on" : ""}`}
                onClick={() => setActive(t.id)} onKeyDown={(e) => e.key === "Enter" && setActive(t.id)}>
                {t.sess.remote ? "intern@training-box" : `tty${t.id}`}
                {tabs.length > 1 && <span className="x" role="button" aria-label={`Close session ${t.id}`} onClick={(e) => { e.stopPropagation(); closeTab(t.id); }}>×</span>}
              </div>
            ))}
            {tabs.length < 4 && <button className="term-add" onClick={addTab} aria-label="New terminal session">+</button>}
          </div>
          <div className="term-body" ref={bodyRef} onClick={() => window.getSelection()?.toString() || inputRef.current?.focus({ preventScroll: true })}>
            {tab.lines.map((l) => <div key={l.k} className={`ln ${l.cls || ""}`}>{l.text || " "}</div>)}
            <div className="term-input" style={{ visibility: busy ? "hidden" : "visible" }}>
              <span className="pr">{prompt(tab.sess, g.s.codename)}</span>
              <input
                ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey}
                type={tab.sess.pending ? "password" : "text"} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                aria-label="Terminal command input" disabled={busy}
              />
            </div>
          </div>
          {chips.length > 0 && (
            <div className="term-sugg" aria-label="Suggested commands">
              {chips.map((c) => <button key={c} onClick={() => void exec(c)} disabled={busy}>{c}</button>)}
            </div>
          )}
        </section>

        <aside className="side">
          <div className="panel pad">
            <h3>TERMINAL MISSIONS</h3>
            <div className="next-m">
              {termMissions.map((m) => (
                <div key={m.id} className={done[m.id] ? "ok" : g.isUnlocked(m.id) ? "" : "muted"}>
                  <span>{done[m.id] ? "✔" : g.isUnlocked(m.id) ? "○" : "🔒"} {m.title}</span><span>+{m.xp}</span>
                </div>
              ))}
            </div>
            <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>CTF flags: {Object.keys(g.s.flags).length}/{FLAGS.length} · submit with <code>submit NIU&#123;…&#125;</code></p>
          </div>
          <div className="panel pad">
            <h3>LABS</h3>
            <div className="lab-tiles">
              {PLAYABLE_LABS.map((l) => {
                const ms = missionsFor(l.id);
                const d = ms.filter((m) => done[m.id]).length;
                return (
                  <Link key={l.id} href={l.path} className="lab-tile" style={{ ["--lc" as string]: l.color }}>
                    <b>{l.code}</b><span>{l.name.replace(" Lab", "")}</span>
                    <small className="muted">{d}/{ms.length}</small>
                    <i style={{ width: `${(d / ms.length) * 100}%` }} />
                  </Link>
                );
              })}
            </div>
            <Link href="/missions" className="btn ghost sm" style={{ marginTop: 10, width: "100%" }}>Open Mission Control →</Link>
          </div>
          <VoteAsk labId="terminal" compact />
        </aside>
      </div>
    </>
  );
}
