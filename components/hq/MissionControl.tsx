"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ACHIEVEMENTS, DAILY, DEMO_LEADERBOARD, FLAGS, LABS, MISSIONS, RANKS, type Difficulty, type LabId, labById } from "./data";
import { useCountUp } from "./Chrome";
import { useGame } from "./GameProvider";
import { DiffTag } from "./LabShell";
import { dateKey } from "./state";

function Daily() {
  const { s, solveDaily } = useGame();
  const key = dateKey();
  const day = Math.floor(new Date(key).getTime() / 86400000);
  const d = DAILY[day % DAILY.length];
  const [ans, setAns] = useState("");
  const [hint, setHint] = useState(false);
  const [msg, setMsg] = useState("");
  const solved = !!s.daily[key];
  const submit = () => {
    if (ans.trim().toUpperCase() === d.a.toUpperCase()) { solveDaily(key, 30); setMsg(""); } else setMsg("Not it — try again.");
  };
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>daily_challenge — {key}</span><span className="win-right">+30 XP</span></div>
      <div className="pad stack">
        <p style={{ fontWeight: 600 }}>{d.q}</p>
        {solved ? <div className="done-banner">✔ Solved today. New challenge tomorrow — keep your streak going.</div> : (
          <>
            <div className="row"><input className="input" style={{ flex: 1 }} value={ans} onChange={(e) => setAns(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} aria-label="Daily challenge answer" /><button className="btn" onClick={submit}>Submit</button></div>
            {msg && <p className="bad">{msg}</p>}
            {hint ? <p className="hint">💡 {d.hint}</p> : <button className="btn ghost sm" style={{ justifySelf: "start" }} onClick={() => setHint(true)}>Hint</button>}
          </>
        )}
      </div>
    </div>
  );
}

function Ctf() {
  const { s, submitFlag } = useGame();
  const [v, setV] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const submit = () => {
    const r = submitFlag(v);
    setMsg(r.status === "ok" ? { ok: true, t: `⚑ Captured! +${r.xp} XP` } : r.status === "dup" ? { ok: false, t: "Already captured." } : { ok: false, t: "✖ Invalid flag." });
    if (r.status === "ok") setV("");
  };
  return (
    <div className="panel">
      <div className="win-bar"><i /><i /><i /><span>ctf — capture the flag</span><span className="win-right">{Object.keys(s.flags).length}/{FLAGS.length}</span></div>
      <div className="pad stack">
        <div className="row"><input className="input mono" style={{ flex: 1 }} placeholder="NIU{...}" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} aria-label="Flag" /><button className="btn" onClick={submit}>Submit flag</button></div>
        {msg && <p className={msg.ok ? "ok" : "bad"}>{msg.t}</p>}
        <div className="stack" style={{ gap: 6 }}>
          {FLAGS.map((f) => <div key={f.id} className="row mono" style={{ fontSize: 13 }}><span className={s.flags[f.id] ? "ok" : "muted"}>{s.flags[f.id] ? "⚑ captured" : "⚐ hidden  "}</span><span>{f.where}</span><span className="muted">+{f.xp}</span></div>)}
        </div>
      </div>
    </div>
  );
}

