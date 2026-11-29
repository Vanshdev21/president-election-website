"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CAMPAIGN, CONFIG, LABS, PLAYABLE_LABS, TOOLS, labById, missionById, missionsFor } from "./data";
import { useGame } from "./GameProvider";

/** Counts smoothly toward `value`. */
export function useCountUp(value: number, ms = 700) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now(), a = from.current, b = value;
    if (a === b) return;
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setShown(Math.round(a + (b - a) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
      else from.current = b;
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); from.current = b; };
  }, [value, ms]);
  return shown;
}

export function HUD() {
  const { s, rank, ready, setSound, setAmbient } = useGame();
  const path = usePathname();
  const xp = useCountUp(s.xp);
  const labsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (labsRef.current) labsRef.current.open = false; }, [path]);
  const nav = [
    { href: "/", label: "Terminal" },
    { href: "/missions", label: "Mission Control" },
    { href: "/vansh", label: "Vansh" },
    { href: "/qr", label: "QR" },
  ];
  return (
    <header className="hud">
      <Link href="/" className="hud-logo" aria-label="HACKQUEST home">
        <span className="glitch-sm" data-text="HACKQUEST">HACKQUEST</span>
        <small>OS v1.0</small>
      </Link>
      <nav className="hud-nav" aria-label="Main">
        <Link href="/" className={path === "/" ? "on" : ""}>{nav[0].label}</Link>
        <details ref={labsRef} className="hud-labs">
          <summary className={path.startsWith("/lab") ? "on" : ""}>Labs ▾</summary>
          <div className="hud-menu">
            {PLAYABLE_LABS.map((l) => (
              <Link key={l.id} href={l.path} style={{ ["--lc" as string]: l.color }}>
                <b>{l.code}</b> {l.name}
              </Link>
            ))}
          </div>
        </details>
        {nav.slice(1).map((n) => (
          <Link key={n.href} href={n.href} className={path === n.href ? "on" : ""}>{n.label}</Link>
        ))}
      </nav>
      <div className="hud-right">
        <div className="hud-player" title={`${s.xp} XP`}>
          <span className="hud-name">{ready ? s.codename : "operator"}</span>
          <span className="hud-rank">L{rank.level} · {rank.title}</span>
          <span className="hud-bar"><i style={{ width: `${rank.pct * 100}%` }} /></span>
          <span className="hud-xp">{xp} XP</span>
        </div>
        <button className="icon-btn" onClick={() => setSound(!s.sound)} aria-label={s.sound ? "Mute sound effects" : "Unmute sound effects"} title="Sound effects">
          {s.sound ? "🔊" : "🔇"}
        </button>
        <button className={`icon-btn ${s.ambient ? "on" : ""}`} onClick={() => setAmbient(!s.ambient)} disabled={!s.sound} aria-label="Toggle ambient audio" title="Ambient audio">
          ≋
        </button>
        <Link href="/vansh" className="btn pri sm vote-btn">VOTE VANSH</Link>
      </div>
    </header>
  );
}

export function Toasts() {
  const { toasts } = useGame();
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.kind}`}>
          <b>{t.text}</b>
          {t.sub && <small>{t.sub}</small>}
        </div>
      ))}
    </div>
  );
}

/** The campaign ask, tailored to one lab. */
export function VoteAsk({ labId, compact = false }: { labId: Parameters<typeof labById>[0]; compact?: boolean }) {
  const lab = labById(labId);
  return (
    <div className={`vote-ask ${compact ? "compact" : ""}`} style={{ ["--lc" as string]: lab.color }}>
      <div className="vote-ask-head">
        <span className="vote-chip">IF VANSH IS PRESIDENT</span>
        <span className="vote-slogan">{CAMPAIGN.slogan}</span>
      </div>
      <p className="vote-promise">“{lab.promise}”</p>
      {!compact && <p className="vote-sub">This lab is a taste of what the club would do for real, every week. If you enjoyed it, vote <b>{CAMPAIGN.name}</b> for President of the {CAMPAIGN.club.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}.</p>}
      <div className="row">
        <Link href="/vansh" className="btn pri">Why vote Vansh →</Link>
        {CONFIG.VOTE_URL && <a className="btn ghost" href={CONFIG.VOTE_URL} target="_blank" rel="noreferrer">Official voting link ↗</a>}
      </div>
    </div>
  );
}

export function MissionModal() {
  const { lastMission, dismissMission, s, isDone, isUnlocked } = useGame();
  const path = usePathname();
  const m = lastMission ? missionById(lastMission) : null;
  const shownOn = useRef(path);
  useEffect(() => { if (lastMission) shownOn.current = path; }, [lastMission]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (lastMission && path !== shownOn.current) dismissMission(); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  const dialog = useRef<HTMLDivElement>(null);
  const xp = useCountUp(m ? m.xp : 0, 900);
  useEffect(() => {
    if (!m) return;
    dialog.current?.querySelector<HTMLElement>("button, a")?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && dismissMission();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [m, dismissMission]);
  if (!m) return null;
  const lab = labById(m.lab);
  const labMissions = missionsFor(m.lab);
  const cleared = labMissions.every((x) => isDone(x.id));
  const next = labMissions.find((x) => !isDone(x.id) && isUnlocked(x.id));
  const otherLab = PLAYABLE_LABS.find((l) => l.id !== m.lab && !missionsFor(l.id).every((x) => s.completed[x.id]));
  return (
    <div className="modal-back" onClick={dismissMission}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="mc-title" ref={dialog} onClick={(e) => e.stopPropagation()} style={{ ["--lc" as string]: lab.color }}>
        <div className="modal-burst" aria-hidden />
        <p className="eyebrow">{cleared ? `${lab.code} LAB CLEARED` : "MISSION COMPLETE"}</p>
        <h2 id="mc-title" className="modal-title">{m.title}</h2>
        <div className="modal-xp">+{xp} XP</div>
        {m.unlocks && <p className="modal-tool">⚙ Tool unlocked: <b>{TOOLS[m.unlocks].name}</b> — {TOOLS[m.unlocks].desc}</p>}
        <VoteAsk labId={m.lab} />
        <div className="row modal-actions">
          {next ? (
            <button className="btn" onClick={() => { dismissMission(); window.dispatchEvent(new CustomEvent("hq:select", { detail: next.id })); }}>Next: {next.title} →</button>
          ) : otherLab ? (
            <Link href={otherLab.path} className="btn" onClick={dismissMission}>Try the {otherLab.name} →</Link>
          ) : null}
          <button className="btn ghost" onClick={dismissMission}>Keep exploring</button>
        </div>
      </div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="hq-footer">
      <span>HACKQUEST · NIU Advanced Tech / Robotics Club · every target here is simulated</span>
      <span>
        <Link href="/vansh">{CAMPAIGN.name} for President</Link> · <a href={CONFIG.GITHUB} target="_blank" rel="noreferrer">GitHub ↗</a>
      </span>
    </footer>
  );
}

export const LAB_LIST = LABS;
