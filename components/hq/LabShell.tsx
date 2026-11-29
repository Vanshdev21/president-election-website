"use client";

import { useEffect, useState } from "react";
import { type LabId, labById, missionById, missionsFor } from "./data";
import { useGame } from "./GameProvider";
import { VoteAsk } from "./Chrome";

const DIFF_CLASS = { BEGINNER: "d-b", INTERMEDIATE: "d-i", ADVANCED: "d-a" } as const;

export function DiffTag({ d }: { d: keyof typeof DIFF_CLASS }) {
  return <span className={`diff ${DIFF_CLASS[d]}`}>{d}</span>;
}

/** Shared frame for every lab: boot overlay, mission list, brief with hints, and the task area. */
export default function LabShell({ lab: labId, render }: { lab: LabId; render: (missionId: string) => React.ReactNode }) {
  const lab = labById(labId);
  const missions = missionsFor(labId);
  const { ready, isDone, isUnlocked, visit } = useGame();
  const [sel, setSel] = useState<string>(missions[0].id);
  const [hints, setHints] = useState(0);
  const [booting, setBooting] = useState(true);

  useEffect(() => { const t = setTimeout(() => setBooting(false), 1100); return () => clearTimeout(t); }, []);
  useEffect(() => { if (ready) visit(labId); }, [ready, labId]); // eslint-disable-line react-hooks/exhaustive-deps

  // pick the first open mission once progress has loaded (or the one in the URL hash)
  useEffect(() => {
    if (!ready) return;
    const fromHash = typeof window !== "undefined" ? window.location.hash.slice(1) : "";
    if (fromHash && missionById(fromHash)?.lab === labId && isUnlocked(fromHash)) { setSel(fromHash); return; }
    const first = missions.find((m) => !isDone(m.id) && isUnlocked(m.id));
    if (first) setSel(first.id);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (missionById(id)?.lab === labId) { setSel(id); window.scrollTo({ top: 0, behavior: "smooth" }); }
    };
    window.addEventListener("hq:select", on);
    return () => window.removeEventListener("hq:select", on);
  }, [labId]);

  useEffect(() => setHints(0), [sel]);

  const m = missionById(sel)!;
  const doneCount = missions.filter((x) => isDone(x.id)).length;
  const unlocked = isUnlocked(m.id);

  return (
    <div className="lab" style={{ ["--lc" as string]: lab.color }}>
      {booting && (
        <div className="lab-boot" aria-hidden>
          <div>
            <p>&gt; connecting to {lab.code} lab<span className="dots" /></p>
            <p className="ok">ACCESS GRANTED</p>
          </div>
        </div>
      )}

      <section className="lab-head">
        <div>
          <p className="eyebrow">[{lab.code}] {doneCount}/{missions.length} missions</p>
          <h1 className="lab-title glitch-sm" data-text={lab.name}>{lab.name}</h1>
          <p className="lab-tag">{lab.tagline}</p>
        </div>
        <div className="lab-progress" aria-label={`${doneCount} of ${missions.length} missions complete`}>
          {missions.map((x) => <i key={x.id} className={isDone(x.id) ? "on" : ""} />)}
        </div>
      </section>

      <div className="lab-grid">
        <aside className="lab-missions" aria-label="Missions">
          {missions.map((x, i) => {
            const open = isUnlocked(x.id);
            return (
              <button key={x.id} className={`lm ${sel === x.id ? "sel" : ""} ${isDone(x.id) ? "done" : ""} ${open ? "" : "locked"}`} onClick={() => open && setSel(x.id)} aria-disabled={!open} aria-current={sel === x.id}>
                <span className="lm-n">{isDone(x.id) ? "✔" : open ? String(i + 1).padStart(2, "0") : "🔒"}</span>
                <span className="lm-t">
                  {x.title}
                  <small><DiffTag d={x.difficulty} /> +{x.xp} XP</small>
                </span>
              </button>
            );
          })}
        </aside>

        <main className="lab-main" key={sel}>
          <div className="panel brief">
            <div className="win-bar"><i /><i /><i /><span>mission://{m.id}</span><span className="win-right"><DiffTag d={m.difficulty} /> +{m.xp} XP {isDone(m.id) && <b className="ok"> ✔ COMPLETE</b>}</span></div>
            <div className="brief-body">
              <h2>{m.title}</h2>
              <p className="objective"><b>OBJECTIVE</b> {m.objective}</p>
              <ol className="steps">{m.instructions.map((t) => <li key={t}>{t}</li>)}</ol>
              <div className="hints">
                {m.hints.slice(0, hints).map((h, i) => <p key={i} className="hint">💡 {h}</p>)}
                {hints < m.hints.length && <button className="btn ghost sm" onClick={() => setHints(hints + 1)}>Show hint ({hints + 1}/{m.hints.length})</button>}
              </div>
            </div>
          </div>
          {unlocked ? (
            <div className="task">{render(m.id)}</div>
          ) : (
            <div className="panel locked-panel">
              <p>🔒 Locked. Complete {(m.requires || []).map((r) => missionById(r)?.title).join(", ")} first.</p>
            </div>
          )}
        </main>
      </div>

      <section className="lab-foot">
        <VoteAsk labId={labId} compact={doneCount === 0} />
      </section>
    </div>
  );
}

/** Small reusable success banner inside tasks. */
export function Done({ show, children }: { show: boolean; children?: React.ReactNode }) {
  if (!show) return null;
  return <div className="done-banner">✔ {children || "Mission complete"}</div>;
}