export default function MissionControl() {
  const { s, rank, isDone, isUnlocked, setCodename, reset } = useGame();
  const [diff, setDiff] = useState<"ALL" | Difficulty>("ALL");
  const [lab, setLab] = useState<"ALL" | LabId>("ALL");
  const [name, setName] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const xp = useCountUp(s.xp);
  const done = Object.keys(s.completed).length;
  const list = MISSIONS.filter((m) => (diff === "ALL" || m.difficulty === diff) && (lab === "ALL" || m.lab === lab));
  const board = useMemo(() => [...DEMO_LEADERBOARD.map((d) => ({ ...d, me: false })), { name: s.codename, xp: s.xp, me: true }].sort((a, b) => b.xp - a.xp), [s.codename, s.xp]);

  return (
    <div className="page">
      <p className="eyebrow">MISSION CONTROL</p>
      <div className="mc-top" style={{ marginTop: 10 }}>
        <div className="panel pad stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              {name === null ? (
                <button className="btn ghost sm" onClick={() => setName(s.codename)} aria-label="Edit codename">✎ {s.codename}</button>
              ) : (
                <form className="row" onSubmit={(e) => { e.preventDefault(); const n = name.replace(/[^\w\-]/g, "").slice(0, 20); if (n) setCodename(n); setName(null); }}>
                  <input className="input" style={{ width: 200 }} value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Codename" maxLength={20} />
                  <button className="btn sm">Save</button>
                </form>
              )}
            </div>
            <span className="tag">streak 🔥 {s.streak.count} day{s.streak.count === 1 ? "" : "s"}</span>
          </div>
          <div className="rank-big">LEVEL {rank.level} · {rank.title}</div>
          <div className="xpbar"><i style={{ width: `${rank.pct * 100}%` }} /></div>
          <p className="mono muted" style={{ fontSize: 13 }}>{xp} XP {rank.next ? `· ${rank.next.xp - s.xp} XP to ${rank.next.title}` : "· max rank reached"}</p>
          <div className="row" style={{ gap: 4 }}>{RANKS.map((r) => <span key={r.level} className="tag" style={{ color: r.level <= rank.level ? "var(--purple)" : undefined, borderColor: r.level <= rank.level ? "var(--purple)" : undefined }}>L{r.level}</span>)}</div>
        </div>
        <div className="mc-stats">
          <div className="stat"><b>{Math.round((done / MISSIONS.length) * 100)}%</b><span>{done}/{MISSIONS.length} missions</span></div>
          <div className="stat"><b>{Object.keys(s.flags).length}</b><span>flags</span></div>
          <div className="stat"><b>{Object.keys(s.achievements).length}</b><span>badges</span></div>
          <div className="stat"><b>{s.tools.length}</b><span>tools</span></div>
        </div>
      </div>

      <div className="grid2" style={{ marginTop: 16 }}><Daily /><Ctf /></div>

      <h2 className="sec">Missions</h2>
      <div className="row" style={{ marginBottom: 12, justifyContent: "space-between" }}>
        <div className="filters">{(["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED"] as const).map((d) => <button key={d} className={`btn sm ${diff === d ? "" : "ghost"}`} onClick={() => setDiff(d)}>{d}</button>)}</div>
        <select className="select" style={{ width: 220 }} value={lab} onChange={(e) => setLab(e.target.value as "ALL" | LabId)} aria-label="Filter by lab">
          <option value="ALL">All labs</option>{LABS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </div>
      <div className="mlist">
        {list.map((m) => {
          const l = labById(m.lab);
          const open = isUnlocked(m.id);
          return (
            <Link key={m.id} href={m.lab === "terminal" ? "/" : `${l.path}#${m.id}`} className={`mcard ${isDone(m.id) ? "done" : ""} ${open ? "" : "locked"}`} style={{ ["--lc" as string]: l.color }}>
              <h4><span>{isDone(m.id) ? "✔ " : open ? "" : "🔒 "}{m.title}</span><span className="mono" style={{ color: "var(--lc)", fontSize: 12 }}>+{m.xp}</span></h4>
              <p>{m.objective}</p>
              <div className="meta"><DiffTag d={m.difficulty} /><span style={{ color: "var(--lc)" }}>{l.code}</span><span>{l.name}</span></div>
            </Link>
          );
        })}
        {!list.length && <p className="muted">No missions match these filters.</p>}
      </div>

      <h2 className="sec">Achievements</h2>
      <div className="badges">
        {Object.entries(ACHIEVEMENTS).map(([id, a]) => (
          <div key={id} className={`badge ${s.achievements[id] ? "on" : ""}`}><span className="ic">{a.icon}</span><b>{a.title}</b><small>{a.desc}</small></div>
        ))}
      </div>

      <div className="grid2">
        <div>
          <h2 className="sec">Leaderboard</h2>
          <div className="panel pad">
            <div className="lb">
              {board.map((b, i) => <div key={b.name + i} className={b.me ? "me" : ""}><span>#{i + 1}</span><span>{b.name}</span>{b.me ? <span className="tag">YOU</span> : <span className="demo">DEMO</span>}<span>{b.xp} XP</span></div>)}
            </div>
            <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>Rows marked DEMO are sample players, not real people. Your progress is stored only in this browser.</p>
          </div>
        </div>
        <div>
          <h2 className="sec">Mission history</h2>
          <div className="panel pad">
            <div className="history">
              {s.log.length ? s.log.map((l, i) => <div key={i}><span>{new Date(l.t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span><span>{l.text}</span><b>+{l.xp}</b></div>) : <p className="muted">Nothing yet. Open the terminal and type <code>help</code>.</p>}
            </div>
            <div className="row" style={{ marginTop: 14 }}>
              {!confirmReset ? <button className="btn ghost sm" onClick={() => setConfirmReset(true)}>Reset progress…</button> : (
                <><span className="bad mono" style={{ fontSize: 12 }}>Erase all XP, missions and flags in this browser?</span><button className="btn sm" style={{ ["--lc" as string]: "var(--red)" }} onClick={() => { reset(); setConfirmReset(false); }}>Yes, reset</button><button className="btn ghost sm" onClick={() => setConfirmReset(false)}>Cancel</button></>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
